/**
 * Context-aware deterministic client question generator.
 *
 * Rules:
 * - Derives 5–7 prioritised questions strictly from Missing, Unclear, Not decided,
 *   Conditional, and Contradictory items.
 * - NEVER repeats questions whose answer is already Confirmed.
 * - Quotes BOTH conflicting statements for contradictions.
 * - Uses discovery-stage questions for exploratory/unknown project types
 *   (no premature revision/sign-off questions).
 */

const MIN_QUESTIONS = 5;
const MAX_QUESTIONS = 7;

function extractNumber(text) {
  if (typeof text !== 'string') return null;
  const match = text.match(/\b\d[\d,]*\b/);
  return match ? match[0] : null;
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

    if (/colou?r|black\s+and\s+white|monochrome/.test(hay)) {
      addQuestion(
        'conflict_colours',
        0,
        'Contradiction — Colours',
        `You mentioned "${entry.quote}" and also "${entry.conflictingQuote}" — which colour treatment should be used for the main logo?`,
        'Contradictory',
      );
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
  const confirmedPlatforms = isTopicConfirmed(safeItems, /\b(?:android|ios|wordpress|shopify|webflow|react native|flutter)\b/i);
  const hasExistingPhotos = safeItems.some(
    (e) => e.valueState === 'existing_asset' && /photo|photograph|image|raw\s*footage|footage/i.test(e.item),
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
  const hasPaymentMethods = isTopicConfirmed(safeItems, /\b(?:upi|cash on delivery|cod|payment)\b/i);
  const gatewayMissing = safeItems.some(
    (e) => e.status === 'Missing' && /payment\s*(?:gateway|provider)/i.test(e.item),
  );
  const hasConfirmedFeatures = safeItems.some(
    (e) =>
      e.status === 'Confirmed' &&
      (e.kind === 'feature' || /contact form|shopping cart|login|admin/i.test(e.item)),
  );
  const hasDeadlineConfirmed = isTopicConfirmed(safeItems, /deadline|timeline|delivery date/i);
  const hasDeadlineConflict = safeItems.some(
    (e) => e.status === 'Contradictory' && /deadline|timeline/i.test(e.item),
  );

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

  // Product descriptions needing creation (with count if mentioned!)
  if (needsDescriptions) {
    const count =
      extractNumber(needsDescriptions.details) ||
      extractNumber(needsDescriptions.quote) ||
      safeItems.map((e) => extractNumber(e.quote)).find((n) => n && Number(n) >= 20);
    if (count) {
      addQuestion(
        'product_descriptions',
        2,
        'Content Creation',
        `Should product descriptions be written for all ~${count} items, and do you have a preferred format, length, or writing style?`,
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

  // Payment capability confirmed, provider missing
  if (hasPaymentMethods && gatewayMissing) {
    addQuestion(
      'payment_gateway',
      2,
      'Payment Provider',
      'You confirmed the payment methods needed — which specific payment gateway or provider (for example, Razorpay, Stripe, or another option) should we integrate?',
      'Missing',
    );
  }

  // Conditional / undecided items from the request
  for (const entry of safeItems) {
    if (entry.status === 'Not decided' || entry.valueState === 'conditional') {
      const name = entry.item.toLowerCase();
      if (/subtitle|caption/.test(name)) {
        addQuestion(
          'cond_subtitles',
          2,
          'Subtitles',
          `You mentioned subtitles are undecided ("${entry.quote}") — should we plan to include subtitles/captions, and if so, in which language?`,
          entry.status,
        );
      } else if (/delivery\s*(?:partner|app)/.test(name)) {
        addQuestion(
          'cond_delivery_app',
          2,
          'Delivery Partner App',
          `You noted the delivery partner app is not yet decided ("${entry.quote}") — do you need a separate delivery partner app now, or only customer and admin flows for launch?`,
          entry.status,
        );
      } else if (/black\s*and\s*white|variation/.test(name)) {
        addQuestion(
          'cond_bw_variation',
          3,
          'Logo Variations',
          `Should a black-and-white logo variation ("${entry.quote}") be included in the deliverables?`,
          entry.status,
        );
      } else if (/budget/.test(name)) {
        addQuestion(
          'undecided_budget',
          3,
          'Budget',
          `You noted the budget is not decided yet ("${entry.quote}") — is there a comfortable target range we should keep in mind when scoping options?`,
          entry.status,
        );
      } else if (/deadline|timeline/.test(name)) {
        addQuestion(
          'undecided_deadline',
          3,
          'Deadline',
          `You noted there is no fixed deadline yet ("${entry.quote}") — is there a rough launch window or target month you prefer?`,
          entry.status,
        );
      } else {
        addQuestion(
          `cond_${name}`,
          3,
          entry.item,
          `Regarding "${entry.item}" ("${entry.quote}") — should we include this in the initial scope or leave it out for now?`,
          entry.status,
        );
      }
    }
  }

  // Confirmed features -> ask only about ADDITIONAL features
  if (hasConfirmedFeatures) {
    addQuestion(
      'additional_features',
      2,
      'Additional Features',
      'Beyond the features you already listed, are there any other must-have features or integrations needed for launch?',
      'Missing',
    );
  }

  // Map remaining Missing / Unclear items without repeating Confirmed facts
  for (const entry of safeItems) {
    if (entry.status !== 'Missing' && entry.status !== 'Unclear') continue;
    const name = (entry.item || '').toLowerCase();

    if (/number of pages|page count/.test(name)) {
      addQuestion(
        'pages',
        1,
        'Scope — Pages',
        'How many pages or sections should the website include, and what are they?',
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
    } else if (/who provides content|content/.test(name) && !hasExistingPhotos && !needsDescriptions) {
      addQuestion(
        'content_owner',
        4,
        'Content & Assets',
        'Who will provide the text, images, and other content/assets needed for this project?',
        entry.status,
      );
    } else if (/source footage|raw footage/.test(name) && !hasExistingPhotos) {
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
        'Do you already have a domain and hosting set up, or should setup be included in this scope?',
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
      const q =
        entry.quote
          ? `You described it as "${entry.quote}" — could you share 2–3 examples or references showing the style you prefer?`
          : 'Do you have 2–3 visual examples or references showing the style you like?';
      addQuestion('design_style', 7, 'Design & Style', q, entry.status);
    } else if (/colour|color/.test(name) && !usedTopics.has('conflict_colours')) {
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

  // Pad only up to MIN_QUESTIONS if enough non-confirmed topics exist
  if (candidates.length < MIN_QUESTIONS) {
    const fallbacks = [
      {
        key: 'fb_scope',
        priority: 1,
        topic: 'Scope',
        text: 'Are there any other deliverables or requirements we should include in scope?',
      },
      {
        key: 'fb_deadline',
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
        skip: hasExistingPhotos,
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
