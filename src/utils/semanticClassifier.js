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
  /\bmight\s+need\b/i,
  /\bmay\s+need\b/i,
  /\bmaybe\b/i,
  /\boptional(?:ly)?\b/i,
  /\bdepending\s+on\b/i,
  /\bnice\s+to\s+have\b/i,
  /\blater\s+(?:update|phase|version)\b/i,
  /\bphase\s*2\b/i,
];

const OPTIONAL_PATTERNS = [
  /\boptional(?:ly)?\b/i,
  /\bnice\s+to\s+have\b/i,
  /\blater\s+(?:update|phase|version)\b/i,
  /\bif\s+possible\b/i,
  /\bphase\s*2\b/i,
  /\bmaybe\s+(?:include|add|also)\b/i,
];

/**
 * Identifies a budget statement that specifies a preferred/base amount AND a
 * maximum acceptable amount with a condition (e.g. "₹75,000 preferred, up to ₹90,000 if necessary").
 * These are CONFIRMED budgets — NOT Unclear or Missing!
 */
function isConfirmedBudgetRange(entry) {
  const hay = `${entry.item || ''} ${entry.category || ''}`.toLowerCase();
  if (!/\bbudget\b|\bcost\b|\bspend\b/.test(hay)) return false;
  const text = `${entry.quote || ''} ${entry.conflictingQuote || ''} ${entry.details || ''}`;
  const hasAmount = /(?:₹|rs\.?|inr|\$|usd|€|£)\s*\d[\d,]*/i.test(text);
  const hasRangeOrCap = /\b(?:preferred|base|target|up\s+to|maximum|max|flexible)\b/i.test(text);
  return hasAmount && hasRangeOrCap;
}

/**
 * Classifies a timeline sentence into a distinct project milestone type so
 * separate milestones (draft vs final, testing vs launch, working version vs launch)
 * are NEVER falsely treated as conflicting deadlines.
 */
function classifyMilestoneKind(text) {
  if (!text || typeof text !== 'string') return 'generic_deadline';
  const lower = text.toLowerCase();
  if (/\b(?:first|initial)\s+(?:edited\s+)?draft\b|\brough\s+cut\b|\binitial\s+concept\b/.test(lower)) {
    return 'first_draft';
  }
  if (/\b(?:first|initial)\s+working\s+version\b|\bmvp\b|\bprototype\b|\bbeta\b|\binitial\s+build\b/.test(lower)) {
    return 'first_working_version';
  }
  if (/\b(?:initial|application|app|beta|qa|uat|pilot)\s+testing\b|\btesting\s+phase\b|\bready\s+for\s+testing\b/.test(lower)) {
    return 'testing';
  }
  if (/\b(?:final\s+(?:video\s+)?delivery|final\s+version|final\s+handover|final\s+files?)\b/.test(lower)) {
    return 'final_delivery';
  }
  if (/\b(?:complete\s+(?:website\s+|app\s+)?launch|full\s+launch|public\s+launch|go[- ]live)\b/.test(lower)) {
    return 'complete_launch';
  }
  if (/\bpreferred\s+(?:deadline|date|delivery)\b/.test(lower)) {
    return 'preferred_deadline';
  }
  if (/\b(?:can\s+)?accept\s+(?:delivery\s+)?by\b|\bacceptable\s+(?:deadline|date|delivery)\b/.test(lower)) {
    return 'acceptable_deadline';
  }
  return 'generic_deadline';
}

function extractDaysValue(text) {
  if (!text) return null;
  const match = text.match(/(\d+)\s*(days?|weeks?|months?)/i);
  if (!match) return null;
  const num = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit.startsWith('month')) return num * 30;
  if (unit.startsWith('week')) return num * 7;
  return num;
}

const MILESTONE_STAGE_ORDER = {
  first_draft: 1,
  first_working_version: 2,
  testing: 3,
  final_delivery: 4,
  complete_launch: 5,
};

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

    // Budgets stating preferred + conditional max ("up to ₹90,000 if necessary") are CONFIRMED!
    if (isConfirmedBudgetRange(entry) && entry.status !== 'Not decided' && entry.status !== 'Contradictory') {
      entry.status = 'Confirmed';
      entry.valueState = 'explicit';
      entry.kind = 'constraint';
      entry.relationship = entry.relationship && entry.relationship !== 'none' ? entry.relationship : 'base_vs_max';
    }

    // Ensure conditional/optional feature phrases ("if possible", "optional", "might need")
    // never become Confirmed initial-scope items — EXCEPT confirmed conditional-cap budgets!
    const isBudgetCap = isConfirmedBudgetRange(entry);
    if (
      !isBudgetCap &&
      entry.status === 'Confirmed' &&
      (matchesAnyPattern(quote, CONDITIONAL_PATTERNS) ||
        matchesAnyPattern(entry.item, OPTIONAL_PATTERNS))
    ) {
      entry.status = 'Unclear';
      entry.valueState = 'conditional';
      entry.relationship = entry.relationship && entry.relationship !== 'none' ? entry.relationship : 'conditional';
      entry.reason = `${entry.reason} (Optional or conditional wording — needs confirmation.)`;
    }

    // Also preserve explicit conditional valueState if item name clearly marks it optional
    if (!isBudgetCap && entry.status !== 'Missing' && matchesAnyPattern(entry.item, OPTIONAL_PATTERNS)) {
      entry.valueState = 'conditional';
      if (entry.status === 'Confirmed') entry.status = 'Unclear';
    }

    // Normalize metadata defaults
    entry.kind = inferRequirementKind(entry);
    entry.valueState = inferValueState(entry);
    entry.details = entry.details || null;
    entry.conflictingQuote = entry.conflictingQuote || null;
    entry.relationship =
      entry.relationship || (entry.status === 'Contradictory' ? 'contradiction' : 'none');

    // Guard: "Project type" alone is context, never a deliverable
    if (entry.item.toLowerCase().includes('project type')) {
      entry.kind = 'context';
    }

    // Guard: revision rounds are constraints, never deliverables
    if (entry.item.toLowerCase().includes('revision')) {
      entry.kind = 'constraint';
    }

    // Guard: raw/source footage is an asset, never a desired output duration
    if (/\b(?:raw|source)\s+footage\b/i.test(entry.item)) {
      entry.kind = 'asset';
    }

    // Guard: source code handover / output formats are explicit deliverable/handover items
    if (/\bsource\s+code\s+handover\b|\beditable\s+project\s+files\b/i.test(entry.item)) {
      entry.kind = 'deliverable';
    }

    // Guard: existing written SCRIPT (e.g. voiceover script) stays an existing asset,
    // while voiceover RECORDING without confirmed ownership MUST remain Unclear/unresolved
    // so it is never listed as a confirmed completed deliverable!
    if (/\bvoiceover\s+script\b|\bscript\b/i.test(entry.item) && entry.valueState === 'existing_asset') {
      entry.kind = 'asset';
    } else if (
      /\bvoiceover(?:\s+recording)?\b/i.test(entry.item) &&
      !/\bscript\b/i.test(entry.item) &&
      entry.status === 'Confirmed' &&
      !/record(?:ed)?\s+by\s+(?:us|me|client|artist)|will\s+provide\s+(?:the\s+)?voiceover\s+recording|already\s+recorded/i.test(
        entry.quote || '',
      )
    ) {
      entry.status = 'Unclear';
      entry.kind = 'deliverable';
      entry.valueState = 'undecided';
      entry.reason =
        'Voiceover recording is requested, but recording ownership (client vs. voice talent) is not yet decided.';
    }

    // Guard: authentication/login is a feature, never a capacity specification
    if (/\b(?:auth|authentication|login|sign[- ]?in)\b/i.test(entry.item)) {
      entry.kind = 'feature';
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

  // 3. Explicit colour contradiction (generalised across logo, website, app, and brand)
  const hasColourContradiction = result.some(
    (entry) => entry.status === 'Contradictory' && /colou?r|theme|palette/i.test(entry.item),
  );
  if (!hasColourContradiction) {
    const colouredSentence = sentences.find(
      (s) =>
        /\b(?:blue|red|green|yellow|orange|purple|pink|gold|teal|navy|dark|bright|vibrant)\b/i.test(s) &&
        /colou?r|logo|website|theme|scheme|palette/i.test(s) &&
        !/\b(?:error\s+message|warning\s+message|success\s+message)\b/i.test(s),
    );
    const monoOrOpposingSentence = sentences.find(
      (s) =>
        s !== colouredSentence &&
        (
          (/\b(?:completely\s+)?black\s+and\s+white\b|\bmonochrome\b/i.test(s) &&
            /main\s+logo|logo\s+must\s+be|also\s+want|website|overall|design/i.test(s)) ||
          (/\b(?:dark\s+(?:and\s+minimal|theme|mode)|black\s+and\s+white)\b/i.test(s) &&
            /\b(?:bright|vibrant|colou?rful)\b/i.test(colouredSentence || '')) ||
          (/\b(?:bright|vibrant|colou?rful)\b/i.test(s) &&
            /\b(?:dark|minimal|black\s+and\s+white)\b/i.test(colouredSentence || '') &&
            /colou?r|theme|scheme|palette|website|logo|design/i.test(s)) ||
          (/\b(?:red|blue|green|yellow|orange|purple|pink|black|white|gold|teal|navy)\b/i.test(s) &&
            /\b(?:however|instead|but\s+also|conflict)\b/i.test(s) &&
            /colou?r|theme|scheme|palette|website|logo/i.test(s))
        ),
    );

    if (colouredSentence && monoOrOpposingSentence) {
      const existingColourIdx = result.findIndex(
        (entry) => /colou?r|theme/i.test(entry.item) && entry.status !== 'Missing',
      );
      const isLogoContext = /\blogo\b/i.test(`${colouredSentence} ${monoOrOpposingSentence}`);
      const payload = {
        item: isLogoContext ? 'Colour requirements' : 'Website / design colour scheme',
        category: 'Design',
        status: 'Contradictory',
        quote: colouredSentence,
        conflictingQuote: monoOrOpposingSentence,
        relationship: 'contradiction',
        kind: 'preference',
        valueState: 'contradictory',
        details: 'Conflicting colour instructions — needs resolution',
        reason:
          'Two colour or theme statements conflict and need clarification on which scheme takes priority.',
      };
      if (existingColourIdx !== -1) {
        result[existingColourIdx] = {
          ...result[existingColourIdx],
          ...payload,
        };
      } else {
        result.push({
          ...payload,
          origin: 'semantic-check',
          quoteVerified: true,
        });
      }
    }
  }

  // 4. Milestone-aware deadline analysis:
  // - Distinct milestones (first draft vs final delivery, testing vs launch,
  //   first working version vs complete launch) are NEVER flagged as Contradictory!
  // - Each distinct milestone is preserved separately as Confirmed.
  // - If an earlier-stage milestone has a LATER date than a later-stage milestone
  //   (e.g., working version in 30 days vs complete launch in 20 days), BOTH stay Confirmed
  //   and a non-destructive sequencing warning/question is recorded.
  // - Only two deadlines describing the SAME milestone kind (e.g., both generic_deadline
  //   like "within 20 days" and "ideally within 10 days") are marked Contradictory.
  const hasTimelinePair = result.some(
    (entry) =>
      (entry.status === 'Contradictory' || entry.relationship === 'preferred_vs_acceptable') &&
      /deadline|timeline|delivery/i.test(entry.item),
  );
  if (!hasTimelinePair) {
    const timelineSentences = sentences.filter(
      (s) =>
        /\b\d+\s+(?:days?|weeks?|months?)\b/i.test(s) &&
        /\b(?:complete|completed|deliver|delivery|finish|finished|launch|launched|deadline|ready|due|within|draft|testing|version|prototype|beta)\b/i.test(s) &&
        !/\b(?:warranty|support|maintenance|guarantee|trial|refund|footage|duration|seconds?|minutes?)\b/i.test(s),
    );

    if (timelineSentences.length === 1) {
      const m = {
        sentence: timelineSentences[0],
        milestone: classifyMilestoneKind(timelineSentences[0]),
        days: extractDaysValue(timelineSentences[0]),
      };
      const alreadyHasTimeline = result.some(
        (entry) =>
          entry.status !== 'Missing' &&
          ((entry.category || '').toLowerCase() === 'timeline' ||
            /deadline|timeline|milestone|first\s+(?:draft|version|working\s+version)/i.test(entry.item || '')),
      );
      if (!alreadyHasTimeline && m.milestone !== 'generic_deadline') {
        const singleLabels = {
          first_draft: 'First draft milestone',
          first_working_version: 'First working version milestone',
          testing: 'Initial testing milestone',
          final_delivery: 'Final delivery milestone',
          complete_launch: 'Complete launch milestone',
          preferred_deadline: 'Preferred deadline',
          acceptable_deadline: 'Acceptable deadline',
        };
        result.push({
          item: singleLabels[m.milestone] || 'Project milestone',
          category: 'Timeline',
          status: 'Confirmed',
          quote: m.sentence,
          conflictingQuote: null,
          relationship: 'none',
          kind: 'constraint',
          valueState: 'explicit',
          milestoneKind: m.milestone,
          details: m.days != null ? `Target: ${m.sentence}` : null,
          reason: 'Explicit project milestone deadline confirmed in the request.',
          origin: 'semantic-check',
          quoteVerified: true,
        });
      }
    }

    if (timelineSentences.length >= 2) {
      const classified = timelineSentences.map((sentence) => ({
        sentence,
        milestone: classifyMilestoneKind(sentence),
        days: extractDaysValue(sentence),
      }));

      // Group by milestone kind
      const distinctKinds = new Set(classified.map((c) => c.milestone));
      const allSameEvent = distinctKinds.size === 1;

      if (allSameEvent) {
        // Genuine competing deadlines for the SAME event!
        const existing = result.findIndex(
          (entry) => /deadline|timeline/i.test(entry.item) && entry.status !== 'Missing',
        );
        const payload = {
          item: 'Timeline / competing deadlines',
          category: 'Timeline',
          status: 'Contradictory',
          quote: classified[0].sentence,
          conflictingQuote: classified[1].sentence,
          relationship: 'contradiction',
          kind: 'constraint',
          valueState: 'contradictory',
          details: `${classified[0].sentence} | ${classified[1].sentence}`,
          reason:
            'Multiple competing completion timeframes were stated for the same milestone; clarify which deadline takes priority.',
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
      } else {
        // Distinct milestones — preserve EACH separately as Confirmed (NOT contradictory!)
        const milestoneLabels = {
          first_draft: 'First draft milestone',
          first_working_version: 'First working version milestone',
          testing: 'Initial testing milestone',
          final_delivery: 'Final delivery milestone',
          complete_launch: 'Complete launch milestone',
          preferred_deadline: 'Preferred deadline',
          acceptable_deadline: 'Acceptable deadline',
          generic_deadline: 'Delivery deadline',
        };

        for (const m of classified) {
          const alreadyHasQuote = result.some(
            (entry) =>
              entry.status !== 'Missing' &&
              entry.quote &&
              entry.quote.toLowerCase().includes(m.sentence.toLowerCase().slice(0, 20)),
          );
          if (alreadyHasQuote) continue;
          result.push({
            item: milestoneLabels[m.milestone] || 'Project milestone',
            category: 'Timeline',
            status: 'Confirmed',
            quote: m.sentence,
            conflictingQuote: null,
            relationship: 'none',
            kind: 'constraint',
            valueState: 'explicit',
            milestoneKind: m.milestone,
            details: m.days != null ? `Target: ${m.sentence}` : null,
            reason: 'Distinct project milestone preserved separately from other timeline dates.',
            origin: 'semantic-check',
            quoteVerified: true,
          });
        }

        // Check for chronological inversion (e.g., first working version in 30 days vs complete launch in 20 days)
        const ordered = classified
          .filter((c) => MILESTONE_STAGE_ORDER[c.milestone] && c.days != null)
          .sort((a, b) => MILESTONE_STAGE_ORDER[a.milestone] - MILESTONE_STAGE_ORDER[b.milestone]);

        if (ordered.length >= 2) {
          const earlier = ordered[0];
          const later = ordered[ordered.length - 1];
          if (earlier.days > later.days) {
            const alreadyFlagged = result.some((e) => e.item === 'Milestone sequence clarification');
            if (!alreadyFlagged) {
              result.push({
                item: 'Milestone sequence clarification',
                category: 'Timeline',
                status: 'Unclear',
                quote: earlier.sentence,
                conflictingQuote: later.sentence,
                relationship: 'none',
                kind: 'decision',
                valueState: 'unclear',
                details: 'Earlier-stage milestone date is later than final/launch milestone date',
                reason:
                  'Both milestones are preserved separately as Confirmed, but the sequence appears reversed — clarify which date applies first.',
                origin: 'semantic-check',
                quoteVerified: true,
              });
            }
          }
        }
      }
    }
  }

  // 5. Compatible preferred vs. acceptable dates (preserve both, do NOT force contradiction)
  if (!result.some((e) => e.relationship === 'preferred_vs_acceptable')) {
    const prefMatch = sourceText.match(/preferred\s+(?:delivery\s+)?(?:deadline|date)[^.,;!?\n]*/i);
    const acceptMatch = sourceText.match(/(?:can\s+)?accept\s+(?:delivery\s+)?by\s+[^.,;!?\n]*/i);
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
