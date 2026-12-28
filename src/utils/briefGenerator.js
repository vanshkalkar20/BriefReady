const TBC = 'To be confirmed.';

function nameOf(entry) {
  return (entry.item || '').toLowerCase();
}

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
    /\bdeadline\b|\btimeline\b|\bdelivery\s+date\b|\bdue\s+date\b|\blaunch\b|\bturnaround\b|\bmilestone\b|\bfirst\s+draft\b|\bfinal\s+delivery\b|\bfirst\s+working\s+version\b|\btesting\s+milestone\b|\bpreferred\s+date\b|\bacceptable\s+date\b|\bsequence\b/.test(
      hay,
    ) && !isBudgetEntry(entry)
  );
}

function isRawFootageEntry(entry) {
  return /\b(?:raw|source)\s+footage\b|\bclips\b/i.test(entry.item || '');
}

function isAuthEntry(entry) {
  return /\b(?:auth|authentication|login|sign[- ]?in|sign[- ]?up)\b/i.test(entry.item || '');
}

function isDashboardEntry(entry) {
  return /\b(?:admin|restaurant[- ]owner|owner\s+dashboard|dashboard|management\s+panel|portal)\b/i.test(
    entry.item || '',
  );
}

function isDeliveryRoleEntry(entry) {
  return /\bdelivery[- ]partner\b|\bdelivery\s+app\b|\bdelivery\s+tracking\b|\bdelivery\s+functionality\b|\bdelivery\s+rider\b/i.test(
    entry.item || '',
  );
}

function isPaymentMethodOrGateway(entry) {
  return /\b(?:payment|upi|credit\s+card|debit\s+card|cash\s+on\s+delivery|cod|gateway|razorpay|stripe|paypal)\b/i.test(
    textOf(entry),
  );
}

/**
 * Formats a single verified item into a clear line preserving its own status tag,
 * exact values, ranges, relationships, asset states, and contradictions.
 */
function formatEntryLine(entry, includeStatusPrefix = false) {
  const detailText = entry.details ? ` — ${entry.details}` : '';
  const statusPrefix = includeStatusPrefix ? `[${entry.status}] ` : '';

  if (entry.status === 'Contradictory') {
    const second = entry.conflictingQuote ? ` vs. "${entry.conflictingQuote}"` : '';
    return `${entry.item} [CONFLICT — needs resolution]: "${entry.quote}"${second}${detailText}`;
  }

  if (entry.status === 'Not decided') {
    return `${entry.item} [Not decided]: "${entry.quote}"${detailText}`;
  }

  if (entry.status === 'Unclear') {
    const tag =
      entry.valueState === 'conditional'
        ? 'Optional / conditional'
        : 'Needs clarification';
    const pair = entry.conflictingQuote ? ` / "${entry.conflictingQuote}"` : '';
    return `${entry.item} [${tag}]: "${entry.quote}"${pair}${detailText}`;
  }

  if (entry.status === 'Confirmed') {
    let roleTag = '';
    if (entry.valueState === 'existing_asset') roleTag = '[Existing client asset] ';
    else if (entry.valueState === 'needs_creation') roleTag = '[Content creation required] ';
    else if (entry.valueState === 'not_available') roleTag = '[Not yet available] ';

    if (entry.relationship === 'preferred_vs_acceptable' && entry.conflictingQuote) {
      return `${statusPrefix}${entry.item}: Preferred "${entry.quote}"; Acceptable "${entry.conflictingQuote}"${detailText}`;
    }
    if (entry.relationship === 'base_vs_max' && entry.conflictingQuote) {
      return `${statusPrefix}${entry.item}: Preferred/Base "${entry.quote}"; Maximum "${entry.conflictingQuote}"${detailText}`;
    }
    if (entry.relationship === 'draft_vs_final' && entry.conflictingQuote) {
      return `${statusPrefix}${entry.item}: Draft "${entry.quote}"; Final "${entry.conflictingQuote}"${detailText}`;
    }
    return `${roleTag || statusPrefix}${entry.item}: "${entry.quote}"${detailText}`;
  }

  return `${entry.item}: ${TBC}`;
}

/**
 * Computes a truthful section-level status WITHOUT downgrading confirmed items.
 * - If ALL active items are Confirmed -> 'Confirmed'
 * - If SOME items are Confirmed AND some are Unclear/Not decided/Missing -> 'Partial'
 * - If ANY item is Contradictory -> 'Contradictory' (individual items still keep their own status)
 * - If ALL active are Not decided -> 'Not decided'
 * - If ALL active are Unclear -> 'Unclear'
 * - If NONE active -> 'Missing'
 */
function summarizeField(entries, fallbackText = TBC, fallbackStatus = 'Missing') {
  const active = entries.filter((e) => e.status !== 'Missing');
  const missing = entries.filter((e) => e.status === 'Missing');

  if (active.length === 0) {
    return {
      value: fallbackText,
      verificationStatus: fallbackStatus,
      quotes: [],
      itemStatuses: missing.map((e) => ({
        id: e.id || e.item,
        item: e.item,
        status: e.status,
      })),
    };
  }

  const hasConfirmed = active.some((e) => e.status === 'Confirmed');
  const hasNonConfirmed =
    active.some((e) => e.status !== 'Confirmed') || missing.length > 0;
  const hasConflict = active.some((e) => e.status === 'Contradictory');

  let status = 'Confirmed';
  if (hasConflict) {
    status = 'Contradictory';
  } else if (hasConfirmed && hasNonConfirmed) {
    status = 'Partial';
  } else if (active.every((e) => e.status === 'Not decided')) {
    status = 'Not decided';
  } else if (active.some((e) => e.status === 'Unclear' || e.status === 'Not decided')) {
    status = 'Unclear';
  }

  // Show per-line status tags whenever the section contains mixed statuses
  const mixed = status === 'Partial' || status === 'Contradictory';
  const lines = active.map((e) => formatEntryLine(e, mixed));
  if (missing.length > 0 && hasConfirmed) {
    lines.push(`Still to be confirmed: ${missing.map((e) => e.item).join(', ')}.`);
  }

  const quotes = [];
  for (const e of active) {
    if (e.quote) quotes.push(e.quote);
    if (e.conflictingQuote) quotes.push(e.conflictingQuote);
  }

  return {
    value: lines.join('\n'),
    verificationStatus: status,
    quotes,
    itemStatuses: entries.map((e) => ({
      id: e.id || e.item,
      item: e.item,
      status: e.status,
    })),
  };
}

/**
 * Extensible project-specific brief templates.
 * Each item is routed to its BEST single primary field (via consumed tracking)
 * to eliminate duplicates across sections while guaranteeing zero dropped facts.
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
    label: 'Timeline / Milestones',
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
        match: (e) => /design|style|attractive|easy|modern|clean|colou?r|preference/i.test(textOf(e)),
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
        label: 'Video Purpose & Brand',
        match: (e) => /purpose|objective|promo|promotional|project\s*type|business|brand\s*name/i.test(e.item),
      },
      {
        key: 'rawFootage',
        label: 'Raw Footage',
        match: (e) => isRawFootageEntry(e),
      },
      {
        key: 'desiredDuration',
        label: 'Desired Duration',
        // Explicitly exclude raw/source footage so 18-minute raw footage NEVER appears here!
        match: (e) =>
          !isRawFootageEntry(e) &&
          /duration|output\s*length|target\s*length|final\s*length|video\s*length|runtime/i.test(e.item),
      },
      {
        key: 'platforms',
        label: 'Platforms & Aspect Ratio',
        match: (e) => /platform|instagram|youtube|tiktok|reel|social\s*media|aspect\s*ratio|vertical|horizontal|16:9|9:16/i.test(textOf(e)),
      },
      {
        key: 'editingRequirements',
        label: 'Editing Requirements',
        match: (e) =>
          /edit|transition|motion|grading|pacing|cut|intro|outro|effect|teaser/i.test(e.item) &&
          !/subtitle|caption|music|voiceover|editable\s+project\s+file/i.test(e.item),
      },
      {
        key: 'brandAssets',
        label: 'Brand Assets',
        match: (e) => /brand\s*asset|logo|asset|graphic|overlay/i.test(e.item),
      },
      {
        key: 'musicRequirements',
        label: 'Music & Voiceover',
        match: (e) => /music|audio|sound|voiceover/i.test(textOf(e)),
      },
      {
        key: 'subtitles',
        label: 'Subtitles / Captions',
        match: (e) => /subtitle|caption/i.test(textOf(e)),
      },
      {
        key: 'outputFormats',
        label: 'Output Formats & Handover',
        match: (e) =>
          /format|mp4|mov|resolution|4k|1080p|export|editable\s+project\s+file|source\s+file/i.test(textOf(e)) ||
          e.kind === 'output_format',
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
        label: 'Project Purpose & Brand',
        match: (e) => /purpose|objective|project\s*type|business|brand\s*name/i.test(e.item),
      },
      {
        key: 'platforms',
        label: 'Platforms',
        match: (e) => /platform|android|ios|cross-platform|flutter|react\s*native/i.test(textOf(e)),
      },
      {
        key: 'userRoles',
        label: 'User Roles',
        match: (e) => /user\s*role|user\s*type|\broles\b|target\s*users/i.test(e.item),
      },
      {
        key: 'adminFeatures',
        label: 'Restaurant Owner / Admin Features',
        match: (e) => isDashboardEntry(e),
      },
      {
        key: 'deliveryFunctionality',
        label: 'Delivery Functionality',
        match: (e) => isDeliveryRoleEntry(e) && !isTimelineEntry(e),
      },
      {
        key: 'paymentMethods',
        label: 'Payment Methods & Provider',
        match: (e) => isPaymentMethodOrGateway(e),
      },
      {
        key: 'customerFeatures',
        label: 'Customer & Core Features',
        match: (e) =>
          (e.kind === 'feature' ||
            isAuthEntry(e) ||
            /feature|cart|browse|search|order|booking|notification|rating|review|map|tracking|push/i.test(e.item)) &&
          !isDashboardEntry(e) &&
          !isDeliveryRoleEntry(e) &&
          !isPaymentMethodOrGateway(e),
      },
      {
        key: 'assetsAndContent',
        label: 'Existing Assets & Content Creation',
        match: (e) =>
          e.kind === 'asset' ||
          /asset|photo|image|content|description|copy|logo|colou?r\s+palette|ui\/ux/i.test(e.item),
      },
      {
        key: 'capacityRequirements',
        label: 'Capacity Requirements',
        // Explicitly exclude authentication/login so auth never lands here!
        match: (e) =>
          !isAuthEntry(e) &&
          !isBudgetEntry(e) &&
          /capacity|concurrent|restaurant(?:s)?\s+count|number\s+of\s+restaurants|delivery\s+partners\s+count|products\s+count|students|scale|\b\d+\s+(?:restaurants|partners|users|products|students)/i.test(
            textOf(e),
          ),
      },
      {
        key: 'technicalAndHandover',
        label: 'Technical Requirements, Decisions & Handover',
        match: (e) =>
          /backend|api|database|store|distribution|play\s*store|app\s*store|source\s*code|handover|maintenance|maps|integration/i.test(
            e.item,
          ),
      },
      budgetField,
      timelineField,
    ];
  }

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

  // Website (clean separation: brand/purpose, pages/capacity, features, design, compatibility, assets/creation, hosting/domain, budget, timeline, tech decisions, revisions/done)
  return [
    {
      key: 'projectPurpose',
      label: 'Project Purpose & Brand',
      match: (e) => /purpose|objective|business|brand\s*name|project\s*type/i.test(e.item),
    },
    {
      key: 'pagesAndScope',
      label: 'Pages & Capacity',
      match: (e) =>
        !isAuthEntry(e) &&
        !isBudgetEntry(e) &&
        /page|sitemap|scope|capacity|concurrent|student|product\s+count|number\s+of\s+products/i.test(e.item) &&
        !/project\s*type/i.test(e.item),
    },
    {
      key: 'contentAndAssets',
      label: 'Content & Assets',
      match: (e) =>
        (e.kind === 'asset' ||
          /content|photo|photograph|image|copy|description|size\s*chart|categor|technical\s+spec|written\s+content|brand\s*asset/i.test(
            e.item,
          )) &&
        !/domain|hosting/i.test(e.item),
    },
    {
      key: 'features',
      label: 'Features',
      match: (e) =>
        (e.kind === 'feature' ||
          isAuthEntry(e) ||
          /\b(?:feature|contact\s+form|form|cart|payment|upi|cod|admin|booking|search|checkout|filter|wishlist|loyalty|gallery|review|rating)\b/i.test(
            e.item,
          )) &&
        !/gateway|provider|backend\s*tech/i.test(e.item),
    },
    {
      key: 'designPreferences',
      label: 'Design Preferences',
      match: (e) => /design|style|colou?r|palette|layout|reference|modern|clean|attractive|theme|dark|bright/i.test(e.item),
    },
    {
      key: 'platformCompatibility',
      label: 'Platform Compatibility',
      match: (e) => /platform|mobile|desktop|tablet|responsive|browser|compatib/i.test(e.item) && !/technology|cms|stack/i.test(e.item),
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
      label: 'Technical Requirements & Decisions',
      match: (e) => /technology|tech\s*stack|cms|wordpress|shopify|webflow|framework|gateway|provider|backend|database|api|integration/i.test(e.item),
    },
    {
      key: 'revisionsAndDone',
      label: 'Revisions & Definition of Done',
      match: (e) => /revision|definition\s*of\s*done|acceptance|sign-off|maintenance/i.test(e.item),
    },
  ];
}

/**
 * Generates a rich, project-specific Draft Project Brief strictly from verified data.
 * Routes each requirement to its best single primary field (avoiding duplicates)
 * while guaranteeing zero verified non-Missing items disappear.
 */
export function generateDraftBrief(projectType, items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const template = getTemplateFields(projectType);
  const consumed = new Set();
  const fields = [];

  for (const spec of template) {
    const matched = safeItems.filter((entry) => {
      const key = entry.id || `${entry.item}::${entry.quote || ''}`;
      if (consumed.has(key)) return false;
      if (spec.exclude && spec.exclude(entry)) return false;
      return spec.match(entry);
    });

    for (const entry of matched) {
      const key = entry.id || `${entry.item}::${entry.quote || ''}`;
      consumed.add(key);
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
      itemStatuses: summary.itemStatuses,
      userEdited: false,
    });
  }

  // Catch-all safety net: preserve ANY remaining non-Missing verified item so nothing is ever lost
  const leftover = safeItems.filter((entry) => {
    if (entry.status === 'Missing') return false;
    const key = entry.id || `${entry.item}::${entry.quote || ''}`;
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
      itemStatuses: summary.itemStatuses,
      userEdited: false,
    });
  }

  return fields;
}

const BARE_PROJECT_TYPES = new Set([
  'website',
  'logo design',
  'video editing',
  'mobile app',
  'branding',
  'content writing',
  'project type',
]);

function isProjectTypeOnly(entry) {
  const name = (entry.item || '').trim().toLowerCase();
  if (name === 'project type' || name.startsWith('project type')) return true;
  if (entry.kind === 'feature' || entry.kind === 'deliverable') return false;
  return BARE_PROJECT_TYPES.has(name);
}

function isSpecOrConstraint(entry) {
  if (entry.kind === 'specification' || entry.kind === 'constraint' || entry.kind === 'context') {
    // Allow explicit handover/setup/integration items through even if loosely tagged
    if (!/\b(?:hosting|domain|integration|handover|source\s*code|maps|notification)\b/i.test(entry.item || '')) {
      return true;
    }
  }
  const name = nameOf(entry);
  return (
    /revision|budget|deadline|timeline|milestone|duration|length|capacity|concurrent|student|brand\s*name|business\s*type|objective/.test(
      name,
    ) && !/video\s+version|promotional\s+video|teaser|file\s*format|output\s*format/.test(name)
  );
}

function isExistingOrUnavailableAsset(entry) {
  return entry.valueState === 'existing_asset' || entry.valueState === 'not_available';
}

function isContentCreationWork(entry) {
  if (isExistingOrUnavailableAsset(entry)) return false;
  return (
    entry.valueState === 'needs_creation' ||
    /\b(?:need(?:s)?\s+to\s+be\s+(?:written|created|designed)|ui\/ux\s+design|screen\s+creation|product\s+descriptions?|size\s+charts?|technical\s+specifications?|categories?\s+creation)\b/i.test(
      `${entry.item || ''} ${entry.quote || ''}`,
    )
  );
}

function isSetupOrIntegrationWork(entry) {
  if (entry.valueState === 'existing_asset') return false;
  // Don't turn bare "Domain not purchased" negative fact into confirmed deliverable unless registration/setup is requested
  if (entry.valueState === 'not_available' && !/register|registration|setup|purchase/i.test(entry.item || '')) {
    return false;
  }
  const name = nameOf(entry);
  if (/gateway|provider/.test(name) && entry.status === 'Missing') return false;
  return /\b(?:hosting\s*setup|hosting|domain\s*(?:registration|setup)|payment\s+integration|google\s+maps|maps?\s+integration|push\s+notification|source\s*code\s*handover|editable\s+project\s+file|maintenance|setup|integration)\b/.test(
    name,
  );
}

function isEnumeratedPagesEntry(entry) {
  if (entry.status !== 'Confirmed' || !entry.quote) return false;
  const name = nameOf(entry);
  if (!/\bpages\b|\bsections\b|\bsitemap\b/.test(name)) return false;
  // Exclude bare single-count entries like "5-page" — include explicitly enumerated page lists!
  const text = `${entry.details || ''} ${entry.quote || ''}`;
  return /,|and\s+[A-Z]/.test(text);
}

function isDeliverableOrWorkItem(entry) {
  if (isProjectTypeOnly(entry)) return false;
  if (isExistingOrUnavailableAsset(entry)) return false;
  if (isEnumeratedPagesEntry(entry)) return true;
  if (isContentCreationWork(entry)) return true;
  if (isSetupOrIntegrationWork(entry)) return true;
  if (entry.kind === 'deliverable' || entry.kind === 'output_format') return true;
  if (isSpecOrConstraint(entry)) return false;
  if (entry.kind === 'feature') return true;

  const name = nameOf(entry);
  return /concept|variation|file\s*format|output\s*format|png|svg|pdf|mp4|video\s*version|9:16|16:9|promotional\s*video|edited\s*video|teaser|brand\s*guideline|source\s*file|dashboard|contact\s*form|shopping\s*cart|ui\/ux|screen|application|android\s+app|catalog|product\s*page|order\s*(?:tracking|history)|customer\s*account|transition|subtitle|logo\s*placement|notification|gallery\s*browsing/.test(
    name,
  );
}

/**
 * Generates a comprehensive, non-repetitive Deliverables Checklist separating:
 * - group: 'confirmed'   -> Confirmed products, work to produce, setup/integrations, output formats, handover
 *                           (explicitly notes when production is still required — confirmed != completed!)
 * - group: 'conditional' -> Optional, conditional, or explicitly undecided deliverables
 * - group: 'discuss'     -> Unresolved decisions / missing details / conflicts (NOT deliverables)
 *
 * Rules:
 * - Never emits bare project types ("Website", "Logo Design", "Video Editing") on ultra-vague requests
 *   or when explicit concept/video deliverables are already listed.
 * - Never marks specs ("60–90 seconds", "500 concurrent users", "2,000 products"),
 *   constraints ("3 revision rounds", budgets, deadlines), or existing client assets as deliverables.
 * - Never invents confirmed deliverables for exploratory ("unknown") projects.
 */
export function generateDeliverables(projectType, items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const type = (projectType || 'unknown').toLowerCase();
  const isExploratory = type === 'unknown';
  const deliverables = [];
  const seen = new Set();

  const pushUnique = (obj) => {
    const key = obj.name.trim().toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    deliverables.push(obj);
  };

  // Detect brand name if explicitly confirmed so main product deliverable is concrete & useful
  const brandItem = safeItems.find(
    (e) => e.status === 'Confirmed' && /brand\s*name|company\s*name/i.test(e.item || ''),
  );
  const brandPrefix = brandItem?.quote ? `${brandItem.quote} — ` : '';

  // For concrete website / mobile app projects (NOT ultra-vague requests with zero scope),
  // include the main requested product deliverable ONCE clearly!
  if (!isExploratory && (type === 'website' || type === 'mobile app')) {
    const concreteConfirmedCount = safeItems.filter(
      (e) =>
        e.status === 'Confirmed' &&
        !isProjectTypeOnly(e) &&
        !isExistingOrUnavailableAsset(e) &&
        (e.kind === 'feature' ||
          e.kind === 'deliverable' ||
          isContentCreationWork(e) ||
          isSetupOrIntegrationWork(e) ||
          /page|android|ios|dashboard|form|cart/i.test(e.item || '')),
    ).length;

    if (concreteConfirmedCount >= 1) {
      const hasAndroid = safeItems.some(
        (e) => e.status === 'Confirmed' && /\bandroid\b/i.test(`${e.item} ${e.quote || ''}`),
      );
      const productLabel =
        type === 'mobile app'
          ? hasAndroid
            ? `${brandPrefix}Android mobile application (to be built)`
            : `${brandPrefix}Mobile application (to be built)`
          : safeItems.some((e) => /e-?commerce/i.test(`${e.item} ${e.quote || ''}`))
            ? `${brandPrefix}E-commerce website (to be built)`
            : safeItems.some((e) => /portfolio/i.test(`${e.item} ${e.quote || ''}`))
              ? `${brandPrefix}Portfolio website (to be built)`
              : `${brandPrefix}Website (to be built)`;

      pushUnique({
        id: `del-verified-${deliverables.length + 1}`,
        name: productLabel,
        checked: true,
        status: 'Confirmed',
        group: 'confirmed',
        kind: 'deliverable',
        workState: 'to_build',
        quote: brandItem?.quote || null,
        source: 'verified',
        userEdited: false,
      });
    }
  }

  // 1. Confirmed deliverables, content creation work, setup/integrations, formats, and handover
  if (!isExploratory) {
    for (const entry of safeItems) {
      if (entry.status !== 'Confirmed' || !entry.quote) continue;
      if (!isDeliverableOrWorkItem(entry)) continue;

      let workTag = '';
      if (isContentCreationWork(entry)) workTag = ' (production required)';
      else if (/\bsource\s*code\s*handover\b/i.test(entry.item || '')) workTag = ' (final handover)';
      else if (isSetupOrIntegrationWork(entry)) workTag = ' (setup / integration)';

      const base = entry.details ? `${entry.item}: ${entry.details}` : entry.item;
      pushUnique({
        id: `del-verified-${deliverables.length + 1}`,
        name: `${base}${workTag}`,
        checked: true,
        status: 'Confirmed',
        group: 'confirmed',
        kind: entry.kind || 'deliverable',
        workState: isContentCreationWork(entry)
          ? 'to_produce'
          : isSetupOrIntegrationWork(entry)
            ? 'to_setup'
            : 'to_deliver',
        quote: entry.quote,
        source: 'verified',
        userEdited: false,
      });
    }
  }

  // 2. Conditional, optional, unclear, or undecided deliverables / work items
  for (const entry of safeItems) {
    if (entry.status === 'Confirmed' || entry.status === 'Missing') continue;
    if (isExistingOrUnavailableAsset(entry)) continue;
    if (!isDeliverableOrWorkItem(entry)) continue;
    if (entry.valueState === 'unclear' && entry.kind === 'preference') continue;

    const note = entry.details || (entry.quote ? `"${entry.quote}"` : TBC);
    const labelStatus =
      entry.valueState === 'conditional'
        ? 'Optional / conditional'
        : entry.status === 'Not decided' || entry.valueState === 'undecided'
          ? 'Unresolved — owner/scope undecided'
          : entry.status;
    pushUnique({
      id: `del-verified-${deliverables.length + 1}`,
      name: `${entry.item} — ${note} (${labelStatus})`,
      checked: false,
      status: entry.status,
      group: 'conditional',
      kind: entry.kind || 'deliverable',
      workState: 'optional',
      quote: entry.quote || null,
      source: 'verified',
      userEdited: false,
    });
  }

  // 3. Items to be discussed (unresolved project decisions, NOT deliverables)
  for (const entry of safeItems) {
    if (entry.status === 'Confirmed') continue;
    if (isDeliverableOrWorkItem(entry)) continue;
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
      workState: 'decision',
      quote: entry.quote || null,
      source: 'verified',
      userEdited: false,
    });
  }

  return deliverables;
}
