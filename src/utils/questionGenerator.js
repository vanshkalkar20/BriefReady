/**
 * Context-aware deterministic client question generator.
 *
 * Rules:
 * - Derives 5–7 specific, prioritised questions strictly from genuine conflicts,
 *   unresolved decisions, optional/conditional items, and missing details.
 * - NEVER re-asks questions whose answers are already Confirmed.
 * - Preserves exact quantities (e.g. "2,000 products" NOT "500 concurrent users").
 * - Adapts wording to project category (e.g., website colour conflict != logo colour conflict).
 * - Uses discovery-stage questions for exploratory/unknown project types.
 */

const MIN_QUESTIONS = 5;
const MAX_QUESTIONS = 7;

function extractFormattedCount(text) {
  if (typeof text !== 'string') return null;
  const match = text.match(/\b(\d{1,3}(?:,\d{3})+|\d+)\b/);
  return match ? match[1] : null;
}

/**
 * Checks whether a specific topic is already cleanly Confirmed so we never re-ask it.
 */
function isTopicConfirmed(items, regex) {
  return items.some(
    (entry) =>
      entry.status === 'Confirmed' &&
      regex.test(`${entry.item} ${entry.quote || ''}`),
  );
}

/**
 * Finds the exact product count from product-capacity / product-count / description items only.
 * Never grabs unrelated counts like concurrent users or revision rounds.
 */
function findProductCount(items, needsDescriptions) {
  if (needsDescriptions) {
    const direct =
      extractFormattedCount(needsDescriptions.details) ||
      extractFormattedCount(needsDescriptions.quote);
    if (direct) return direct;
  }

  const productCountItem = items.find(
    (e) =>
      /\bproduct\s*(?:count|capacity|catalog)\b|\bproducts\b/i.test(e.item || '') &&
      !/concurrent|users|students|partners|restaurants/i.test(e.item || ''),
  );

  if (productCountItem) {
    return (
      extractFormattedCount(productCountItem.details) ||
      extractFormattedCount(productCountItem.quote)
    );
  }

  return null;
}

/**
 * Generates 5–7 specific, prioritised client clarification questions.
 */
export function generateClientQuestions(projectType, items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const type = (projectType || 'unknown').toLowerCase();
  const isExploratory = type === 'unknown';

  const candidates = [];
  const usedTopics = new Set();

  const addQuestion = (key, priority, topic, text, sourceStatus = 'Missing') => {
    if (usedTopics.has(key)) return;
    usedTopics.add(key);
    candidates.push({ key, priority, topic, text, sourceStatus });
  };

  // --- PRIORITY 0: Resolve genuine contradictions first ---
  for (const entry of safeItems) {
    if (entry.status !== 'Contradictory') continue;
    const hay = `${entry.item} ${entry.quote || ''} ${entry.conflictingQuote || ''}`.toLowerCase();

    if (/colou?r|black\s+and\s+white|monochrome|theme|bright|dark/.test(hay)) {
      const isLogoConflict = type === 'logo design' || (/\blogo\b/.test(hay) && !/\bwebsite\b/.test(hay));
      if (isLogoConflict) {
        addQuestion(
          'conflict_colours',
          0,
          'Contradiction — Colours',
          `You mentioned "${entry.quote}" and also "${entry.conflictingQuote}" — which colour treatment should be used for the main logo?`,
          'Contradictory',
        );
      } else {
        addQuestion(
          'conflict_colours',
          0,
          'Contradiction — Design',
          `You mentioned conflicting visual directions ("${entry.quote}" vs. "${entry.conflictingQuote}") — which colour scheme should be used for the overall ${type === 'mobile app' ? 'app' : 'website'} design?`,
          'Contradictory',
        );
      }
    } else if (/deadline|timeline|days?|weeks?|months?/.test(hay)) {
      addQuestion(
        'conflict_timeline',
        0,
        'Contradiction — Timeline',
        `You gave two competing timelines ("${entry.quote}" vs. "${entry.conflictingQuote}") — which deadline takes priority?`,
        'Contradictory',
      );
    } else if (/budget/.test(hay)) {
      addQuestion(
        'conflict_budget',
        0,
        'Contradiction — Budget',
        `You mentioned conflicting budget figures ("${entry.quote}" vs. "${entry.conflictingQuote}") — which budget range should we plan around?`,
        'Contradictory',
      );
    } else {
      addQuestion(
        `conflict_${entry.item.toLowerCase()}`,
        0,
        'Contradiction',
        `Two statements about ${entry.item} conflict ("${entry.quote}" vs. "${entry.conflictingQuote}") — which one should take priority?`,
        'Contradictory',
      );
    }
  }

  // --- PRIORITY 0.5: Inverted milestone sequence clarification ---
  const sequenceItem = safeItems.find((e) => e.item === 'Milestone sequence clarification');
  if (sequenceItem) {
    addQuestion(
      'milestone_sequence',
      0,
      'Milestone Sequence',
      `You requested "${sequenceItem.quote}" and "${sequenceItem.conflictingQuote}" — could you clarify which milestone should come first or whether the launch target should be adjusted?`,
      'Unclear',
    );
  }

  // --- EXPLORATORY / UNKNOWN PROJECT TYPE: discovery questions only ---
  if (isExploratory) {
    addQuestion(
      'disc_goal',
      1,
      'Business Goal',
      'What is the single most important outcome you want this project to achieve for your business in the next 3–6 months?',
      'Not decided',
    );
    addQuestion(
      'disc_customers',
      1,
      'Target Customers',
      'Who are your main customers, and how do they currently discover or buy from you?',
      'Missing',
    );
    addQuestion(
      'disc_interactions',
      2,
      'Customer Interactions',
      'What should customers be able to do online (for example, browse products, message you on WhatsApp, book appointments, or buy directly)?',
      'Missing',
    );
    addQuestion(
      'disc_direction',
      2,
      'Website vs. App',
      'Have you noticed whether your customers prefer opening a link in a browser (website) or installing an app on their phone?',
      'Not decided',
    );
    if (safeItems.some((e) => /attractive|easy|modern|clean|nice/i.test(`${e.item} ${e.quote || ''}`))) {
      addQuestion(
        'disc_examples',
        3,
        'Examples & Inspiration',
        'Could you share 2–3 websites or apps whose look and ease of use you like?',
        'Unclear',
      );
    }
    addQuestion(
      'disc_budget_range',
      4,
      'Budget Comfort',
      'Even without a fixed budget yet, do you have a rough range or starting budget you would feel comfortable exploring?',
      'Not decided',
    );
    addQuestion(
      'disc_timing',
      5,
      'Ideal Timing',
      'Even without a fixed deadline, is there an upcoming season, launch, or event you are aiming for?',
      'Not decided',
    );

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

  // --- CONTEXT-AWARE QUESTIONS FOR KNOWN PROJECT TYPES ---
  const confirmedPlatforms = isTopicConfirmed(
    safeItems,
    /\b(?:android|ios|desktop|mobile\s+compatibility|wordpress|shopify|webflow|react native|flutter)\b/i,
  );
  const hasExistingAssets = safeItems.some(
    (e) => e.valueState === 'existing_asset' && /photo|photograph|image|raw\s*footage|footage|written\s+content/i.test(e.item),
  );
  const needsDescriptions = safeItems.find(
    (e) =>
      (e.valueState === 'needs_creation' || e.status !== 'Missing') &&
      /description|copy/i.test(e.item),
  );
  const domainNotPurchased = safeItems.some(
    (e) => e.valueState === 'not_available' && /domain/i.test(e.item),
  );
  const wantsHosting = safeItems.some(
    (e) => e.status !== 'Missing' && /hosting/i.test(e.item),
  );
  const hasPaymentMethods = isTopicConfirmed(
    safeItems,
    /\b(?:upi|credit\s+card|debit\s+card|cash on delivery|cod|payment)\b/i,
  );
  const gatewayUnresolved = safeItems.some(
    (e) =>
      (e.status === 'Missing' || e.status === 'Not decided' || e.status === 'Unclear') &&
      /payment\s*(?:gateway|provider)/i.test(e.item),
  );
  const confirmedFeatureItems = safeItems.filter(
    (e) =>
      e.status === 'Confirmed' &&
      (e.kind === 'feature' || /contact form|shopping cart|login|admin|dashboard/i.test(e.item)),
  );
  const hasConfirmedFeatures = confirmedFeatureItems.length > 0;
  const hasDetailedFeatureList = confirmedFeatureItems.length >= 5;
  const hasPagesConfirmed = isTopicConfirmed(safeItems, /\bpages\b|\bsections\b|\bsitemap\b/i);
  const hasUserRolesConfirmed =
    safeItems.some((e) => e.status === 'Confirmed' && /customer/i.test(e.item || '')) &&
    safeItems.some(
      (e) =>
        e.status === 'Confirmed' &&
        /restaurant[- ]owner|admin|delivery[- ]partner/i.test(e.item || ''),
    );
  const hasDeadlineConfirmed =
    isTopicConfirmed(
      safeItems,
      /deadline|timeline|delivery date|milestone|first\s+(?:draft|version|working\s+version)|first[- ]working[- ]version|final delivery|public launch|initial launch/i,
    ) ||
    safeItems.some(
      (e) => e.status === 'Confirmed' && (e.category || '').toLowerCase() === 'timeline',
    );
  const hasDeadlineConflict = safeItems.some(
    (e) => e.status === 'Contradictory' && /deadline|timeline/i.test(e.item),
  );
  const voiceoverItem = safeItems.find(
    (e) => e.status !== 'Missing' && /voiceover/i.test(e.item),
  );
  const voiceoverOwnerUnresolved =
    voiceoverItem &&
    (voiceoverItem.status === 'Unclear' ||
      voiceoverItem.status === 'Not decided' ||
      !/record(?:ed)?\s+by\s+(?:us|me|client|artist)|will\s+provide\s+voiceover/i.test(voiceoverItem.quote || ''));

  // Payment gateway (when payment methods/integration are ALREADY confirmed)
  if (hasPaymentMethods && gatewayUnresolved) {
    addQuestion(
      'payment_gateway',
      1,
      'Payment Gateway',
      'Do you have a preferred payment gateway, or would you like us to recommend suitable options?',
      'Not decided',
    );
  }

  // Domain not purchased + hosting wanted
  if (domainNotPurchased && wantsHosting) {
    addQuestion(
      'domain_help',
      2,
      'Domain & Hosting',
      'Since you have not purchased a domain yet, have you already chosen a domain name, or would you like assistance with domain registration and hosting setup?',
      'Missing',
    );
  }

  // Voiceover recording ownership (do NOT ask whether voiceover should be included!)
  if (voiceoverOwnerUnresolved) {
    addQuestion(
      'voiceover_owner',
      2,
      'Voiceover Production',
      'Would you prefer to record the voiceover yourself, or should we arrange a professional voiceover artist?',
      'Unclear',
    );
  }

  // Product descriptions needing creation (with EXACT product count — never 500 concurrent users!)
  if (needsDescriptions) {
    const count = findProductCount(safeItems, needsDescriptions);
    if (count) {
      addQuestion(
        'product_descriptions',
        2,
        'Content Creation',
        `Should product descriptions be written for all ${count} products, and do you have a preferred format, length, or writing style?`,
        'Confirmed',
      );
    } else {
      addQuestion(
        'product_descriptions',
        2,
        'Content Creation',
        'How many items need descriptions/copy written, and do you have a preferred length or writing style?',
        'Unclear',
      );
    }
  }

  // Optional, conditional, and explicitly undecided items
  for (const entry of safeItems) {
    if (entry.status !== 'Not decided' && entry.valueState !== 'conditional') continue;
    // Skip items handled by dedicated templates above
    if (/payment\s*(?:gateway|provider)|voiceover/i.test(entry.item)) continue;
    const name = entry.item.toLowerCase();

    if (/editable\s+(?:source\s+)?project\s+file|source\s+project\s+file/.test(name)) {
      addQuestion(
        'cond_editable_files',
        2,
        'Editable Project Files',
        'Would you like the editable source project files included in the final handover?',
        entry.status,
      );
    } else if (/rating|review/.test(name)) {
      addQuestion(
        'cond_ratings',
        2,
        'Ratings & Reviews',
        'Would you like the rating and review system included in the initial release, or should it be planned for a later update?',
        entry.status,
      );
    } else if (/loyalty/.test(name)) {
      addQuestion(
        'cond_loyalty',
        3,
        'Loyalty Programme',
        'Would you like the loyalty programme included in the initial release, or planned for a later update?',
        entry.status,
      );
    } else if (/teaser/.test(name)) {
      addQuestion(
        'cond_teaser',
        3,
        'Optional Teaser',
        'Would you like the optional teaser video included in this scope, or treated as a separate add-on?',
        entry.status,
      );
    } else if (/maintenance/.test(name)) {
      addQuestion(
        'cond_maintenance',
        4,
        'Post-Launch Maintenance',
        'Would you like post-launch maintenance included in this engagement, or handled under a separate plan after launch?',
        entry.status,
      );
    } else if (/\bios\b/.test(name)) {
      addQuestion(
        'cond_ios',
        2,
        'iOS Platform',
        'Should the iOS version be planned for a later phase after the initial Android launch, or scoped together now?',
        entry.status,
      );
    } else if (/subtitle|caption/.test(name)) {
      addQuestion(
        'cond_subtitles',
        2,
        'Subtitles',
        `You mentioned subtitles are undecided ("${entry.quote}") — should we include subtitles/captions, and if so, in which language?`,
        entry.status,
      );
    } else if (/delivery\s*(?:partner|app)/.test(name)) {
      addQuestion(
        'cond_delivery_app',
        2,
        'Delivery Partner App',
        `Do you need a separate delivery partner app at launch ("${entry.quote}"), or only customer and admin flows initially?`,
        entry.status,
      );
    } else if (/black\s*and\s*white|variation/.test(name)) {
      addQuestion(
        'cond_bw_variation',
        3,
        'Logo Variations',
        `Should a black-and-white logo variation ("${entry.quote}") be included in the final deliverables?`,
        entry.status,
      );
    } else if (/budget/.test(name)) {
      addQuestion(
        'undecided_budget',
        3,
        'Budget',
        `You noted the budget is not decided yet ("${entry.quote}") — is there a comfortable range we should keep in mind?`,
        entry.status,
      );
    } else if (/deadline|timeline/.test(name)) {
      addQuestion(
        'undecided_deadline',
        3,
        'Deadline',
        `You noted there is no fixed deadline yet ("${entry.quote}") — is there a target launch window you prefer?`,
        entry.status,
      );
    } else if (!/payment\s+integration/i.test(name) || !hasPaymentMethods) {
      addQuestion(
        `cond_${name}`,
        3,
        entry.item,
        `Regarding "${entry.item}" ("${entry.quote}") — should this be included in the initial scope or kept for a later update?`,
        entry.status,
      );
    }
  }

  // Confirmed features -> ask only about ADDITIONAL features when feature list isn't already exhaustive
  if (hasConfirmedFeatures && !hasDetailedFeatureList) {
    addQuestion(
      'additional_features',
      4,
      'Additional Features',
      'Beyond the features you already listed, are there any other must-have features or integrations needed for launch?',
      'Missing',
    );
  }

  // Remaining Missing / Unclear items (never repeating Confirmed facts)
  for (const entry of safeItems) {
    if (entry.status !== 'Missing' && entry.status !== 'Unclear') continue;
    const name = (entry.item || '').toLowerCase();

    if (/number of pages|page count/.test(name) && !hasPagesConfirmed) {
      addQuestion(
        'pages',
        1,
        'Scope — Pages',
        'How many pages or sections should the website include, and what are they?',
        entry.status,
      );
    } else if (/user types|user roles/.test(name) && !hasUserRolesConfirmed) {
      addQuestion(
        'user_types',
        2,
        'User Roles',
        'Which user roles or account types need access to the application?',
        entry.status,
      );
    } else if (/number of variations|concepts/.test(name)) {
      addQuestion(
        'concepts',
        1,
        'Scope — Concepts',
        'How many initial logo concepts or variations would you like to review?',
        entry.status,
      );
    } else if (/final video duration|duration/.test(name)) {
      addQuestion(
        'duration',
        1,
        'Video Duration',
        'How many videos do you need, and what is the target length for each final video?',
        entry.status,
      );
    } else if (/required features|core features/.test(name) && !hasConfirmedFeatures) {
      addQuestion(
        'core_features',
        2,
        'Features',
        'Which specific features or functions are must-haves for this project?',
        entry.status,
      );
    } else if (/deadline|timeline/.test(name) && !hasDeadlineConfirmed && !hasDeadlineConflict) {
      const q =
        entry.status === 'Unclear' && entry.quote
          ? `You mentioned "${entry.quote}" — what exact delivery date or timeframe are you aiming for?`
          : 'What is your target deadline or preferred delivery date?';
      addQuestion('deadline', 3, 'Deadline', q, entry.status);
    } else if (/who provides content|content/.test(name) && !hasExistingAssets && !needsDescriptions) {
      addQuestion(
        'content_owner',
        4,
        'Content & Assets',
        'Who will provide the text, images, and other content/assets needed for this project?',
        entry.status,
      );
    } else if (/source footage|raw footage/.test(name) && !hasExistingAssets) {
      addQuestion(
        'raw_footage',
        4,
        'Source Footage',
        'Will you provide the raw footage, and roughly how much footage needs to be edited?',
        entry.status,
      );
    } else if (/target platform/.test(name) && !confirmedPlatforms) {
      addQuestion(
        'platform_app',
        5,
        'Platforms',
        'Should this app be built for iOS, Android, or both?',
        entry.status,
      );
    } else if (/platform or technology/.test(name) && !confirmedPlatforms) {
      addQuestion(
        'platform_web',
        5,
        'Platform / Tech',
        'Do you have a preferred platform, CMS, or technology stack, or should I recommend options?',
        entry.status,
      );
    } else if (/hosting\/domain/.test(name) && !(domainNotPurchased && wantsHosting)) {
      addQuestion(
        'hosting_domain',
        5,
        'Hosting & Domain',
        'Do you already have a domain name purchased, or will you need help registering one and setting up hosting?',
        entry.status,
      );
    } else if (/required file formats|output format/.test(name)) {
      addQuestion(
        'formats',
        5,
        'File Formats',
        'Which exact final file formats, dimensions, or aspect ratios do you need delivered?',
        entry.status,
      );
    } else if (/definition of done/.test(name)) {
      addQuestion(
        'done',
        6,
        'Definition of Done',
        'What must be true for you to consider this project complete and ready for sign-off?',
        entry.status,
      );
    } else if (/modern|clean|nice|professional|attractive|good|easy|user-friendly|design style|visual/.test(name)) {
      const q = entry.quote
        ? `You described it as "${entry.quote}" — could you share 2–3 examples or references showing the style you prefer?`
        : 'Do you have 2–3 visual examples or references showing the style you like?';
      addQuestion('design_style', 7, 'Design & Style', q, entry.status);
    } else if (/colou?r/.test(name) && !usedTopics.has('conflict_colours')) {
      addQuestion(
        'colours',
        7,
        'Colours',
        'Do you have preferred colours (or colours to avoid) for the design?',
        entry.status,
      );
    } else if (/number of revisions|revision/.test(name)) {
      addQuestion(
        'revisions',
        7,
        'Revisions',
        'How many rounds of revisions or feedback would you like included?',
        entry.status,
      );
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);

  // Pad only up to MIN_QUESTIONS with non-repeating fallbacks
  if (candidates.length < MIN_QUESTIONS) {
    const fallbacks = [
      {
        key: 'fb_scope',
        priority: 1,
        topic: 'Scope',
        text: 'Are there any other deliverables or requirements we should include in scope?',
      },
      {
        key: 'deadline',
        priority: 3,
        topic: 'Deadline',
        text: 'What is your target deadline or preferred delivery date?',
        skip: hasDeadlineConfirmed || hasDeadlineConflict,
      },
      {
        key: 'fb_content',
        priority: 4,
        topic: 'Content',
        text: 'Are there any existing brand assets or content files you already have ready to share?',
        skip: hasExistingAssets,
      },
      {
        key: 'fb_done',
        priority: 6,
        topic: 'Definition of Done',
        text: 'What will count as finished and approved for sign-off?',
      },
      {
        key: 'fb_refs',
        priority: 7,
        topic: 'References',
        text: 'Do you have 2–3 reference examples showing the quality or style you expect?',
      },
    ];
    for (const fb of fallbacks) {
      if (candidates.length >= MIN_QUESTIONS) break;
      if (fb.skip) continue;
      addQuestion(fb.key, fb.priority, fb.topic, fb.text, 'Missing');
    }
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
