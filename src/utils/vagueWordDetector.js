/**
 * Extendable list of vague or subjective words/phrases that require clarification.
 * This module works completely independently of Gemini.
 */
export const DEFAULT_VAGUE_TERMS = [
  {
    term: 'modern',
    item: 'Design style ("modern")',
    category: 'Design',
    reason: '"Modern" is subjective and means different things to different people; design references are needed.',
  },
  {
    term: 'simple',
    item: 'Complexity level ("simple")',
    category: 'Scope',
    reason: '"Simple" does not define exact scope, number of features, or level of customisation.',
  },
  {
    term: 'asap',
    item: 'Deadline ("ASAP")',
    category: 'Timeline',
    reason: '"ASAP" does not provide a specific delivery date or launch milestone.',
  },
  {
    term: 'quickly',
    item: 'Deadline ("quickly")',
    category: 'Timeline',
    reason: '"Quickly" is vague and does not specify a target deadline.',
  },
  {
    term: 'user-friendly',
    item: 'Usability ("user-friendly")',
    category: 'Design',
    reason: '"User-friendly" is subjective and does not specify measurable UX requirements.',
  },
  {
    term: 'user friendly',
    item: 'Usability ("user friendly")',
    category: 'Design',
    reason: '"User friendly" is subjective and does not specify measurable UX requirements.',
  },
  {
    term: 'etc.',
    item: 'Open-ended scope ("etc.")',
    category: 'Scope',
    reason: '"Etc." leaves requirements open-ended; every included item should be listed explicitly.',
  },
  {
    term: 'etc',
    item: 'Open-ended scope ("etc")',
    category: 'Scope',
    reason: '"Etc" leaves requirements open-ended; every included item should be listed explicitly.',
  },
  {
    term: 'clean',
    item: 'Visual style ("clean")',
    category: 'Design',
    reason: '"Clean" is subjective; share visual examples or layout preferences to clarify.',
  },
  {
    term: 'nice',
    item: 'Quality expectation ("nice")',
    category: 'Design',
    reason: '"Nice" is subjective and does not describe concrete design or functional standards.',
  },
  {
    term: 'professional',
    item: 'Look and tone ("professional")',
    category: 'Design',
    reason: '"Professional" varies by industry and audience; references or brand guidelines are needed.',
  },
  {
    term: 'soon',
    item: 'Deadline ("soon")',
    category: 'Timeline',
    reason: '"Soon" gives no specific date or timeframe for delivery.',
  },
  {
    term: 'good',
    item: 'Quality standard ("good")',
    category: 'Design',
    reason: '"Good" is subjective and does not define measurable acceptance criteria.',
  },
  {
    term: 'attractive',
    item: 'Visual appeal ("attractive")',
    category: 'Design',
    reason: '"Attractive" is subjective and needs examples, colours, or style references.',
  },
  {
    term: 'fast',
    item: 'Speed / timeline ("fast")',
    category: 'Timeline',
    reason: '"Fast" does not specify whether it means delivery speed or performance targets (and no metric is given).',
  },
  {
    term: 'easy',
    item: 'Ease of use ("easy")',
    category: 'Design',
    reason: '"Easy" is vague and needs specific user flows or usability expectations.',
  },
  {
    term: 'high-quality',
    item: 'Quality standard ("high-quality")',
    category: 'Deliverables',
    reason: '"High-quality" does not define concrete standards, resolution, or review criteria.',
  },
  {
    term: 'high quality',
    item: 'Quality standard ("high quality")',
    category: 'Deliverables',
    reason: '"High quality" does not define concrete standards, resolution, or review criteria.',
  },
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a word-boundary-safe regex for a vague term so words like "fast"
 * do not falsely match inside "breakfast" or "clean" inside "cleanup".
 * Handles terms ending in a period (like "etc.") cleanly.
 */
function buildTermRegex(term) {
  const escaped = escapeRegex(term);
  const endsWithDot = term.endsWith('.');
  const suffix = endsWithDot ? '(?=\\s|$|[,;:!?)"\'])' : '(?![A-Za-z0-9])';
  return new RegExp(`(?<![A-Za-z0-9])${escaped}${suffix}`, 'i');
}

/**
 * Detects vague terms inside the given text independently of Gemini.
 * Returns one entry per distinct vague term found (preserving the exact substring quote).
 */
export function detectVagueTerms(text, termsList = DEFAULT_VAGUE_TERMS) {
  if (typeof text !== 'string' || !text.trim()) {
    return [];
  }

  const detected = [];
  const seenKeys = new Set();

  for (const def of termsList) {
    const baseKey = def.term.toLowerCase().replace(/\.$/, '').replace(/-/g, ' ');
    if (seenKeys.has(baseKey)) continue;

    const regex = buildTermRegex(def.term);
    const match = regex.exec(text);
    if (!match) continue;

    seenKeys.add(baseKey);
    detected.push({
      term: def.term,
      item: def.item,
      category: def.category,
      status: 'Unclear',
      quote: match[0], // Exact original casing from the request
      reason: def.reason,
      origin: 'vague-detector',
      quoteVerified: true,
    });
  }

  return detected;
}

/**
 * Checks whether an existing requirement item already references a vague term in its quote.
 */
function quoteContainsTerm(quote, term) {
  if (typeof quote !== 'string' || !quote.trim()) return false;
  return buildTermRegex(term).test(quote);
}

/**
 * Merges deterministic vague-word findings into existing verified items:
 * - If Gemini missed a vague word completely, adds it as an Unclear item.
 * - If Gemini already flagged the same vague word as Unclear, avoids duplicates.
 * - If Gemini mistakenly labelled a vague word alone as Confirmed, downgrades it to Unclear
 *   (Wait: if a Confirmed item like "Build a modern website" includes "modern" as context
 *    for the project type, we KEEP the Confirmed project-type item and ALSO add the separate
 *    Unclear item for "modern" so neither signal is lost!).
 */
export function applyVagueWordCheck(items, text, termsList = DEFAULT_VAGUE_TERMS) {
  const result = Array.isArray(items) ? items.map((entry) => ({ ...entry })) : [];
  const detected = detectVagueTerms(text, termsList);

  for (const finding of detected) {
    const alreadyUnclear = result.some(
      (entry) => entry.status === 'Unclear' && quoteContainsTerm(entry.quote, finding.term),
    );
    if (alreadyUnclear) {
      continue;
    }

    // If an item ONLY quotes the vague term itself (e.g. quote === "modern") and was wrongly
    // marked Confirmed, upgrade its status to Unclear instead of duplicating it.
    const exactConfirmedIdx = result.findIndex(
      (entry) =>
        entry.status === 'Confirmed' &&
        typeof entry.quote === 'string' &&
        entry.quote.trim().toLowerCase() === finding.quote.trim().toLowerCase(),
    );

    if (exactConfirmedIdx !== -1) {
      result[exactConfirmedIdx] = {
        ...result[exactConfirmedIdx],
        status: 'Unclear',
        reason: `${result[exactConfirmedIdx].reason} (Flagged by vague-word check: ${finding.reason})`,
        flaggedByVagueDetector: true,
      };
      continue;
    }

    result.push({
      item: finding.item,
      category: finding.category,
      status: 'Unclear',
      quote: finding.quote,
      reason: finding.reason,
      origin: 'vague-detector',
      quoteVerified: true,
    });
  }

  return result;
}
