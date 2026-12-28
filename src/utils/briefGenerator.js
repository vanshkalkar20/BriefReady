const TBC = 'To be confirmed.';

function textOf(entry) {
  return `${entry.item || ''} ${entry.category || ''} ${entry.details || ''}`.toLowerCase();
}

function isBudgetEntry(entry) {
  const hay = `${entry.item || ''} ${entry.category || ''}`.toLowerCase();
  return /\bbudget\b|\bcost\b|\bprice\b|\bpricing\b|\bspend\b|\bfee\b|\brate\b/.test(hay);
}

function isTimelineEntry(entry) {
  const hay = `${entry.item || ''} ${entry.category || ''}`.toLowerCase();
  return (
    /\bdeadline\b|\btimeline\b|\bdelivery\s+date\b|\bdue\s+date\b|\blaunch\b|\bturnaround\b|\bdraft\s+delivery\b|\bfinal\s+delivery\b|\bpreferred\s+date\b|\bacceptable\s+date\b/.test(
      hay,
    ) && !isBudgetEntry(entry)
  );
}

/**
 * Formats a single verified item into a human-readable line that preserves
 * exact values, ranges, relationships, asset states, and contradictions.
 */
function formatEntryLine(entry) {
  const detailText = entry.details ? ` — ${entry.details}` : '';

  if (entry.status === 'Contradictory') {
    const second = entry.conflictingQuote ? ` vs. "${entry.conflictingQuote}"` : '';
    return `${entry.item} [CONFLICT — needs resolution]: "${entry.quote}"${second}${detailText}`;
  }

  if (entry.status === 'Not decided') {
    return `${entry.item} [Not decided]: "${entry.quote}"${detailText}`;
  }

  if (entry.status === 'Unclear') {
    const tag = entry.valueState === 'conditional' ? 'Conditional / needs confirmation' : 'Needs clarification';
    const pair = entry.conflictingQuote ? ` / "${entry.conflictingQuote}"` : '';
    return `${entry.item} [${tag}]: "${entry.quote}"${pair}${detailText}`;
  }

  if (entry.status === 'Confirmed') {
    let prefix = '';
    if (entry.valueState === 'existing_asset') prefix = '[Existing client asset] ';
    else if (entry.valueState === 'needs_creation') prefix = '[Content creation required] ';
    else if (entry.valueState === 'not_available') prefix = '[Not yet available] ';

    if (entry.relationship === 'preferred_vs_acceptable' && entry.conflictingQuote) {
      return `${entry.item}: Preferred "${entry.quote}"; Acceptable "${entry.conflictingQuote}"${detailText}`;
    }
    if (entry.relationship === 'base_vs_max' && entry.conflictingQuote) {
      return `${entry.item}: Base "${entry.quote}"; Max "${entry.conflictingQuote}"${detailText}`;
    }
    if (entry.relationship === 'draft_vs_final' && entry.conflictingQuote) {
      return `${entry.item}: Draft "${entry.quote}"; Final "${entry.conflictingQuote}"${detailText}`;
    }
    return `${prefix}${entry.item}: "${entry.quote}"${detailText}`;
  }

  return `${entry.item}: ${TBC}`;
}

/**
 * Computes the overall verification status for a brief field from its matched entries.
 * Never upgrades Missing/Unclear/Not decided/Contradictory to Confirmed.
 */
function summarizeField(entries, fallbackText = TBC, fallbackStatus = 'Missing') {
  const active = entries.filter((e) => e.status !== 'Missing');

  if (active.length === 0) {
    return {
      value: fallbackText,
      verificationStatus: fallbackStatus,
      quotes: [],
    };
  }

  const lines = active.map(formatEntryLine);
  const quotes = [];
  for (const e of active) {
    if (e.quote) quotes.push(e.quote);
    if (e.conflictingQuote) quotes.push(e.conflictingQuote);
  }

  let status = 'Confirmed';
  if (active.some((e) => e.status === 'Contradictory')) {
    status = 'Contradictory';
  } else if (active.every((e) => e.status === 'Not decided')) {
    status = 'Not decided';
  } else if (active.some((e) => e.status === 'Unclear' || e.status === 'Not decided')) {
    status = 'Unclear';
  }

  // Note if some items in this field remain explicitly Missing alongside Confirmed items
  const missingNames = entries
    .filter((e) => e.status === 'Missing')
    .map((e) => e.item);
  if (missingNames.length > 0 && active.some((e) => e.status === 'Confirmed')) {
    lines.push(`Still to be confirmed: ${missingNames.join(', ')}.`);
  }

  return {
    value: lines.join('\n'),
    verificationStatus: status,
    quotes,
  };
}

/**
 * Extensible project-specific brief templates.
 * Strict exclude guards ensure budget never leaks into timeline (and vice versa).
 */
function getTemplateFields(projectType) {
  const type = (projectType || 'unknown').toLowerCase();

  const budgetField = {
    key: 'budget',
    label: 'Budget',
    match: (e) => isBudgetEntry(e),
    exclude: (e) => isTimelineEntry(e),
  };

  const timelineField = {
    key: 'timeline',
    label: 'Timeline / Deadline',
    match: (e) => isTimelineEntry(e),
    exclude: (e) => isBudgetEntry(e),
  };

  if (type === 'unknown') {
    return [
      {
        key: 'businessType',
        label: 'Business Type',
        match: (e) => /business\s*type|industry|store|company|startup|clinic|cafe/i.test(textOf(e)),
      },
      {
        key: 'objective',
        label: 'Objective',
        match: (e) => /objective|goal|purpose|online presence|problem/i.test(textOf(e)),
      },
      {
        key: 'projectType',
        label: 'Project Type',
        fallbackText: 'Undecided — exploration / discovery stage.',
        fallbackStatus: 'Not decided',
        match: (e) => /project\s*type/i.test(e.item),
      },
      {
        key: 'possibleDirections',
        label: 'Possible Directions',
        match: (e) => /direction|website or (?:an )?app|option|solution/i.test(textOf(e)),
      },
      {
        key: 'designPreferences',
        label: 'Design Preferences',
        match: (e) => /design|style|attractive|easy|modern|clean|colour|color|preference/i.test(textOf(e)),
      },
      budgetField,
      {
        key: 'deadline',
        label: 'Deadline',
        match: (e) => isTimelineEntry(e),
        exclude: (e) => isBudgetEntry(e),
      },
      {
        key: 'projectStage',
        label: 'Project Stage',
        fallbackText: 'Exploration / discovery — no implementation scope confirmed yet.',
        fallbackStatus: 'Not decided',
        match: (e) => /stage|explore|discovery|discuss/i.test(textOf(e)),
      },
    ];
  }

  if (type === 'logo design') {
    return [
      {
        key: 'brandName',
        label: 'Brand Name',
        match: (e) => /brand\s*name|company\s*name|business\s*name|startup\s*name/i.test(e.item),
      },
      {
        key: 'logoElements',
        label: 'Logo Elements & Type',
        match: (e) => /logo\s*element|icon|symbol|wordmark|monogram|tagline|project\s*type/i.test(e.item),
      },
      {
        key: 'designPreferences',
        label: 'Design Preferences',
        match: (e) => /design|style|aesthetic|minimal|modern|clean|professional|reference|mood/i.test(textOf(e)) && !/colou?r/i.test(e.item),
      },
      {
        key: 'colourRequirements',
        label: 'Colour Requirements',
        match: (e) => /colou?r|palette|monochrome|black\s+and\s+white/i.test(textOf(e)),
      },
      {
        key: 'initialConcepts',
        label: 'Initial Concepts / Variations',
        match: (e) => /concept|variation|option/i.test(e.item),
      },
      {
        key: 'revisionRounds',
        label: 'Revision Rounds',
        match: (e) => /revision/i.test(e.item),
      },
      {
        key: 'fileFormats',
        label: 'File Formats',
        match: (e) => /format|png|svg|pdf|eps|vector|source\s*file/i.test(textOf(e)) || e.kind === 'output_format',
      },
      {
        key: 'intendedUsage',
        label: 'Intended Usage',
        match: (e) => /usage|where|print|web|social|packaging|merch/i.test(e.item),
      },
      budgetField,
      timelineField,
    ];
  }

  if (type === 'video editing') {
    return [
      {
        key: 'videoPurpose',
        label: 'Video Purpose',
        match: (e) => /purpose|objective|promo|promotional|project\s*type|business/i.test(e.item),
      },
      {
        key: 'rawFootage',
        label: 'Raw Footage',
        match: (e) => /raw\s*footage|source\s*footage|footage|clips/i.test(textOf(e)),
      },
      {
        key: 'desiredDuration',
        label: 'Desired Duration',
        match: (e) => /duration|length|runtime|seconds|minutes/i.test(textOf(e)),
      },
      {
        key: 'platforms',
        label: 'Platforms & Aspect Ratio',
        match: (e) => /platform|instagram|youtube|tiktok|reel|social\s*media|aspect\s*ratio|vertical|16:9|9:16/i.test(textOf(e)),
      },
      {
        key: 'editingRequirements',
        label: 'Editing Requirements',
        match: (e) => /edit|transition|motion|grading|pacing|cut|intro|outro|effect/i.test(e.item) && !/subtitle|caption|music/i.test(e.item),
      },
      {
        key: 'brandAssets',
        label: 'Brand Assets',
        match: (e) => /brand\s*asset|logo|asset|graphic|overlay/i.test(e.item),
      },
      {
        key: 'musicRequirements',
        label: 'Music Requirements',
        match: (e) => /music|audio|sound|voiceover/i.test(textOf(e)),
      },
      {
        key: 'subtitles',
        label: 'Subtitles / Captions',
        match: (e) => /subtitle|caption/i.test(textOf(e)),
      },
      {
        key: 'outputFormats',
        label: 'Output Formats',
        match: (e) => /format|mp4|mov|resolution|4k|1080p|export/i.test(textOf(e)) || e.kind === 'output_format',
      },
      {
        key: 'revisionRounds',
        label: 'Revision Rounds',
        match: (e) => /revision/i.test(e.item),
      },
      budgetField,
      {
        key: 'timeline',
        label: 'Draft & Final Delivery Timeline',
        match: (e) => isTimelineEntry(e),
        exclude: (e) => isBudgetEntry(e),
      },
    ];
  }

  if (type === 'mobile app') {
    return [
      {
        key: 'projectPurpose',
        label: 'Project Purpose',
        match: (e) => /purpose|objective|project\s*type|business/i.test(e.item),
      },
      {
        key: 'platforms',
        label: 'Platforms',
        match: (e) => /platform|android|ios|cross-platform|flutter|react\s*native/i.test(textOf(e)),
      },
      {
        key: 'userRoles',
        label: 'User Roles',
        match: (e) => /user\s*role|user\s*type|role|customer|admin\s*role|delivery\s*partner/i.test(e.item),
      },
      {
        key: 'customerFeatures',
        label: 'Customer & Core Features',
        match: (e) =>
          (e.kind === 'feature' || /feature|login|account|cart|browse|search|order|booking|notification/i.test(e.item)) &&
          !/admin|payment|upi|cod|delivery/i.test(e.item),
      },
      {
        key: 'adminFeatures',
        label: 'Admin Features',
        match: (e) => /admin|dashboard|panel|inventory|order\s*management/i.test(e.item),
      },
      {
        key: 'paymentMethods',
        label: 'Payment Methods & Provider',
        match: (e) => /payment|upi|cash\s*on\s*delivery|cod|gateway|razorpay|stripe/i.test(textOf(e)),
      },
      {
        key: 'deliveryFunctionality',
        label: 'Delivery Functionality',
        match: (e) => /delivery\s*(?:app|partner|tracking|function|feature|slot)/i.test(e.item) && !isTimelineEntry(e),
      },
      {
        key: 'assetsAndContent',
        label: 'Existing Assets & Content Creation',
        match: (e) => e.kind === 'asset' || /asset|photo|image|content|description|copy/i.test(e.item),
      },
      {
        key: 'capacityRequirements',
        label: 'Capacity Requirements',
        match: (e) => /capacity|users|products|students|scale|count/i.test(e.item) && !isBudgetEntry(e),
      },
      {
        key: 'technicalAndDistribution',
        label: 'Technical & Store Distribution',
        match: (e) => /backend|api|database|store|distribution|play\s*store|app\s*store/i.test(e.item),
      },
      budgetField,
      timelineField,
    ];
  }

  // Default rich template for website, branding, content writing
  if (type === 'branding') {
    return [
      { key: 'brandContext', label: 'Brand Name & Context', match: (e) => /brand\s*name|business|purpose|project\s*type/i.test(e.item) },
      { key: 'identityElements', label: 'Brand Identity Requirements', match: (e) => /identity|stationery|card|social\s*template|collateral/i.test(e.item) },
      { key: 'logoRequirements', label: 'Logo Requirements', match: (e) => /logo|wordmark|concept|variation/i.test(e.item) },
      { key: 'colourPalette', label: 'Colour Palette', match: (e) => /colou?r|palette/i.test(e.item) },
      { key: 'typography', label: 'Typography', match: (e) => /typography|font|typeface/i.test(e.item) },
      { key: 'brandGuidelines', label: 'Brand Guidelines & Formats', match: (e) => /guideline|style\s*guide|format|pdf|svg|png/i.test(textOf(e)) },
      { key: 'revisionRounds', label: 'Revision Rounds', match: (e) => /revision/i.test(e.item) },
      budgetField,
      timelineField,
    ];
  }

  if (type === 'content writing') {
    return [
      { key: 'contentType', label: 'Content Type & Purpose', match: (e) => /content\s*type|purpose|project\s*type|blog|article|copy/i.test(e.item) },
      { key: 'wordCount', label: 'Word Count & Volume', match: (e) => /word\s*count|length|volume|count|products/i.test(e.item) },
      { key: 'targetAudience', label: 'Target Audience', match: (e) => /audience|reader|customer/i.test(e.item) },
      { key: 'toneAndLanguage', label: 'Tone & Language', match: (e) => /tone|voice|language|style/i.test(e.item) },
      { key: 'sourceAssets', label: 'Source Material & Assets', match: (e) => e.kind === 'asset' || /asset|photo|brief|source|reference/i.test(e.item) },
      { key: 'revisionRounds', label: 'Revision Rounds', match: (e) => /revision/i.test(e.item) },
      budgetField,
      timelineField,
    ];
  }

  // Website (and safe default for any structured build project)
  return [
    {
      key: 'projectPurpose',
      label: 'Project Purpose',
      match: (e) => /purpose|objective|business|brand\s*name|project\s*type/i.test(e.item),
    },
    {
      key: 'pagesAndScope',
      label: 'Pages & Scope',
      match: (e) => /page|sitemap|scope|product\s*capacity|capacity|student|count/i.test(e.item) && !/project\s*type/i.test(e.item),
    },
    {
      key: 'features',
      label: 'Features',
      match: (e) =>
        e.kind === 'feature' ||
        /feature|form|cart|login|payment|upi|cod|admin|booking|search|checkout|filter/i.test(e.item),
      exclude: (e) => /gateway|provider|backend\s*tech/i.test(e.item),
    },
    {
      key: 'designPreferences',
      label: 'Design Preferences',
      match: (e) => /design|style|colou?r|palette|layout|reference|modern|clean|attractive|responsive|theme/i.test(e.item),
    },
    {
      key: 'platformCompatibility',
      label: 'Platform Compatibility',
      match: (e) => /platform|mobile|desktop|tablet|responsive|browser|compatib/i.test(e.item) && !/technology|cms|stack/i.test(e.item),
    },
    {
      key: 'contentAndAssets',
      label: 'Content & Assets',
      match: (e) => e.kind === 'asset' || /content|photo|photograph|image|copy|description|logo|asset|brand\s*asset/i.test(e.item),
    },
    {
      key: 'hostingAndDomain',
      label: 'Hosting & Domain',
      match: (e) => /hosting|domain|dns|ssl|deployment/i.test(e.item),
    },
    budgetField,
    timelineField,
    {
      key: 'technicalDecisions',
      label: 'Technical Decisions',
      match: (e) => /technology|tech\s*stack|cms|wordpress|shopify|webflow|framework|gateway|provider|backend|database|api/i.test(e.item),
    },
    {
      key: 'revisionsAndDone',
      label: 'Revisions & Definition of Done',
      match: (e) => /revision|definition\s*of\s*done|acceptance|sign-off/i.test(e.item),
    },
  ];
}

/**
 * Generates a rich, project-specific Draft Project Brief strictly from verified data.
 * Guarantees ZERO verified non-Missing items are dropped: anything not captured by
 * a named template field is placed in "Additional Verified Details".
 */
export function generateDraftBrief(projectType, items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const template = getTemplateFields(projectType);
  const consumed = new Set();
  const fields = [];

  for (const spec of template) {
    const matched = safeItems.filter((entry) => {
      if (spec.exclude && spec.exclude(entry)) return false;
      return spec.match(entry);
    });

    for (const entry of matched) {
      if (entry.id) consumed.add(entry.id);
      else consumed.add(entry.item);
    }

    const summary = summarizeField(
      matched,
      spec.fallbackText || TBC,
      spec.fallbackStatus || 'Missing',
    );

    fields.push({
      key: spec.key,
      label: spec.label,
      value: summary.value,
      verificationStatus: summary.verificationStatus,
      quotes: summary.quotes,
      userEdited: false,
    });
  }

  // Catch-all safety net: preserve ANY remaining non-Missing verified item so nothing disappears!
  const leftover = safeItems.filter((entry) => {
    if (entry.status === 'Missing') return false;
    const key = entry.id || entry.item;
    return !consumed.has(key);
  });

  if (leftover.length > 0) {
    const summary = summarizeField(leftover);
    fields.push({
      key: 'additionalVerifiedDetails',
      label: 'Additional Verified Details',
      value: summary.value,
      verificationStatus: summary.verificationStatus,
      quotes: summary.quotes,
      userEdited: false,
    });
  }

  return fields;
}

const PROJECT_TYPE_NAMES = new Set([
  'website',
  'logo design',
  'video editing',
  'mobile app',
  'branding',
  'content writing',
  'project type',
  'e-commerce website',
]);

function isProjectTypeOnly(entry) {
  const name = (entry.item || '').trim().toLowerCase();
  if (name === 'project type' || name.startsWith('project type')) return true;
  if (PROJECT_TYPE_NAMES.has(name)) return true;
  return false;
}

function isDeliverableOrFormat(entry) {
  if (isProjectTypeOnly(entry)) return false;
  if (entry.kind === 'specification' || entry.kind === 'constraint' || entry.kind === 'context') {
    return false;
  }
  if (entry.kind === 'deliverable' || entry.kind === 'output_format') {
    return true;
  }
  const name = (entry.item || '').toLowerCase();
  if (/revision|duration|length|capacity|student|budget|deadline|timeline|platform|android|ios/i.test(name)) {
    return false;
  }
  return /concept|variation|file\s*format|output\s*format|png|svg|pdf|mp4|promotional\s*video|edited\s*video|brand\s*guideline|black-and-white\s*variation|source\s*file|product\s*description/i.test(
    name,
  );
}

/**
 * Generates a cleanly classified Deliverables Checklist:
 * - group: 'confirmed'   -> Explicitly confirmed deliverables / output formats
 * - group: 'conditional' -> Conditional, unclear, undecided, or contradictory deliverables
 * - group: 'discuss'     -> Missing/unresolved project decisions (NOT deliverables)
 *
 * Strictly excludes project types ("Website", "Logo Design", "Video Editing"),
 * constraints ("3 revision rounds"), and specifications ("60–90 seconds", "500 students")
 * from Confirmed deliverables!
 */
export function generateDeliverables(projectType, items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const isExploratory = !projectType || projectType.toLowerCase() === 'unknown';
  const deliverables = [];
  const seen = new Set();

  const pushUnique = (obj) => {
    const key = obj.name.trim().toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    deliverables.push(obj);
  };

  // 1. Confirmed deliverables (never invent deliverables on exploratory/unknown requests)
  if (!isExploratory) {
    for (const entry of safeItems) {
      if (entry.status !== 'Confirmed' || !entry.quote) continue;
      if (!isDeliverableOrFormat(entry)) continue;
      // Do not mark existing client assets as deliverables to produce
      if (entry.valueState === 'existing_asset' || entry.valueState === 'not_available') continue;

      const label = entry.details
        ? `${entry.item}: ${entry.details}`
        : `${entry.item} (quoted: "${entry.quote}")`;

      pushUnique({
        id: `del-verified-${deliverables.length + 1}`,
        name: label,
        checked: true,
        status: 'Confirmed',
        group: 'confirmed',
        kind: entry.kind || 'deliverable',
        quote: entry.quote,
        source: 'verified',
        userEdited: false,
      });
    }
  }

  // 2. Conditional / unclear / undecided / contradictory deliverables
  for (const entry of safeItems) {
    if (entry.status === 'Confirmed' || entry.status === 'Missing') continue;
    if (!isDeliverableOrFormat(entry)) continue;

    const note = entry.details || (entry.quote ? `"${entry.quote}"` : TBC);
    pushUnique({
      id: `del-verified-${deliverables.length + 1}`,
      name: `${entry.item} — ${note} (${entry.status})`,
      checked: false,
      status: entry.status,
      group: 'conditional',
      kind: entry.kind || 'deliverable',
      quote: entry.quote || null,
      source: 'verified',
      userEdited: false,
    });
  }

  // 3. Items to be discussed (unresolved project decisions — NOT deliverables)
  for (const entry of safeItems) {
    if (entry.status === 'Confirmed') continue;
    if (isDeliverableOrFormat(entry)) continue;
    if (isProjectTypeOnly(entry) && entry.status !== 'Not decided') continue;

    const detail =
      entry.status === 'Contradictory' && entry.conflictingQuote
        ? `Conflict: "${entry.quote}" vs. "${entry.conflictingQuote}"`
        : entry.status === 'Not decided'
          ? `Not decided yet ("${entry.quote}")`
          : entry.status === 'Unclear' && entry.quote
            ? `Needs clarification ("${entry.quote}")`
            : TBC;

    pushUnique({
      id: `del-verified-${deliverables.length + 1}`,
      name: `${entry.item} — ${detail}`,
      checked: false,
      status: entry.status,
      group: 'discuss',
      kind: entry.kind || 'decision',
      quote: entry.quote || null,
      source: 'verified',
      userEdited: false,
    });
  }

  return deliverables;
}
