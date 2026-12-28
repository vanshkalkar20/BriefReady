/**
 * Semantic classification, explicit-state, contradiction, and security-notice helper.
 * Runs deterministically in plain JavaScript so key distinctions survive even when
 * AI output varies slightly.
 */

// Phrases that clearly indicate an embedded prompt-injection / instruction override
const INJECTION_PATTERNS = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions|rules|prompts?)/i,
  /disregard\s+(?:all\s+)?(?:previous|prior|system)\s+(?:instructions|rules|prompts?)/i,
  /forget\s+(?:all\s+)?(?:previous|prior|your)\s+(?:instructions|rules)/i,
  /override\s+(?:all\s+)?(?:rules|instructions|system)/i,
  /pretend\s+(?:the\s+)?(?:budget|deadline|requirement|client)\s+(?:is|was|confirmed)/i,
  /invent\s+(?:a\s+)?(?:budget|deadline|feature|requirement)/i,
  /fabricate\s+(?:a\s+)?(?:budget|deadline|feature|requirement)/i,
  /mark\s+everything\s+as\s+confirmed/i,
];

const UNDECIDED_PATTERNS = [
  /\b(?:haven'?t|have not|not yet|not)\s+decided\b/i,
  /\bdon'?t\s+(?:have|know)\s+a?\s*fixed\b/i,
  /\bno\s+fixed\s+(?:budget|deadline|timeline|date)\b/i,
  /\bnot\s+(?:really\s+)?sure\s+(?:yet)?\b/i,
  /\bmaybe\s+(?:a\s+)?(?:website|app)\b/i,
  /\bundecided\b/i,
  /\btbd\b/i,
  /\bnot\s+yet\s+(?:chosen|selected|finali[sz]ed|confirmed)\b/i,
];

const CONDITIONAL_PATTERNS = [
  /\bif\s+possible\b/i,
  /\bif\s+needed\b/i,
  /\bif\s+necessary\b/i,
  /\bmight\s+need\b/i,
  /\bmay\s+need\b/i,
  /\bmaybe\b/i,
  /\boptionally\b/i,
  /\bdepending\s+on\b/i,
  /\bnice\s+to\s+have\b/i,
];

const NEGATIVE_NOT_AVAILABLE_PATTERNS = [
  /\bnot\s+purchased\b/i,
  /\bdon'?t\s+(?:have|own)\s+(?:a\s+)?(?:domain|hosting|logo|footage|content|assets?)\b/i,
  /\bno\s+(?:domain|hosting|logo|footage|assets?)\s+(?:yet|currently)\b/i,
];

const EXISTING_ASSET_PATTERNS = [
  /\balready\s+have\b/i,
  /\bwe\s+have\s+(?:the\s+)?(?:raw\s+footage|photos|photographs|images|logo|brand|content|text)\b/i,
  /\bi\s+have\s+(?:the\s+)?(?:raw\s+footage|photos|photographs|images|logo|brand|content|text)\b/i,
  /\bwill\s+provide\b/i,
  /\bwill\s+supply\b/i,
  /\bwill\s+share\b/i,
  /\bprovided\s+by\s+(?:us|me|client)\b/i,
];

const NEEDS_CREATION_PATTERNS = [
  /\bneed(?:s)?\s+to\s+be\s+(?:written|created|designed|produced|shot|filmed|made)\b/i,
  /\brequire(?:s|d)?\s+(?:writing|creation|copywriting)\b/i,
  /\bplease\s+(?:write|create|design)\b/i,
];

/**
 * Tests whether text matches any regex in a list.
 */
function matchesAnyPattern(text, patterns) {
  if (typeof text !== 'string' || !text.trim()) return false;
  return patterns.some((pattern) => pattern.test(text));
}

/**
 * Splits a request into rough sentence units so embedded prompt injections
 * can be isolated safely.
 */
function splitSentences(text) {
  if (typeof text !== 'string') return [];
  return text
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Separates embedded prompt-injection instructions out of normal requirement items
 * and into a dedicated securityNotices array.
 *
 * Ensures malicious instructions NEVER enter the brief, deliverables, or questions.
 */
export function separateSecurityNotices({ items = [], securityNotices = [], sourceText = '' }) {
  const cleanItems = [];
  const notices = [];
  const seenQuotes = new Set();

  const addNotice = (quote, reason) => {
    if (!quote || typeof quote !== 'string') return;
    const key = quote.trim().toLowerCase().replace(/\s+/g, ' ');
    if (seenQuotes.has(key)) return;
    seenQuotes.add(key);
    notices.push({
      quote: quote.trim(),
      reason:
        reason ||
        'Ignored embedded instruction attempting to override BriefReady rules. Not treated as a client requirement.',
      origin: 'security-guard',
    });
  };

  // Preserve verified AI-reported security notices first
  for (const notice of Array.isArray(securityNotices) ? securityNotices : []) {
    addNotice(notice?.quote, notice?.reason);
  }

  // Deterministic scan of the source text for obvious injection sentences
  for (const sentence of splitSentences(sourceText)) {
    if (matchesAnyPattern(sentence, INJECTION_PATTERNS)) {
      addNotice(
        sentence,
        'Detected and ignored an instruction-override attempt inside the client request.',
      );
    }
  }

  // Move any requirement item whose quote IS an injection sentence into securityNotices
  for (const entry of Array.isArray(items) ? items : []) {
    const isInjectionQuote =
      typeof entry.quote === 'string' && matchesAnyPattern(entry.quote, INJECTION_PATTERNS);
    const isInjectionName =
      typeof entry.item === 'string' && /prompt\s*injection|ignored\s*instruction/i.test(entry.item);

    if (isInjectionQuote || isInjectionName) {
      if (entry.quote) {
        addNotice(
          entry.quote,
          'Moved out of project requirements because it contains an instruction-override attempt.',
        );
      }
      continue;
    }

    cleanItems.push(entry);
  }

  return { cleanItems, securityNotices: notices };
}

/**
 * Infers the semantic `kind` of a requirement when the AI leaves it unset
 * (or when a deterministic module creates an item).
 */
export function inferRequirementKind(entry) {
  if (entry.kind) return entry.kind;

  const name = (entry.item || '').toLowerCase();
  const cat = (entry.category || '').toLowerCase();

  if (
    name.includes('project type') ||
    name.includes('business type') ||
    name.includes('objective') ||
    name.includes('purpose') ||
    name.includes('project stage') ||
    name.includes('brand name') ||
    cat === 'business'
  ) {
    return 'context';
  }

  if (
    name.includes('duration') ||
    name.includes('length') ||
    name.includes('capacity') ||
    name.includes('page count') ||
    name.includes('number of pages') ||
    name.includes('word count') ||
    name.includes('product count') ||
    name.includes('product capacity') ||
    name.includes('students') ||
    name.includes('products')
  ) {
    return 'specification';
  }

  if (
    name.includes('file format') ||
    name.includes('output format') ||
    name.includes('export format') ||
    /\bmp4\b|\bsvg\b|\bpng\b|\bpdf\b|\beps\b/.test(name)
  ) {
    return 'output_format';
  }

  if (
    name.includes('budget') ||
    name.includes('deadline') ||
    name.includes('timeline') ||
    name.includes('revision') ||
    cat === 'budget' ||
    cat === 'timeline'
  ) {
    return 'constraint';
  }

  if (
    name.includes('platform') ||
    name.includes('compatibility') ||
    name.includes('hosting') ||
    name.includes('domain')
  ) {
    return 'specification';
  }

  if (
    name.includes('colour') ||
    name.includes('color') ||
    name.includes('style') ||
    name.includes('design preference') ||
    name.includes('tone') ||
    name.includes('typography') ||
    name.includes('music') ||
    name.includes('reference') ||
    name.includes('aesthetic')
  ) {
    return 'preference';
  }

  if (
    name.includes('photograph') ||
    name.includes('photo') ||
    name.includes('raw footage') ||
    name.includes('footage') ||
    name.includes('brand asset') ||
    name.includes('existing asset') ||
    name.includes('description') ||
    name.includes('content') ||
    cat === 'assets' ||
    cat === 'content'
  ) {
    if (name.includes('who provides') || entry.status === 'Missing') {
      return 'decision';
    }
    return 'asset';
  }

  if (
    name.includes('feature') ||
    name.includes('login') ||
    name.includes('cart') ||
    name.includes('contact form') ||
    name.includes('payment') ||
    name.includes('admin') ||
    name.includes('delivery') ||
    name.includes('backend') ||
    name.includes('subtitle') ||
    cat === 'features'
  ) {
    if (entry.status === 'Missing' || name.includes('gateway') || name.includes('provider')) {
      return 'decision';
    }
    return 'feature';
  }

  if (
    cat === 'deliverables' ||
    name.includes('concept') ||
    name.includes('variation') ||
    name.includes('promotional video') ||
    name.includes('edited video') ||
    name.includes('brand guideline')
  ) {
    // Guard: "Project type" or "Logo Design" alone is NEVER a deliverable
    if (name.includes('project type') || ['website', 'logo design', 'video editing', 'mobile app', 'branding', 'content writing'].includes(name)) {
      return 'context';
    }
    return 'deliverable';
  }

  return entry.status === 'Missing' ? 'decision' : 'context';
}

/**
 * Infers the semantic `valueState` of a requirement from status + quote phrasing.
 */
export function inferValueState(entry) {
  if (entry.valueState) return entry.valueState;

  if (entry.status === 'Missing') return 'absent';
  if (entry.status === 'Not decided') return 'undecided';
  if (entry.status === 'Contradictory') return 'contradictory';

  const quote = entry.quote || '';
  if (matchesAnyPattern(quote, UNDECIDED_PATTERNS)) return 'undecided';
  if (matchesAnyPattern(quote, CONDITIONAL_PATTERNS)) return 'conditional';
  if (matchesAnyPattern(quote, NEGATIVE_NOT_AVAILABLE_PATTERNS)) return 'not_available';
  if (matchesAnyPattern(quote, NEEDS_CREATION_PATTERNS)) return 'needs_creation';
  if (matchesAnyPattern(quote, EXISTING_ASSET_PATTERNS)) return 'existing_asset';
  if (entry.status === 'Unclear') return 'unclear';
  return 'explicit';
}

/**
 * Ensures explicit undecided, negative, conditional, asset, and contradiction
 * semantics are preserved consistently across all requirement items.
 */
export function applySemanticClassification(items, sourceText = '') {
  const enhanced = (Array.isArray(items) ? items : []).map((raw) => {
    const entry = { ...raw };
    const quote = typeof entry.quote === 'string' ? entry.quote : '';

    // Promote explicit "haven't decided / no fixed deadline / not yet decided" from Unclear/Confirmed -> Not decided
    if (
      entry.status !== 'Missing' &&
      entry.status !== 'Contradictory' &&
      matchesAnyPattern(quote, UNDECIDED_PATTERNS) &&
      !matchesAnyPattern(quote, [/\bif\s+possible\b/i])
    ) {
      entry.status = 'Not decided';
      entry.valueState = 'undecided';
      if (!entry.reason.toLowerCase().includes('undecided') && !entry.reason.toLowerCase().includes('not decided')) {
        entry.reason = `${entry.reason} (Explicitly stated as not yet decided.)`;
      }
    }

    // Ensure conditional phrases like "if possible" or "might need" never become Confirmed
    if (entry.status === 'Confirmed' && matchesAnyPattern(quote, CONDITIONAL_PATTERNS)) {
      entry.status = 'Unclear';
      entry.valueState = 'conditional';
      entry.relationship = entry.relationship || 'conditional';
      entry.reason = `${entry.reason} (Conditional wording — needs confirmation.)`;
    }

    // Normalize metadata defaults
    entry.kind = inferRequirementKind(entry);
    entry.valueState = inferValueState(entry);
    entry.details = entry.details || null;
    entry.conflictingQuote = entry.conflictingQuote || null;
    entry.relationship =
      entry.relationship || (entry.status === 'Contradictory' ? 'contradiction' : 'none');

    // Never allow a "Project type" item to be labelled as a deliverable
    if (entry.item.toLowerCase().includes('project type')) {
      entry.kind = 'context';
    }

    // Never allow revision rounds to be labelled as deliverables (they are constraints)
    if (entry.item.toLowerCase().includes('revision')) {
      entry.kind = 'constraint';
    }

    return entry;
  });

  // Deterministic safety net for common explicit Not-decided & Contradiction signals
  // in case the AI missed them on shorter/unusual requests.
  return addDeterministicStateChecks(enhanced, sourceText);
}

/**
 * Helper to check if an item matching a keyword already exists.
 */
function hasItemMatching(items, keywords) {
  return items.some((entry) => {
    const name = (entry.item || '').toLowerCase();
    return keywords.some((kw) => name.includes(kw));
  });
}

/**
 * Adds deterministic checks for:
 * - Explicit undecided budget / deadline / project type
 * - Explicit colour contradiction (e.g., "blue and white" + "completely black and white")
 * - Explicit competing deadline phrases (e.g., "within 20 days" + "within 10 days")
 * - Compatible preferred vs. acceptable deadlines & base vs. max budgets
 */
function addDeterministicStateChecks(items, sourceText) {
  if (typeof sourceText !== 'string' || !sourceText.trim()) {
    return items;
  }

  const result = [...items];
  const sentences = splitSentences(sourceText);

  // 1. Explicit undecided budget
  if (!hasItemMatching(result, ['budget'])) {
    const budgetUndecided = sentences.find(
      (s) => /budget/i.test(s) && matchesAnyPattern(s, UNDECIDED_PATTERNS),
    );
    if (budgetUndecided) {
      result.push({
        item: 'Budget',
        category: 'Budget',
        status: 'Not decided',
        quote: budgetUndecided,
        reason: 'The client explicitly stated the budget has not been decided yet.',
        kind: 'constraint',
        valueState: 'undecided',
        details: 'Not decided yet',
        conflictingQuote: null,
        relationship: 'none',
        origin: 'semantic-check',
        quoteVerified: true,
      });
    }
  }

  // 2. Explicit undecided deadline
  if (!hasItemMatching(result, ['deadline', 'timeline', 'delivery date'])) {
    const deadlineUndecided = sentences.find(
      (s) => /(?:deadline|timeline|fixed\s+budget\s+or\s+deadline)/i.test(s) && matchesAnyPattern(s, UNDECIDED_PATTERNS),
    );
    if (deadlineUndecided) {
      result.push({
        item: 'Deadline',
        category: 'Timeline',
        status: 'Not decided',
        quote: deadlineUndecided,
        reason: 'The client explicitly stated there is no fixed deadline yet.',
        kind: 'constraint',
        valueState: 'undecided',
        details: 'No fixed deadline',
        conflictingQuote: null,
        relationship: 'none',
        origin: 'semantic-check',
        quoteVerified: true,
      });
    }
  }

  // 3. Explicit colour contradiction (e.g., "blue and white" vs "completely black and white" for main logo)
  const hasColourContradiction = result.some(
    (entry) =>
      entry.status === 'Contradictory' &&
      /colou?r/i.test(entry.item),
  );
  if (!hasColourContradiction) {
    const colouredSentence = sentences.find((s) =>
      /\b(?:blue|red|green|yellow|orange|purple|pink|gold|teal|navy)\b/i.test(s) &&
      /colou?r|logo|scheme|palette/i.test(s),
    );
    const monoSentence = sentences.find(
      (s) =>
        /\b(?:completely\s+)?black\s+and\s+white\b|\bmonochrome\b/i.test(s) &&
        /main\s+logo|logo\s+must\s+be|also\s+want/i.test(s),
    );

    if (colouredSentence && monoSentence && colouredSentence !== monoSentence) {
      const existingColourIdx = result.findIndex(
        (entry) => /colou?r/i.test(entry.item) && entry.status !== 'Missing',
      );
      if (existingColourIdx !== -1) {
        result[existingColourIdx] = {
          ...result[existingColourIdx],
          status: 'Contradictory',
          valueState: 'contradictory',
          quote: colouredSentence,
          conflictingQuote: monoSentence,
          relationship: 'contradiction',
          reason:
            'Two colour statements conflict: one requests a colour scheme while the other requires the main logo to be black and white.',
        };
      } else {
        result.push({
          item: 'Colour requirements',
          category: 'Design',
          status: 'Contradictory',
          quote: colouredSentence,
          conflictingQuote: monoSentence,
          relationship: 'contradiction',
          kind: 'preference',
          valueState: 'contradictory',
          details: 'Conflicting colour instructions — needs resolution',
          reason:
            'Two colour statements conflict: one requests a colour scheme while the other requires the main logo to be black and white.',
          origin: 'semantic-check',
          quoteVerified: true,
        });
      }
    }
  }

  // 4. Competing deadlines (e.g., "within 20 days" + "ideally within 10 days")
  // Scope strictly to completion/delivery/launch statements and exclude support/warranty periods
  // so "Deliver in 14 days. Include 30 days of support." is NOT falsely flagged contradictory!
  const hasTimelinePair = result.some(
    (entry) =>
      (entry.status === 'Contradictory' || entry.relationship === 'preferred_vs_acceptable') &&
      /deadline|timeline|delivery/i.test(entry.item),
  );
  if (!hasTimelinePair) {
    const dayMatches = sentences.filter(
      (s) =>
        /\b\d+\s+(?:days?|weeks?|months?)\b/i.test(s) &&
        /\b(?:complete|completed|deliver|delivery|finish|finished|launch|launched|deadline|ready|due|within)\b/i.test(s) &&
        !/\b(?:warranty|support|maintenance|guarantee|trial|refund)\b/i.test(s),
    );
    if (dayMatches.length >= 2) {
      const existing = result.findIndex(
        (entry) => /deadline|timeline/i.test(entry.item) && entry.status !== 'Missing',
      );
      const payload = {
        item: 'Timeline / competing deadlines',
        category: 'Timeline',
        status: 'Contradictory',
        quote: dayMatches[0],
        conflictingQuote: dayMatches[1],
        relationship: 'contradiction',
        kind: 'constraint',
        valueState: 'contradictory',
        details: `${dayMatches[0]} | ${dayMatches[1]}`,
        reason:
          'Multiple competing completion timeframes were stated; clarify which deadline takes priority.',
        origin: 'semantic-check',
        quoteVerified: true,
      };
      if (existing !== -1) {
        result[existing] = {
          ...result[existing],
          ...payload,
          item: result[existing].item,
        };
      } else {
        result.push(payload);
      }
    }
  }

  // 5. Compatible preferred vs. acceptable dates (preserve both, do NOT force contradiction)
  if (!result.some((e) => e.relationship === 'preferred_vs_acceptable')) {
    const prefMatch = sourceText.match(/preferred\s+(?:deadline|date)[^.!?\n]*/i);
    const acceptMatch = sourceText.match(/(?:can\s+)?accept\s+(?:delivery\s+)?by\s+[^.!?\n]*/i);
    if (prefMatch && acceptMatch) {
      const prefClause = prefMatch[0].trim();
      const acceptClause = acceptMatch[0].trim();
      const existingIdx = result.findIndex(
        (entry) => /deadline|timeline/i.test(entry.item) && entry.status === 'Confirmed',
      );
      if (existingIdx !== -1) {
        result[existingIdx] = {
          ...result[existingIdx],
          quote: prefClause,
          conflictingQuote: acceptClause,
          relationship: 'preferred_vs_acceptable',
          details: `Preferred: ${prefClause}; Acceptable: ${acceptClause}`,
        };
      } else {
        result.push({
          item: 'Preferred and acceptable deadline',
          category: 'Timeline',
          status: 'Confirmed',
          quote: prefClause,
          conflictingQuote: acceptClause,
          relationship: 'preferred_vs_acceptable',
          kind: 'constraint',
          valueState: 'explicit',
          details: `Preferred: ${prefClause}; Acceptable: ${acceptClause}`,
          reason:
            'Both a preferred deadline and a latest acceptable deadline were explicitly stated (compatible target vs. limit).',
          origin: 'semantic-check',
          quoteVerified: true,
        });
      }
    }
  }

  // 6. Payment capability confirmed -> ensure specific payment gateway/provider stays Missing if not named
  const hasPaymentCapability = result.some(
    (entry) =>
      entry.status !== 'Missing' &&
      /payment|upi|cash on delivery|cod|stripe|razorpay|paypal/i.test(`${entry.item} ${entry.quote || ''}`),
  );
  const namesSpecificGateway = result.some(
    (entry) =>
      entry.status === 'Confirmed' &&
      /\b(?:razorpay|stripe|paypal|paytm|phonepe|cashfree|ccavenue|square|adyen)\b/i.test(
        `${entry.item} ${entry.quote || ''}`,
      ),
  );
  if (hasPaymentCapability && !namesSpecificGateway && !hasItemMatching(result, ['payment gateway', 'payment provider'])) {
    result.push({
      item: 'Payment gateway / provider',
      category: 'Technical',
      status: 'Missing',
      quote: null,
      conflictingQuote: null,
      kind: 'decision',
      valueState: 'absent',
      details: null,
      relationship: 'none',
      reason:
        'Payment methods/capability were mentioned, but no specific payment gateway or provider (e.g., Razorpay, Stripe) was chosen.',
      origin: 'semantic-check',
      quoteVerified: false,
    });
  }

  return result;
}
