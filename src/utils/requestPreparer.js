export const MAX_REQUEST_LENGTH = 5000;
export const MIN_REQUEST_LENGTH = 3;

// Matches common email addresses (e.g. name.tag+1@example.co.in)
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Matches phone-like numbers while avoiding short counts, prices, and years.
// Requires 7 to 15 digits total with optional leading +, country code, spaces, dots, hyphens, or parentheses.
const PHONE_REGEX = /(?<!\w)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,5}\)|\d{2,5})[\s.-]?\d{3,5}[\s.-]?\d{2,5}(?!\w)/g;

/**
 * Counts ASCII digits in a string.
 */
function countDigits(str) {
  let count = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    if (ch >= 48 && ch <= 57) count++;
  }
  return count;
}

/**
 * Checks whether a regex match looks like a real phone number rather than a date (e.g. 2026-12-28).
 */
function isLikelyPhoneNumber(match) {
  const digits = countDigits(match);
  if (digits < 7 || digits > 15) return false;
  // Avoid ISO dates like 2026-12-28 or DD/MM/YYYY-style dash dates 28-12-2026
  if (/^\d{4}-\d{2}-\d{2}$/.test(match)) return false;
  if (/^\d{2}-\d{2}-\d{4}$/.test(match)) return false;
  return true;
}

/**
 * Masks email addresses with [email] and phone numbers with [phone].
 * Safe to run both in the browser (before sending) and on the server (safety net).
 */
export function maskPersonalInfo(text) {
  if (typeof text !== 'string') {
    return { maskedText: '', emailCount: 0, phoneCount: 0 };
  }

  let emailCount = 0;
  const withoutEmails = text.replace(EMAIL_REGEX, () => {
    emailCount++;
    return '[email]';
  });

  let phoneCount = 0;
  const maskedText = withoutEmails.replace(PHONE_REGEX, (match) => {
    if (!isLikelyPhoneNumber(match)) return match;
    phoneCount++;
    return '[phone]';
  });

  return { maskedText, emailCount, phoneCount };
}

/**
 * Splits a request into numbered sentences without breaking common abbreviations (e.g., etc., i.e.)
 * or decimals. Preserves the exact wording of each sentence.
 */
export function splitIntoNumberedSentences(text) {
  if (typeof text !== 'string') {
    return { sentences: [], numberedText: '' };
  }

  const lines = text
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rawSentences = [];

  for (const line of lines) {
    // Split on sentence-ending punctuation followed by whitespace,
    // while avoiding splits after common abbreviations like "etc.", "e.g.", "i.e.", "vs.".
    const parts = line.split(/(?<=[.!?])\s+(?=[A-Z0-9"“'\[(])/);
    let buffer = '';

    for (const part of parts) {
      const candidate = buffer ? `${buffer} ${part}` : part;
      const endsWithAbbrev = /\b(?:etc|e\.g|i\.e|vs|mr|mrs|ms|dr|approx|rs|no)\.\s*$/i.test(part);

      if (endsWithAbbrev) {
        buffer = candidate;
      } else {
        rawSentences.push(candidate.trim());
        buffer = '';
      }
    }

    if (buffer.trim()) {
      rawSentences.push(buffer.trim());
    }
  }

  const sentences = rawSentences.map((sentence, idx) => ({
    number: idx + 1,
    text: sentence,
  }));

  const numberedText = sentences.map((s) => `${s.number}. ${s.text}`).join('\n');
  return { sentences, numberedText };
}

/**
 * Validates length, masks PII, and splits into numbered sentences.
 * Returns { ok: true, ... } or { ok: false, error, code }.
 */
export function prepareRequest(rawText) {
  if (typeof rawText !== 'string') {
    return {
      ok: false,
      code: 'EMPTY_INPUT',
      error: 'Please paste a client project request before reviewing.',
    };
  }

  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      code: 'EMPTY_INPUT',
      error: 'Please paste a client project request before reviewing.',
    };
  }

  if (trimmed.length < MIN_REQUEST_LENGTH) {
    return {
      ok: false,
      code: 'INPUT_TOO_SHORT',
      error: 'Please enter a slightly longer project request so it can be reviewed.',
    };
  }

  if (trimmed.length > MAX_REQUEST_LENGTH) {
    return {
      ok: false,
      code: 'INPUT_TOO_LONG',
      error: `Your request is ${trimmed.length.toLocaleString()} characters long. Please shorten it to ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`,
    };
  }

  const { maskedText, emailCount, phoneCount } = maskPersonalInfo(trimmed);
  const { sentences, numberedText } = splitIntoNumberedSentences(maskedText);

  return {
    ok: true,
    maskedText,
    numberedText,
    sentences,
    emailCount,
    phoneCount,
    originalLength: trimmed.length,
  };
}
