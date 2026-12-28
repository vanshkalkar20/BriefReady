const TBC = 'To be confirmed.';

function formatVerifiedEntry(entry) {
  if (entry.status === 'Confirmed') {
    return `${entry.item}: "${entry.quote}"`;
  }
  if (entry.status === 'Unclear') {
    return `${entry.item}: "${entry.quote}" (needs clarification — ${entry.reason})`;
  }
  return TBC;
}

function summarizeField(entries) {
  const confirmed = entries.filter((e) => e.status === 'Confirmed' && e.quote);
  const unclear = entries.filter((e) => e.status === 'Unclear' && e.quote);

  if (confirmed.length === 0 && unclear.length === 0) {
    return {
      value: TBC,
      verificationStatus: 'Missing',
      quotes: [],
    };
  }

  const lines = [];
  for (const e of confirmed) {
    lines.push(formatVerifiedEntry(e));
  }
  for (const e of unclear) {
    lines.push(formatVerifiedEntry(e));
  }

  return {
    value: lines.join('\n'),
    verificationStatus: confirmed.length > 0 && unclear.length === 0 ? 'Confirmed' : 'Unclear',
    quotes: [...confirmed, ...unclear].map((e) => e.quote),
  };
}

function matchesAny(entry, keywords) {
  const haystack = `${entry.item} ${entry.category}`.toLowerCase();
  return keywords.some((kw) => haystack.includes(kw));
}

function capitalizeWords(text) {
  if (!text) return 'Unknown';
  return text
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

/**
 * Generates the 6-field Draft Project Brief purely with JavaScript
 * from verified items only. Unresolved fields always read "To be confirmed."
 */
export function generateDraftBrief(projectType, items = []) {
  const safeItems = Array.isArray(items) ? items : [];

  const projectTypeEntries = safeItems.filter(
    (e) =>
      e.item.toLowerCase().includes('project type') ||
      (e.status === 'Confirmed' && e.category.toLowerCase() === 'scope' && safeItems.length > 0 && e.quote?.toLowerCase().includes(projectType.toLowerCase())),
  );

  const scopeEntries = safeItems.filter(
    (e) =>
      matchesAny(e, ['scope', 'page', 'variation', 'duration', 'word count', 'target audience', 'intended usage', 'user type']) &&
      !e.item.toLowerCase().includes('project type'),
  );

  const featureEntries = safeItems.filter((e) =>
    matchesAny(e, ['feature', 'functionality', 'editing requirement', 'platform', 'backend', 'technology', 'hosting', 'domain', 'login', 'payment']),
  );

  const contentEntries = safeItems.filter((e) =>
    matchesAny(e, ['content', 'footage', 'copy', 'language', 'asset', 'text', 'image']),
  );

  const deadlineEntries = safeItems.filter((e) =>
    matchesAny(e, ['deadline', 'timeline', 'delivery', 'due date', 'launch', 'turnaround', 'asap', 'quickly', 'soon', 'fast']),
  );

  const doneEntries = safeItems.filter((e) =>
    matchesAny(e, ['definition of done', 'acceptance', 'completion', 'sign-off', 'revision', 'distribution', 'approval']),
  );

  const projectTypeText =
    projectType && projectType !== 'unknown'
      ? projectTypeEntries.some((e) => e.status === 'Confirmed' && e.quote)
        ? `${capitalizeWords(projectType)} (Quote: "${projectTypeEntries.find((e) => e.status === 'Confirmed' && e.quote).quote}")`
        : `${capitalizeWords(projectType)} — ${TBC}`
      : TBC;

  const projectTypeStatus =
    projectType && projectType !== 'unknown' && projectTypeEntries.some((e) => e.status === 'Confirmed')
      ? 'Confirmed'
      : 'Missing';

  const scopeSummary = summarizeField(scopeEntries);
  const featuresSummary = summarizeField(featureEntries);
  const contentSummary = summarizeField(contentEntries);
  const deadlineSummary = summarizeField(deadlineEntries);
  const doneSummary = summarizeField(doneEntries);

  return [
    {
      key: 'projectType',
      label: 'Project Type',
      value: projectTypeText,
      verificationStatus: projectTypeStatus,
      quotes: projectTypeEntries.filter((e) => e.quote).map((e) => e.quote),
      userEdited: false,
    },
    {
      key: 'projectScope',
      label: 'Project Scope',
      value: scopeSummary.value,
      verificationStatus: scopeSummary.verificationStatus,
      quotes: scopeSummary.quotes,
      userEdited: false,
    },
    {
      key: 'confirmedFeatures',
      label: 'Confirmed Features',
      value:
        featureEntries.some((e) => e.status === 'Confirmed' && e.quote) ||
        featureEntries.some((e) => e.status === 'Unclear' && e.quote)
          ? featuresSummary.value
          : TBC,
      verificationStatus: featuresSummary.verificationStatus,
      quotes: featuresSummary.quotes,
      userEdited: false,
    },
    {
      key: 'contentRequirements',
      label: 'Content Requirements',
      value: contentSummary.value,
      verificationStatus: contentSummary.verificationStatus,
      quotes: contentSummary.quotes,
      userEdited: false,
    },
    {
      key: 'deadline',
      label: 'Deadline',
      value: deadlineSummary.value,
      verificationStatus: deadlineSummary.verificationStatus,
      quotes: deadlineSummary.quotes,
      userEdited: false,
    },
    {
      key: 'definitionOfDone',
      label: 'Definition of Done',
      value: doneSummary.value,
      verificationStatus: doneSummary.verificationStatus,
      quotes: doneSummary.quotes,
      userEdited: false,
    },
  ];
}

/**
 * Generates the Deliverables Checklist purely with JavaScript from verified items.
 * Never invents additional deliverables.
 * Unconfirmed items display "To be confirmed."
 */
export function generateDeliverables(projectType, items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const deliverables = [];
  const seen = new Set();

  // 1. Confirmed primary deliverable ONLY if supported by an explicit quote
  const primaryMatch = safeItems.find(
    (e) =>
      e.status === 'Confirmed' &&
      e.quote &&
      (e.item.toLowerCase().includes('project type') || e.category.toLowerCase() === 'deliverables'),
  );

  if (primaryMatch) {
    const label =
      primaryMatch.item.toLowerCase().includes('project type') && projectType && projectType !== 'unknown'
        ? `${capitalizeWords(projectType)} (quoted: "${primaryMatch.quote}")`
        : `${primaryMatch.item} (quoted: "${primaryMatch.quote}")`;
    seen.add(primaryMatch.item.toLowerCase());
    deliverables.push({
      id: `del-verified-${deliverables.length + 1}`,
      name: label,
      checked: true,
      status: 'Confirmed',
      quote: primaryMatch.quote,
      source: 'verified',
      userEdited: false,
    });
  }

  // 2. Other explicitly Confirmed deliverable/feature items
  for (const entry of safeItems) {
    if (entry.status !== 'Confirmed' || !entry.quote) continue;
    const key = entry.item.toLowerCase();
    if (seen.has(key)) continue;
    if (matchesAny(entry, ['deliverable', 'file format', 'variation', 'duration', 'output format', 'brand guideline', 'logo requirement', 'word count', 'feature', 'page'])) {
      seen.add(key);
      deliverables.push({
        id: `del-verified-${deliverables.length + 1}`,
        name: `${entry.item} (quoted: "${entry.quote}")`,
        checked: true,
        status: 'Confirmed',
        quote: entry.quote,
        source: 'verified',
        userEdited: false,
      });
    }
  }

  // 3. Unconfirmed deliverables / deliverable decisions (Missing or Unclear)
  for (const entry of safeItems) {
    if (entry.status === 'Confirmed') continue;
    const key = entry.item.toLowerCase();
    if (seen.has(key)) continue;
    if (
      matchesAny(entry, [
        'deliverable',
        'file format',
        'variation',
        'duration',
        'output format',
        'page',
        'feature',
        'brand guideline',
        'brand identity',
        'logo requirement',
        'word count',
        'app distribution',
        'number of revisions',
        'hosting',
      ])
    ) {
      seen.add(key);
      const suffix =
        entry.status === 'Unclear' && entry.quote
          ? ` — "${entry.quote}" (To be confirmed.)`
          : ` — ${TBC}`;
      deliverables.push({
        id: `del-verified-${deliverables.length + 1}`,
        name: `${entry.item}${suffix}`,
        checked: false,
        status: entry.status,
        quote: entry.quote || null,
        source: 'verified',
        userEdited: false,
      });
    }
  }

  // Always guarantee at least one unconfirmed placeholder if nothing matched
  if (deliverables.length === 0) {
    deliverables.push({
      id: 'del-verified-1',
      name: `Core project deliverable — ${TBC}`,
      checked: false,
      status: 'Missing',
      quote: null,
      source: 'verified',
      userEdited: false,
    });
  }

  return deliverables;
}
