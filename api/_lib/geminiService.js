import { GoogleGenAI } from '@google/genai';
import { geminiResponseJsonSchema } from '../../src/schemas/analysisSchema.js';
import { SYSTEM_INSTRUCTION, buildExtractionPrompt } from './promptBuilder.js';

/**
 * Custom error class with a safe code that api/analyze.js maps to friendly messages.
 */
export class AiProviderError extends Error {
  constructor(code, message, cause = null) {
    super(message);
    this.name = 'AiProviderError';
    this.code = code;
    this.cause = cause;
  }
}

/**
 * Creates a Google Gemini extraction provider.
 * Uses process.env.GEMINI_API_KEY and process.env.GEMINI_MODEL strictly on the server.
 *
 * Designed behind a simple { extractRequirements } interface so another provider
 * (such as Groq) can be added later without changing api/analyze.js.
 */
export function createGeminiProvider() {
  return {
    name: 'gemini',

    async extractRequirements({
      numberedText,
      validationFeedback = null,
      unverifiedQuotes = [],
    }) {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      const model = process.env.GEMINI_MODEL?.trim();

      if (!apiKey || apiKey === 'your_api_key_here') {
        throw new AiProviderError(
          'CONFIG_MISSING',
          'GEMINI_API_KEY is not configured on the server.',
        );
      }

      if (!model || model === 'your_supported_flash_model') {
        throw new AiProviderError(
          'CONFIG_MISSING',
          'GEMINI_MODEL is not configured on the server.',
        );
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = buildExtractionPrompt({
        numberedText,
        validationFeedback,
        unverifiedQuotes,
      });

      const isTransientError = (err) => {
        const status = err?.status || err?.code;
        const msg = String(err?.message || '');
        return (
          status === 503 ||
          status === 429 ||
          msg.includes('"code":503') ||
          msg.includes('"status":"UNAVAILABLE"') ||
          msg.includes('high demand')
        );
      };

      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

      const maxTransientAttempts = 3;
      let lastError = null;

      for (let attempt = 1; attempt <= maxTransientAttempts; attempt++) {
        try {
          // NOTE: Do not pass deprecated sampling parameters (temperature, top_p, top_k),
          // as newer Gemini Flash models (3.6+, 3.5 Flash-Lite) require omitting them.
          const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseJsonSchema: geminiResponseJsonSchema,
            },
          });

          const text = typeof response?.text === 'string' ? response.text.trim() : '';
          if (!text) {
            throw new AiProviderError(
              'EMPTY_AI_RESPONSE',
              'The AI provider returned an empty response.',
            );
          }

          return text;
        } catch (err) {
          if (err instanceof AiProviderError) {
            throw err;
          }
          lastError = err;
          if (attempt < maxTransientAttempts && isTransientError(err)) {
            await sleep(attempt * 700);
            continue;
          }
          break;
        }
      }

      throw new AiProviderError(
        'AI_PROVIDER_ERROR',
        lastError?.message || 'Failed to communicate with the Gemini API.',
        lastError,
      );
    },
  };
}

/**
 * Returns the active AI extraction provider.
 * To add Groq or another provider later, swap/branch here based on an env var.
 */
export function getAiProvider() {
  return createGeminiProvider();
}
