/**
 * Deterministic client question generator.
 * Produces 5–7 prioritised, plain-English clarification questions derived strictly
 * from Missing and Unclear decisions — never from unrestricted AI output.
 *
 * Priority order:
 * 1. Project scope
 * 2. Required features
 * 3. Deadline
 * 4. Content and resources
 * 5. Platform or technical requirements
 * 6. Definition of done
 * 7. Design preferences and style
 */

const QUESTION_TEMPLATES = [
  {
    key: 'scope_pages',
    priority: 1,
    topic: 'Scope',
    keywords: ['number of pages', 'page count', 'pages', 'sitemap'],
    missingQuestion: 'How many pages or sections should the website include, and what are they?',
    unclearQuestion: (q) => `You mentioned "${q}" — exactly how many pages or sections should be included?`,
  },
  {
    key: 'scope_variations',
    priority: 1,
    topic: 'Scope',
    keywords: ['number of variations', 'variation', 'variations', 'concepts'],
    missingQuestion: 'How many initial logo concepts or variations would you like to review?',
    unclearQuestion: (q) => `You mentioned "${q}" — how many logo concepts or variations do you expect?`,
  },
  {
    key: 'scope_duration',
    priority: 1,
    topic: 'Scope',
    keywords: ['final video duration', 'duration', 'runtime', 'length'],
    missingQuestion: 'How many videos do you need, and what is the target duration for each final video?',
    unclearQuestion: (q) => `You mentioned "${q}" — how many videos and what exact final length do you need?`,
  },
  {
    key: 'scope_word_count',
    priority: 1,
    topic: 'Scope',
    keywords: ['word count', 'words'],
    missingQuestion: 'How many pieces of content do you need, and what is the target word count for each?',
    unclearQuestion: (q) => `You mentioned "${q}" — what exact word count or number of pieces are you expecting?`,
  },
  {
    key: 'scope_content_type',
    priority: 1,
    topic: 'Scope',
    keywords: ['content type'],
    missingQuestion: 'What exact type of content do you need written (for example, website copy, blog posts, or social captions)?',
    unclearQuestion: (q) => `Could you clarify what exact content type "${q}" covers?`,
  },
  {
    key: 'scope_brand_identity',
    priority: 1,
    topic: 'Scope',
    keywords: ['brand identity'],
    missingQuestion: 'Which brand identity items should be included (for example, logo, business cards, social templates, or brand guide)?',
    unclearQuestion: (q) => `You mentioned "${q}" — which exact brand identity items should be included?`,
  },
  {
    key: 'scope_general',
    priority: 1,
    topic: 'Scope',
    keywords: ['scope', 'open-ended', 'etc', 'complexity', 'simple'],
    missingQuestion: 'Could you list the exact deliverables and boundaries you want included in this project?',
    unclearQuestion: (q) => `You mentioned "${q}" — could you list the exact items included so nothing is left open-ended?`,
  },
  {
    key: 'features_core',
    priority: 2,
    topic: 'Features',
    keywords: ['required features', 'core features', 'editing requirements', 'features', 'functionality'],
    missingQuestion: 'Which specific features or functions are must-haves for this project?',
    unclearQuestion: (q) => `You mentioned "${q}" — which exact features or editing elements must be included?`,
  },
  {
    key: 'features_usage',
    priority: 2,
    topic: 'Scope',
    keywords: ['intended usage', 'usage'],
    missingQuestion: 'Where will the final work be used (for example, website, print, social media, or app icon)?',
    unclearQuestion: (q) => `Could you confirm all places where "${q}" will be used?`,
  },
  {
    key: 'features_users',
    priority: 2,
    topic: 'Features',
    keywords: ['user types', 'target audience', 'audience', 'roles'],
    missingQuestion: 'Who are the main users or target audience for this project?',
    unclearQuestion: (q) => `You mentioned "${q}" — could you describe the specific user types or target audience?`,
  },
  {
    key: 'features_logo_req',
    priority: 2,
    topic: 'Scope',
    keywords: ['logo requirements'],
    missingQuestion: 'Do you already have a logo to work from, or should a new logo or refresh be included?',
    unclearQuestion: (q) => `Regarding "${q}" — do you need a brand-new logo or updates to an existing one?`,
  },
  {
    key: 'deadline',
    priority: 3,
    topic: 'Deadline',
    keywords: ['deadline', 'timeline', 'delivery date', 'due date', 'quickly', 'asap', 'soon', 'fast'],
    missingQuestion: 'What is your target deadline or preferred delivery date?',
    unclearQuestion: (q) => `You mentioned "${q}" — what exact delivery date or timeframe are you aiming for?`,
  },
  {
    key: 'content_footage',
    priority: 4,
    topic: 'Content',
    keywords: ['source footage', 'raw footage', 'footage'],
    missingQuestion: 'Will you provide the raw footage, and roughly how much footage will need to be reviewed?',
    unclearQuestion: (q) => `You mentioned "${q}" — who is providing the raw footage and what format/length is it?`,
  },
  {
    key: 'content_language',
    priority: 4,
    topic: 'Content',
    keywords: ['language'],
    missingQuestion: 'Which language (and regional spelling, if relevant) should the content be written in?',
    unclearQuestion: (q) => `Could you confirm the exact language expected for "${q}"?`,
  },
  {
    key: 'content_general',
    priority: 4,
    topic: 'Content',
    keywords: ['who provides content', 'content'],
    missingQuestion: 'Who will provide the text, images, and other content/assets needed for this project?',
    unclearQuestion: (q) => `You mentioned "${q}" — will you supply all final content and assets, or should we create any of them?`,
  },
  {
    key: 'tech_platform_app',
    priority: 5,
    topic: 'Platform / Technical',
    keywords: ['target platform'],
    missingQuestion: 'Should this app be built for iOS, Android, or both?',
    unclearQuestion: (q) => `You mentioned "${q}" — which exact platforms (iOS, Android, or both) must be supported?`,
  },
  {
    key: 'tech_platform_web',
    priority: 5,
    topic: 'Platform / Technical',
    keywords: ['platform or technology', 'platform', 'technology', 'tech stack'],
    missingQuestion: 'Do you have a preferred platform, CMS, or technology stack, or should I recommend options?',
    unclearQuestion: (q) => `You mentioned "${q}" — do you have a specific platform or technology requirement?`,
  },
  {
    key: 'tech_backend',
    priority: 5,
    topic: 'Platform / Technical',
    keywords: ['backend requirements', 'backend', 'database', 'api'],
    missingQuestion: 'Does the app need a backend server, database, or user accounts, or only front-end screens?',
    unclearQuestion: (q) => `Regarding "${q}" — what backend, data storage, or login functionality is needed?`,
  },
  {
    key: 'tech_hosting',
    priority: 5,
    topic: 'Platform / Technical',
    keywords: ['hosting/domain', 'hosting', 'domain'],
    missingQuestion: 'Do you already have a domain and hosting set up, or should setup be part of this scope?',
    unclearQuestion: (q) => `Regarding "${q}" — who will handle domain registration and hosting setup?`,
  },
  {
    key: 'tech_formats',
    priority: 5,
    topic: 'Deliverables / Format',
    keywords: ['required file formats', 'file formats', 'output format', 'brand guidelines'],
    missingQuestion: 'Which exact final file formats, sizes, or guidelines documents do you need delivered?',
    unclearQuestion: (q) => `You mentioned "${q}" — which exact file formats or dimensions do you need?`,
  },
  {
    key: 'done_distribution',
    priority: 6,
    topic: 'Definition of Done',
    keywords: ['app distribution', 'distribution', 'app store', 'play store'],
    missingQuestion: 'Should publishing to the Apple App Store or Google Play Store be included, or only the ready-to-submit build?',
    unclearQuestion: (q) => `Regarding "${q}" — are store submissions and approvals included in our scope?`,
  },
  {
    key: 'done_criteria',
    priority: 6,
    topic: 'Definition of Done',
    keywords: ['definition of done', 'acceptance criteria', 'completion'],
    missingQuestion: 'What must be true for you to consider this project complete and ready for sign-off?',
    unclearQuestion: (q) => `Could you clarify what counts as finished for "${q}"?`,
  },
  {
    key: 'design_style',
    priority: 7,
    topic: 'Design & Style',
    keywords: ['modern', 'clean', 'nice', 'professional', 'attractive', 'good', 'easy', 'user-friendly', 'user friendly', 'design style', 'visual', 'look and tone', 'quality'],
    missingQuestion: 'Do you have 2–3 visual examples or references showing the style you like?',
    unclearQuestion: (q) => `You described it as "${q}" — could you share 2–3 examples or references showing what that means to you?`,
  },
  {
    key: 'design_colour_type',
    priority: 7,
    topic: 'Design & Style',
    keywords: ['colour', 'color', 'typography', 'font', 'tone of voice', 'tone', 'design references'],
    missingQuestion: 'Do you have preferred colours, fonts, tone guidelines, or reference examples to follow?',
    unclearQuestion: (q) => `You mentioned "${q}" — could you share specific colour, typography, or style references?`,
  },
  {
    key: 'revisions',
    priority: 7,
    topic: 'Revisions',
    keywords: ['number of revisions', 'revision', 'revisions'],
    missingQuestion: 'How many rounds of revisions or feedback would you like included?',
    unclearQuestion: (q) => `Regarding "${q}" — how many revision rounds should be included?`,
  },
];

const MIN_QUESTIONS = 5;
const MAX_QUESTIONS = 7;

function findTemplateForItem(entry) {
  const haystack = `${entry.item} ${entry.quote || ''}`.toLowerCase();
  for (const tpl of QUESTION_TEMPLATES) {
    if (tpl.keywords.some((kw) => haystack.includes(kw))) {
      return tpl;
    }
  }
  return null;
}

/**
 * Generates 5–7 prioritised client clarification questions from Missing and Unclear items.
 * Never assumes answers or duplicates topics.
 */
export function generateClientQuestions(projectType, items = []) {
  const unresolved = (Array.isArray(items) ? items : []).filter(
    (entry) => entry.status === 'Missing' || entry.status === 'Unclear',
  );

  const candidates = [];
  const usedKeys = new Set();

  for (const entry of unresolved) {
    const tpl = findTemplateForItem(entry);
    if (tpl) {
      if (usedKeys.has(tpl.key)) continue;
      usedKeys.add(tpl.key);

      // Prefer quoting the exact Unclear wording when available
      const text =
        entry.status === 'Unclear' && entry.quote
          ? tpl.unclearQuestion(entry.quote)
          : tpl.missingQuestion;

      candidates.push({
        priority: tpl.priority,
        topic: tpl.topic,
        text,
        sourceItem: entry.item,
        sourceStatus: entry.status,
      });
    }
  }

  // Sort strictly by impact priority (Scope -> Features -> Deadline -> Content -> Tech -> Done -> Design)
  candidates.sort((a, b) => a.priority - b.priority);

  // If fewer than 5 questions matched, add non-duplicate core fallback questions
  const fallbackPool = [
    {
      key: 'scope_general',
      priority: 1,
      topic: 'Scope',
      text: 'Could you list the exact deliverables and boundaries you want included in this project?',
    },
    {
      key: 'features_core',
      priority: 2,
      topic: 'Features',
      text: 'Which specific features or functions are must-haves for this project?',
    },
    {
      key: 'deadline',
      priority: 3,
      topic: 'Deadline',
      text: 'What is your target deadline or preferred delivery date?',
    },
    {
      key: 'content_general',
      priority: 4,
      topic: 'Content',
      text: 'Who will provide the text, images, and other content/assets needed for this project?',
    },
    {
      key: 'done_criteria',
      priority: 6,
      topic: 'Definition of Done',
      text: 'What must be true for you to consider this project complete and ready for sign-off?',
    },
  ];

  for (const fb of fallbackPool) {
    if (candidates.length >= MIN_QUESTIONS) break;
    if (usedKeys.has(fb.key)) continue;
    usedKeys.add(fb.key);
    candidates.push({
      priority: fb.priority,
      topic: fb.topic,
      text: fb.text,
      sourceItem: null,
      sourceStatus: 'Missing',
    });
  }

  return candidates.slice(0, MAX_QUESTIONS).map((q, idx) => ({
    id: `q-${idx + 1}`,
    text: q.text,
    topic: q.topic,
    priority: q.priority,
    source: 'generated',
    sourceStatus: q.sourceStatus,
    userEdited: false,
  }));
}
