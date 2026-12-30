import { aiAnalysisSchema, formatZodErrors } from '../src/schemas/analysisSchema.js';
import { prepareRequest } from '../src/utils/requestPreparer.js';
import { verifyQuotes } from '../src/utils/quoteVerifier.js';
import { runDeterministicSafetyChecks } from '../src/utils/analysisPipeline.js';
import { AiProviderError, getAiProvider } from './_lib/geminiService.js';
import { checkRateLimit, getClientKey } from './_lib/rateLimiter.js';

/**
 * Safely sends a JSON response with caching disabled so client requests are never stored.
 */
function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  res.end(JSON.stringify(payload));
}

/**
 * Reads and parses the incoming request JSON body.
 * Works both on Vercel (where req.body is often pre-parsed) and in raw Node HTTP servers.
 */
async function parseRequestBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    if (req.body.length > 32_768) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    return JSON.parse(req.body);
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      raw += chunk;
      // Guard against oversized payloads (~32 KB)
      if (raw.length > 32_768) {
        settled = true;
        reject(new Error('PAYLOAD_TOO_LARGE'));
      }
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON_BODY'));
      }
    });
    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

/**
 * Attempts to parse JSON text and validate it against aiAnalysisSchema.
 * Strips accidental markdown code fences if a model ever wraps JSON in ```json ... ```.
 */
function parseAndValidateAiJson(rawText) {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    return {
      ok: false,
      errorSummary: `Output was not valid JSON: ${err.message}`,
    };
  }

  const result = aiAnalysisSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      errorSummary: formatZodErrors(result.error),
    };
  }

  return { ok: true, data: result.data };
}

/**
 * Calls the AI provider and validates the JSON response with Zod.
 * Retries ONCE with validation feedback if parsing or Zod validation fails.
 */
async function extractWithSchemaRetry(provider, numberedText, unverifiedQuotes = []) {
  let validationFeedback = null;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const rawOutput = await provider.extractRequirements({
      numberedText,
      validationFeedback,
      unverifiedQuotes,
    });

    const validation = parseAndValidateAiJson(rawOutput);
    if (validation.ok) {
      return { ok: true, data: validation.data, schemaRetried: attempt > 1 };
    }

    validationFeedback = validation.errorSummary;
  }

  return {
    ok: false,
    code: 'INVALID_AI_RESPONSE',
    error:
      'The AI returned an invalid response format twice. Please try reviewing your request again.',
  };
}

/**
 * Single Vercel serverless endpoint: POST /api/analyze
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    sendJson(
      res,
      405,
      { error: 'Method not allowed. Please send a POST request.' },
      { Allow: 'POST' },
    );
    return;
  }

  // Basic MVP in-memory rate limiting (see api/_lib/rateLimiter.js for limitations)
  const clientKey = getClientKey(req);
  const rate = checkRateLimit(clientKey);
  if (!rate.allowed) {
    sendJson(
      res,
      429,
      {
        code: 'RATE_LIMITED',
        error: `Too many requests. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      },
      { 'Retry-After': String(rate.retryAfterSeconds) },
    );
    return;
  }

  let body;
  try {
    body = await parseRequestBody(req);
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, {
        code: 'INPUT_TOO_LONG',
        error: 'The request payload is too large. Please shorten your message and try again.',
      });
      return;
    }
    sendJson(res, 400, {
      code: 'INVALID_BODY',
      error: 'Could not read your request. Please try again.',
    });
    return;
  }

  // Re-prepare & re-mask PII on the server as a safety net (even if browser already masked)
  const prepared = prepareRequest(body?.requestText);
  if (!prepared.ok) {
    sendJson(res, 400, {
      code: prepared.code,
      error: prepared.error,
    });
    return;
  }

  const provider = getAiProvider();

  try {
    let extraction = await extractWithSchemaRetry(provider, prepared.numberedText);
    if (!extraction.ok) {
      sendJson(res, 502, {
        code: extraction.code,
        error: extraction.error,
      });
      return;
    }

    let schemaRetried = extraction.schemaRetried;
    let quoteRetried = false;

    // Deterministic Quote Verifier: check every Confirmed/Unclear quote literally exists.
    // If any quote fails verification, retry extraction ONCE with the rejected quotes listed.
    const firstCheck = verifyQuotes(extraction.data.items, prepared.maskedText);
    if (!firstCheck.allVerified) {
      quoteRetried = true;
      try {
        const retryExtraction = await extractWithSchemaRetry(
          provider,
          prepared.numberedText,
          firstCheck.rejectedItems.map((entry) => ({
            item: entry.item,
            quote: entry.quote,
          })),
        );

        if (retryExtraction.ok) {
          extraction = retryExtraction;
          schemaRetried = schemaRetried || retryExtraction.schemaRetried;
        }
      } catch (retryErr) {
        // If the optional quote-correction retry hits a transient AI error, fall back
        // to the first valid extraction so deterministic checks safely downgrade bad quotes to Missing.
        console.warn('[BriefReady] Quote retry skipped after AI error:', retryErr?.message || retryErr);
      }
    }

    // Run full deterministic safety pipeline: isolate prompt injections, re-verify quotes,
    // exclude unverified items as Missing with a visible warning, detect vague words,
    // classify explicit states/contradictions, and apply project-type checklist.
    const safeResult = runDeterministicSafetyChecks({
      projectType: extraction.data.projectType,
      aiItems: extraction.data.items,
      securityNotices: extraction.data.securityNotices || [],
      maskedText: prepared.maskedText,
      schemaRetried,
      quoteRetried,
    });

    sendJson(res, 200, {
      projectType: safeResult.projectType,
      items: safeResult.items,
      securityNotices: safeResult.securityNotices,
      preparedMeta: {
        maskedText: prepared.maskedText,
        sentenceCount: prepared.sentences.length,
        maskedEmails: prepared.emailCount,
        maskedPhones: prepared.phoneCount,
      },
      validation: safeResult.validation,
    });
  } catch (err) {
    if (err instanceof AiProviderError) {
      if (err.code === 'CONFIG_MISSING') {
        sendJson(res, 500, {
          code: 'CONFIG_MISSING',
          error:
            'The server is not yet configured with a Gemini API key and model name. Please check your environment variables.',
        });
        return;
      }

      console.error('[BriefReady] AI provider error:', err.message);
      sendJson(res, 502, {
        code: 'AI_PROVIDER_ERROR',
        error:
          'We could not reach the AI service right now. Please wait a moment and try again.',
      });
      return;
    }

    console.error('[BriefReady] Unexpected error in /api/analyze:', err);
    sendJson(res, 500, {
      code: 'SERVER_ERROR',
      error: 'Something unexpected went wrong while reviewing your request. Please try again.',
    });
  }
}
