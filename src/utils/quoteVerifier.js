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
 * Verifies every non-Missing item's quote (Confirmed, Unclear, Not decided, Contradictory)
 * against the masked text sent to the AI.
 *
 * Also checks conflictingQuote if present:
 * - If the primary quote fails verification, the item is rejected.
 * - If the primary quote is valid but conflictingQuote fails verification,
 *   the invalid conflictingQuote is stripped (so fabricated conflicts never appear).
 *
 * Missing items are passed through with quote enforced as null.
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
        conflictingQuote: null,
        origin: entry.origin || 'ai',
        quoteVerified: false,
      });
      continue;
    }

    if (!isQuoteInText(entry.quote, sourceText)) {
      rejectedItems.push(entry);
      continue;
    }

    let safeConflictingQuote = entry.conflictingQuote || null;
    let nextStatus = entry.status;
    let nextRelationship = entry.relationship || 'none';
    let nextReason = entry.reason;

    if (safeConflictingQuote && !isQuoteInText(safeConflictingQuote, sourceText)) {
      safeConflictingQuote = null;
      if (nextStatus === 'Contradictory') {
        nextStatus = 'Unclear';
        nextRelationship = 'none';
        nextReason = `${entry.reason} (A secondary conflicting quote could not be verified and was removed.)`;
      }
    }

    verifiedItems.push({
      ...entry,
      status: nextStatus,
      conflictingQuote: safeConflictingQuote,
      relationship: nextRelationship,
      reason: nextReason,
      origin: entry.origin || 'ai',
      quoteVerified: true,
    });
  }

  return {
    verifiedItems,
    rejectedItems,
    allVerified: rejectedItems.length === 0,
  };
}

/**
 * Converts items that still failed quote verification after retry into Missing items.
 * Ensures unsupported requirements NEVER enter the brief as Confirmed, Unclear,
 * Not decided, or Contradictory.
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
    conflictingQuote: null,
    kind: entry.kind || 'decision',
    valueState: 'absent',
    details: null,
    relationship: 'none',
    reason:
      'Excluded because the supporting quote could not be verified in the original request. Treated as Missing.',
    origin: 'excluded-fallback',
    quoteVerified: false,
    verificationExcluded: true,
    rejectedQuote: entry.quote || null,
  }));
}
