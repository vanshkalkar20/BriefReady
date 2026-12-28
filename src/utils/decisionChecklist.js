/**
 * Project-type decision checklist module.
 * Works completely independently of Gemini to guarantee important missing
 * decisions are never silently skipped — while respecting Confirmed features,
 * Not decided items, Contradictory items, and existing vs. to-create assets.
 */

export const COMMON_DECISIONS = [
  {
    key: 'scope',
    item: 'Scope',
    category: 'Scope',
    keywords: ['scope', 'project type', 'deliverable'],
    reason: 'The request does not clearly define the full project scope and boundaries.',
    priority: 1,
  },
  {
    key: 'deadline',
    item: 'Deadline',
    category: 'Timeline',
    keywords: [
      'deadline',
      'timeline',
      'delivery date',
      'due date',
      'launch date',
      'turnaround',
      'milestone',
      'first draft',
      'final delivery',
      'working version',
      'public launch',
      'testing milestone',
    ],
    reason: 'No specific delivery date or deadline was provided.',
    priority: 3,
  },
  {
    key: 'who_provides_content',
    item: 'Who provides content',
    category: 'Content',
    keywords: ['who provides content', 'content provider', 'content', 'copywriting', 'source assets', 'raw footage'],
    reason: 'The request does not state who will provide the required text, images, or assets.',
    priority: 4,
  },
  {
    key: 'definition_of_done',
    item: 'Definition of done',
    category: 'Process',
    keywords: ['definition of done', 'acceptance criteria', 'success criteria', 'completion criteria', 'sign-off'],
    reason: 'The request does not define what counts as finished and approved.',
    priority: 6,
  },
  {
    key: 'number_of_revisions',
    item: 'Number of revisions',
    category: 'Process',
    keywords: ['revision', 'revisions', 'rounds of feedback', 'changes included'],
    reason: 'The request does not specify how many revision rounds are included.',
    priority: 7,
  },
];

export const PROJECT_TYPE_CHECKLISTS = {
  website: [
    {
      key: 'number_of_pages',
      item: 'Number of pages',
      category: 'Scope',
      keywords: ['number of pages', 'page count', 'pages', 'sitemap'],
      reason: 'The request does not specify how many pages or sections the website needs.',
      priority: 1,
    },
    {
      key: 'platform_or_technology',
      item: 'Platform or technology',
      category: 'Technical',
      keywords: ['platform', 'technology', 'tech stack', 'framework', 'cms', 'wordpress', 'shopify', 'webflow'],
      reason: 'The request does not specify a preferred platform, CMS, or technology stack.',
      priority: 5,
    },
    {
      key: 'required_features',
      item: 'Required features',
      category: 'Features',
      keywords: ['required features', 'features', 'functionality', 'capabilities', 'payment', 'booking', 'login', 'contact form', 'shopping cart', 'cart', 'admin panel'],
      reason: 'The request does not list the specific features or functionality the website must support.',
      priority: 2,
    },
    {
      key: 'content',
      item: 'Content',
      category: 'Content',
      keywords: ['content', 'copy', 'text', 'images', 'photos', 'photographs', 'product descriptions'],
      reason: 'The request does not clarify what content (text, images, media) is needed or ready.',
      priority: 4,
    },
    {
      key: 'hosting_domain',
      item: 'Hosting/domain responsibilities',
      category: 'Technical',
      keywords: ['hosting', 'domain', 'deployment', 'server', 'dns'],
      reason: 'The request does not specify who is responsible for domain registration and hosting.',
      priority: 5,
    },
  ],

  'logo design': [
    {
      key: 'number_of_variations',
      item: 'Number of variations',
      category: 'Deliverables',
      keywords: ['variation', 'variations', 'concepts', 'options', 'directions'],
      reason: 'The request does not specify how many logo concepts or variations are expected.',
      priority: 1,
    },
    {
      key: 'required_file_formats',
      item: 'Required file formats',
      category: 'Deliverables',
      keywords: ['file format', 'file formats', 'svg', 'png', 'pdf', 'eps', 'vector', 'source file'],
      reason: 'The request does not state which file formats (e.g., SVG, PNG, PDF) must be delivered.',
      priority: 5,
    },
    {
      key: 'intended_usage',
      item: 'Intended usage',
      category: 'Scope',
      keywords: ['intended usage', 'usage', 'where it will be used', 'print', 'web', 'merch', 'social'],
      reason: 'The request does not specify where the logo will be used (print, web, app icon, social media).',
      priority: 2,
    },
    {
      key: 'colour_preferences',
      item: 'Colour preferences',
      category: 'Design',
      keywords: ['colour', 'color', 'palette'],
      reason: 'The request does not specify preferred or avoided colours.',
      priority: 7,
    },
    {
      key: 'design_references',
      item: 'Design references',
      category: 'Design',
      keywords: ['reference', 'references', 'inspiration', 'examples', 'moodboard'],
      reason: 'No visual references or examples were provided to align on style.',
      priority: 7,
    },
  ],

  'video editing': [
    {
      key: 'final_video_duration',
      item: 'Final video duration',
      category: 'Deliverables',
      keywords: ['duration', 'length', 'runtime', 'minutes', 'seconds'],
      reason: 'The request does not specify the target length of the edited video(s).',
      priority: 1,
    },
    {
      key: 'output_format',
      item: 'Output format',
      category: 'Deliverables',
      keywords: ['output format', 'format', 'aspect ratio', 'resolution', 'mp4', 'vertical', '16:9', '9:16'],
      reason: 'The request does not state the required resolution, file format, or aspect ratio.',
      priority: 5,
    },
    {
      key: 'source_footage',
      item: 'Source footage',
      category: 'Content',
      keywords: ['source footage', 'raw footage', 'clips', 'footage'],
      reason: 'The request does not clarify who supplies the raw footage or how much footage exists.',
      priority: 4,
    },
    {
      key: 'editing_requirements',
      item: 'Editing requirements',
      category: 'Features',
      keywords: ['editing requirements', 'captions', 'subtitles', 'music', 'colour grading', 'color grading', 'transitions', 'motion graphics'],
      reason: 'The request does not specify required editing elements such as captions, music, transitions, or grading.',
      priority: 2,
    },
    {
      key: 'number_of_revisions',
      item: 'Number of revisions',
      category: 'Process',
      keywords: ['revision', 'revisions', 'rounds of feedback', 'changes included'],
      reason: 'The request does not specify how many revision rounds are included.',
      priority: 7,
    },
  ],

  'mobile app': [
    {
      key: 'target_platform',
      item: 'Target platform',
      category: 'Platform',
      keywords: ['target platform', 'platform', 'ios', 'android', 'cross-platform', 'react native', 'flutter'],
      reason: 'The request does not specify whether the app is for iOS, Android, or both.',
      priority: 1,
    },
    {
      key: 'core_features',
      item: 'Core features',
      category: 'Features',
      keywords: ['core features', 'features', 'functionality', 'screens', 'customer features', 'admin features', 'login', 'cart', 'payment', 'delivery'],
      reason: 'The request does not list the core features or screens the app must include.',
      priority: 2,
    },
    {
      key: 'user_types',
      item: 'User types',
      category: 'Scope',
      keywords: [
        'user types',
        'user roles',
        'roles',
        'customers',
        'customer ordering',
        'customer browsing',
        'customer app',
        'admin',
        'target users',
        'restaurant-owner',
        'restaurant owner',
        'owner dashboard',
        'delivery partner',
        'delivery-partner',
      ],
      reason: 'The request does not define the types of users or roles the app will serve.',
      priority: 2,
    },
    {
      key: 'backend_requirements',
      item: 'Backend requirements',
      category: 'Technical',
      keywords: ['backend', 'api', 'database', 'server', 'authentication', 'cloud'],
      reason: 'The request does not specify whether a backend server, database, or API is required.',
      priority: 5,
    },
    {
      key: 'app_distribution',
      item: 'App distribution expectations',
      category: 'Deliverables',
      keywords: ['distribution', 'app store', 'play store', 'google play', 'publishing', 'release'],
      reason: 'The request does not clarify how the app will be published or distributed.',
      priority: 6,
    },
  ],

  branding: [
    {
      key: 'brand_identity_requirements',
      item: 'Brand identity requirements',
      category: 'Scope',
      keywords: ['brand identity', 'identity', 'positioning', 'brand elements', 'stationery'],
      reason: 'The request does not specify which brand identity elements are included.',
      priority: 1,
    },
    {
      key: 'logo_requirements',
      item: 'Logo requirements',
      category: 'Deliverables',
      keywords: ['logo', 'wordmark', 'logomark'],
      reason: 'The request does not clarify whether a new logo or refresh is part of this project.',
      priority: 2,
    },
    {
      key: 'colour_palette',
      item: 'Colour palette',
      category: 'Design',
      keywords: ['colour', 'color', 'palette'],
      reason: 'The request does not specify colour preferences or existing brand colours.',
      priority: 7,
    },
    {
      key: 'typography',
      item: 'Typography',
      category: 'Design',
      keywords: ['typography', 'font', 'fonts', 'typeface'],
      reason: 'The request does not specify font or typography preferences.',
      priority: 7,
    },
    {
      key: 'brand_guidelines',
      item: 'Brand guidelines',
      category: 'Deliverables',
      keywords: ['brand guidelines', 'style guide', 'brand book', 'guidelines'],
      reason: 'The request does not state whether a brand guidelines document is expected.',
      priority: 5,
    },
  ],

  'content writing': [
    {
      key: 'content_type',
      item: 'Content type',
      category: 'Scope',
      keywords: ['content type', 'blog', 'article', 'website copy', 'social media copy', 'email copy', 'script', 'description'],
      reason: 'The request does not specify what type of content needs to be written.',
      priority: 1,
    },
    {
      key: 'word_count',
      item: 'Word count',
      category: 'Deliverables',
      keywords: ['word count', 'words', 'length', 'pages'],
      reason: 'The request does not specify the target word count or number of pieces.',
      priority: 1,
    },
    {
      key: 'target_audience',
      item: 'Target audience',
      category: 'Scope',
      keywords: ['target audience', 'audience', 'readers', 'customers'],
      reason: 'The request does not describe who the content is written for.',
      priority: 2,
    },
    {
      key: 'tone_of_voice',
      item: 'Tone of voice',
      category: 'Design',
      keywords: ['tone of voice', 'tone', 'voice', 'style', 'formal', 'casual'],
      reason: 'The request does not specify the desired tone of voice.',
      priority: 7,
    },
    {
      key: 'language',
      item: 'Language',
      category: 'Content',
      keywords: ['language', 'english', 'hindi', 'gujarati', 'spanish', 'french'],
      reason: 'The request does not confirm which language (or regional variant) to write in.',
      priority: 4,
    },
  ],

  unknown: [],
};

/**
 * Returns the deduplicated checklist of decisions for a given project type.
 * For unknown/unsupported project types, returns ONLY common decisions.
 */
export function getChecklistForProjectType(projectType) {
  const normalizedType =
    typeof projectType === 'string' ? projectType.trim().toLowerCase() : 'unknown';

  const typeSpecific = Object.prototype.hasOwnProperty.call(
    PROJECT_TYPE_CHECKLISTS,
    normalizedType,
  )
    ? PROJECT_TYPE_CHECKLISTS[normalizedType]
    : [];

  const combined = [];
  const seenKeys = new Set();

  for (const decision of [...COMMON_DECISIONS, ...typeSpecific]) {
    if (seenKeys.has(decision.key)) continue;
    seenKeys.add(decision.key);
    combined.push(decision);
  }

  return combined;
}

/**
 * Checks whether an existing requirement item explicitly addresses a checklist decision.
 *
 * IMPORTANT: Matching is strictly against the item's NAME (never guessing from project type).
 * For example, "Project type: website" does NOT satisfy "Number of pages", "Required features",
 * or "Platform or technology".
 */
function itemCoversDecision(entry, decision) {
  if (!entry || typeof entry.item !== 'string') return false;
  const itemName = entry.item.toLowerCase().trim();

  if (itemName === decision.item.toLowerCase()) {
    return true;
  }

  // Do NOT let "project type" satisfy broad "scope"
  if (decision.key === 'scope' && itemName === 'project type') {
    return false;
  }

  return decision.keywords.some((kw) => {
    if (kw === 'content' && itemName === 'project type') return false;
    return itemName.includes(kw);
  });
}

/**
 * Ensures every relevant decision for the project type is present in the output.
 *
 * Smart improvements:
 * - Never duplicates decisions already marked Confirmed, Unclear, Not decided, or Contradictory.
 * - If concrete features are ALREADY Confirmed, adds "Additional features beyond those listed"
 *   instead of falsely claiming all core/required features are Missing!
 * - If client already supplied assets (existing_asset) AND/OR requested content creation
 *   (needs_creation), avoids emitting misleading generic "Content: Missing" duplicates.
 */
export function applyDecisionChecklist(items, projectType) {
  const result = Array.isArray(items) ? items.map((entry) => ({ ...entry })) : [];
  const checklist = getChecklistForProjectType(projectType);

  const hasConfirmedFeatures = result.some(
    (entry) =>
      entry.status === 'Confirmed' &&
      (entry.kind === 'feature' ||
        /contact form|shopping cart|cart|login|payment|admin|feature|booking/i.test(entry.item)),
  );

  const hasExistingAsset = result.some((entry) => entry.valueState === 'existing_asset');
  const hasNeedsCreation = result.some((entry) => entry.valueState === 'needs_creation');

  const hasConfirmedUserRoles =
    result.some((e) => e.status === 'Confirmed' && /customer/i.test(e.item || '')) &&
    result.some(
      (e) =>
        e.status === 'Confirmed' &&
        /restaurant[- ]owner|admin|delivery[- ]partner/i.test(e.item || ''),
    );

  for (const decision of checklist) {
    // Skip generic "Deadline: Missing" when any confirmed/undecided/contradictory timeline milestone exists
    if (
      decision.key === 'deadline' &&
      result.some(
        (e) =>
          e.status !== 'Missing' &&
          e.status !== 'Unclear' &&
          ((e.category || '').toLowerCase() === 'timeline' ||
            /first\s+version|first[- ]working[- ]version|milestone|first\s+draft|final\s+delivery|public\s+launch/i.test(
              e.item || '',
            )),
      )
    ) {
      continue;
    }

    // Skip generic "User types: Missing" when distinct user roles are already confirmed
    if (decision.key === 'user_types' && hasConfirmedUserRoles) {
      continue;
    }

    // Handle Confirmed features vs. additional unknown features cleanly
    if (
      (decision.key === 'required_features' || decision.key === 'core_features') &&
      hasConfirmedFeatures
    ) {
      const alreadyHasAdditional = result.some((entry) =>
        entry.item.toLowerCase().includes('additional features'),
      );
      if (!alreadyHasAdditional) {
        result.push({
          item: 'Additional features beyond those listed',
          category: 'Features',
          status: 'Missing',
          quote: null,
          conflictingQuote: null,
          kind: 'decision',
          valueState: 'absent',
          details: null,
          relationship: 'none',
          reason:
            'Some features are already confirmed in the request. Confirm whether any additional features are needed beyond those listed.',
          origin: 'checklist',
          checklistKey: `${decision.key}_additional`,
          priority: decision.priority,
          quoteVerified: false,
        });
      }
      continue;
    }

    // Avoid generic "Content" Missing flag when assets/creation have already been separated
    if (
      (decision.key === 'content' || decision.key === 'who_provides_content') &&
      (hasExistingAsset || hasNeedsCreation)
    ) {
      continue;
    }

    const alreadyCovered = result.some((entry) => itemCoversDecision(entry, decision));
    if (alreadyCovered) continue;

    result.push({
      item: decision.item,
      category: decision.category,
      status: 'Missing',
      quote: null,
      conflictingQuote: null,
      kind: 'decision',
      valueState: 'absent',
      details: null,
      relationship: 'none',
      reason: decision.reason,
      origin: 'checklist',
      checklistKey: decision.key,
      priority: decision.priority,
      quoteVerified: false,
    });
  }

  return result;
}
