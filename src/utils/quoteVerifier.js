/**
 * Normalises ONLY letter case and whitespace.
 * Does NOT strip punctuation, fix typos, or perform fuzzy/semantic matching.
 */
export function normalizeForQuoteCheck(text) {
  if (typeof text !== 'string') return '';
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Checks whether a single quote appears verbatim in the source text
 * after normalising ONLY letter case and whitespace.
 */
export function isQuoteInText(quote, sourceText) {
  if (typeof quote !== 'string' || typeof sourceText !== 'string') {
    return false;
  }

  const normalizedQuote = normalizeForQuoteCheck(quote);
  const normalizedSource = normalizeForQuoteCheck(sourceText);

  if (!normalizedQuote || !normalizedSource) {
    return false;
  }

  return normalizedSource.includes(normalizedQuote);
}

/**
 * Verifies every Confirmed and Unclear item's quote against the masked text sent to the AI.
 * Missing items are passed through with quote enforced as null.
 *
 * Returns:
 * - verifiedItems: items that passed verification (plus Missing items)
 * - rejectedItems: Confirmed/Unclear items whose quotes could NOT be verified
 * - allVerified: boolean
 */
export function verifyQuotes(items, sourceText) {
  const safeItems = Array.isArray(items) ? items : [];
  const verifiedItems = [];
  const rejectedItems = [];

  for (const entry of safeItems) {
    if (!entry || typeof entry !== 'object') continue;

    if (entry.status === 'Missing') {
      verifiedItems.push({
        ...entry,
        quote: null,
        origin: entry.origin || 'ai',
        quoteVerified: false,
      });
      continue;
    }

    // Confirmed and Unclear items MUST have an exact verifiable quote
    if (isQuoteInText(entry.quote, sourceText)) {
      verifiedItems.push({
        ...entry,
        origin: entry.origin || 'ai',
        quoteVerified: true,
      });
    } else {
      rejectedItems.push(entry);
    }
  }

  return {
    verifiedItems,
    rejectedItems,
    allVerified: rejectedItems.length === 0,
  };
}

/**
 * Converts items that still failed quote verification after retry into Missing items.
 * Ensures unsupported requirements NEVER enter the brief as Confirmed or Unclear.
 */
export function convertRejectedToMissing(rejectedItems) {
  if (!Array.isArray(rejectedItems) || rejectedItems.length === 0) {
    return [];
  }

  return rejectedItems.map((entry) => ({
    item: entry.item,
    category: entry.category,
    status: 'Missing',
    quote: null,
    reason:
      'Excluded because the supporting quote could not be verified in the original request. Treated as Missing.',
    origin: 'excluded-fallback',
    quoteVerified: false,
    verificationExcluded: true,
    rejectedQuote: entry.quote || null,
  }));
}
