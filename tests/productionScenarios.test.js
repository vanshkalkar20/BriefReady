import { describe, it, expect } from 'vitest';
import { prepareRequest } from '../src/utils/requestPreparer.js';
import { runDeterministicSafetyChecks } from '../src/utils/analysisPipeline.js';
import { generateDraftBrief, generateDeliverables } from '../src/utils/briefGenerator.js';
import { generateClientQuestions } from '../src/utils/questionGenerator.js';

function runFullFlow({ projectType, text, aiItems = [], securityNotices = [] }) {
  const prep = prepareRequest(text);
  expect(prep.ok).toBe(true);
  const safe = runDeterministicSafetyChecks({
    projectType,
    aiItems,
    securityNotices,
    maskedText: prep.maskedText,
  });
  const brief = generateDraftBrief(safe.projectType, safe.items);
  const deliverables = generateDeliverables(safe.projectType, safe.items);
  const questions = generateClientQuestions(safe.projectType, safe.items);
  return { safe, brief, deliverables, questions };
}

function field(brief, key) {
  return brief.find((f) => f.key === key);
}

describe('Five Production Manual Testing Regression Suite', () => {
  it('Test 1: LensCraft Studios — Photography Portfolio Website (all 5 pages + gallery browsing + contact form + 25-day first-version milestone)', () => {
    const text =
      'Build a photography portfolio website for LensCraft Studios with Home, About, Portfolio Gallery, Services, and Contact pages. Include gallery browsing and a contact form. It must work on both desktop and mobile devices. We already have all photographs and written content. Hosting setup is required. First version within 25 days. Our budget is ₹30,000. Include two revision rounds.';

    const { safe, brief, deliverables, questions } = runFullFlow({
      projectType: 'website',
      text,
      aiItems: [
        { item: 'Brand name', category: 'Business', status: 'Confirmed', quote: 'LensCraft Studios', reason: 'Explicit', kind: 'context', valueState: 'explicit' },
        { item: 'Project type', category: 'Scope', status: 'Confirmed', quote: 'photography portfolio website', reason: 'Explicit', kind: 'context', valueState: 'explicit' },
        { item: 'Pages', category: 'Scope', status: 'Confirmed', quote: 'Home, About, Portfolio Gallery, Services, and Contact pages', reason: 'All 5 pages given', kind: 'specification', valueState: 'explicit', details: '5 pages: Home, About, Portfolio Gallery, Services, Contact' },
        { item: 'Gallery browsing', category: 'Features', status: 'Confirmed', quote: 'gallery browsing', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Contact form', category: 'Features', status: 'Confirmed', quote: 'contact form', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Platform compatibility', category: 'Platform', status: 'Confirmed', quote: 'desktop and mobile devices', reason: 'Explicit', kind: 'specification', valueState: 'explicit', details: 'Desktop and mobile' },
        { item: 'Existing photographs', category: 'Assets', status: 'Confirmed', quote: 'We already have all photographs', reason: 'Existing client asset', kind: 'asset', valueState: 'existing_asset' },
        { item: 'Existing written content', category: 'Assets', status: 'Confirmed', quote: 'written content', reason: 'Existing client asset', kind: 'asset', valueState: 'existing_asset' },
        { item: 'Hosting setup', category: 'Technical', status: 'Confirmed', quote: 'Hosting setup is required', reason: 'Explicit', kind: 'specification', valueState: 'explicit' },
        { item: 'First-version deadline', category: 'Timeline', status: 'Confirmed', quote: 'First version within 25 days', reason: 'Explicit milestone', kind: 'constraint', valueState: 'explicit', details: '25 days' },
        { item: 'Budget', category: 'Budget', status: 'Confirmed', quote: 'Our budget is ₹30,000', reason: 'Explicit', kind: 'constraint', valueState: 'explicit', details: '₹30,000' },
        { item: 'Revision rounds', category: 'Process', status: 'Confirmed', quote: 'two revision rounds', reason: 'Explicit', kind: 'constraint', valueState: 'explicit', details: '2 rounds' },
      ],
    });

    expect(field(brief, 'projectPurpose').value).toContain('LensCraft Studios');
    for (const p of ['Home', 'About', 'Portfolio Gallery', 'Services', 'Contact']) {
      expect(field(brief, 'pagesAndScope').value).toContain(p);
    }
    expect(field(brief, 'platformCompatibility').value).toContain('Desktop and mobile');
    expect(field(brief, 'contentAndAssets').value).toContain('Existing client asset');
    expect(field(brief, 'hostingAndDomain').value).toContain('Hosting setup');
    expect(safe.items.some((i) => i.status === 'Confirmed' && /domain\s+purchased|domain\s+not\s+purchased/i.test(i.quote || ''))).toBe(false);
    expect(field(brief, 'budget').value).toContain('₹30,000');
    expect(field(brief, 'revisionsAndDone').value).toContain('two revision rounds');

    const confirmedDel = deliverables.filter((d) => d.group === 'confirmed').map((d) => d.name);
    expect(confirmedDel.some((n) => /LensCraft Studios.*Portfolio website/i.test(n))).toBe(true);
    expect(confirmedDel.some((n) => /Home, About, Portfolio Gallery, Services, Contact/i.test(n))).toBe(true);
    expect(confirmedDel.some((n) => /Gallery browsing/i.test(n))).toBe(true);
    expect(confirmedDel.some((n) => /Contact form/i.test(n))).toBe(true);
    expect(confirmedDel.some((n) => /Hosting setup/i.test(n))).toBe(true);
    expect(confirmedDel.some((n) => /Existing photographs/i.test(n))).toBe(false);

    // Must NOT redundantly ask how many pages are needed, ask generic Deadline, or repeat questions!
    expect(safe.items.some((i) => i.item === 'Deadline' && i.status === 'Missing')).toBe(false);
    expect(field(brief, 'timeline').value).toContain('25 days');
    expect(questions.some((q) => /how many pages/i.test(q.text))).toBe(false);
    expect(questions.some((q) => /what is your target deadline/i.test(q.text))).toBe(false);
    expect(new Set(questions.map((q) => q.text)).size).toBe(questions.length);
  });

  it('Test 2: Urban Threads — E-commerce Website (full requested modules + content creation + conditional loyalty + 45-day working version)', () => {
    const text =
      'Build an e-commerce website for Urban Threads with 120 products, customer accounts, product listings, product pages, shopping cart, wishlist, checkout, and order tracking. We already have product photographs and our logo. Product descriptions, size charts, and categories need to be written and created. Accept UPI and credit cards; payment gateway is undecided. We need hosting setup and domain registration. First working version within 45 days. Our budget is ₹75,000 preferred, up to ₹90,000 if necessary. Optional loyalty programme may be considered.';

    const { safe, brief, deliverables, questions } = runFullFlow({
      projectType: 'website',
      text,
      aiItems: [
        { item: 'Brand name', category: 'Business', status: 'Confirmed', quote: 'Urban Threads', reason: 'Explicit', kind: 'context', valueState: 'explicit' },
        { item: 'Project type', category: 'Scope', status: 'Confirmed', quote: 'e-commerce website', reason: 'Explicit', kind: 'context', valueState: 'explicit' },
        { item: 'Product capacity', category: 'Scope', status: 'Confirmed', quote: '120 products', reason: 'Explicit', kind: 'specification', valueState: 'explicit', details: '120 products' },
        { item: 'Customer accounts', category: 'Features', status: 'Confirmed', quote: 'customer accounts', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Product listings', category: 'Features', status: 'Confirmed', quote: 'product listings', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Product pages', category: 'Features', status: 'Confirmed', quote: 'product pages', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Shopping cart', category: 'Features', status: 'Confirmed', quote: 'shopping cart', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Wishlist', category: 'Features', status: 'Confirmed', quote: 'wishlist', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Checkout', category: 'Features', status: 'Confirmed', quote: 'checkout', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Order tracking', category: 'Features', status: 'Confirmed', quote: 'order tracking', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Product photographs', category: 'Assets', status: 'Confirmed', quote: 'product photographs', reason: 'Existing asset', kind: 'asset', valueState: 'existing_asset' },
        { item: 'Existing logo', category: 'Assets', status: 'Confirmed', quote: 'our logo', reason: 'Existing asset', kind: 'asset', valueState: 'existing_asset' },
        { item: 'Product descriptions', category: 'Content', status: 'Confirmed', quote: 'Product descriptions', reason: 'Creation needed', kind: 'asset', valueState: 'needs_creation', details: '120 products' },
        { item: 'Size charts', category: 'Content', status: 'Confirmed', quote: 'size charts', reason: 'Creation needed', kind: 'asset', valueState: 'needs_creation' },
        { item: 'Product categories', category: 'Content', status: 'Confirmed', quote: 'categories need to be written and created', reason: 'Creation needed', kind: 'asset', valueState: 'needs_creation' },
        { item: 'Payment methods', category: 'Features', status: 'Confirmed', quote: 'UPI and credit cards', reason: 'Confirmed capability', kind: 'feature', valueState: 'explicit', details: 'UPI and credit cards' },
        { item: 'Payment gateway', category: 'Technical', status: 'Not decided', quote: 'payment gateway is undecided', reason: 'Gateway undecided', kind: 'decision', valueState: 'undecided' },
        { item: 'Hosting setup', category: 'Technical', status: 'Confirmed', quote: 'hosting setup', reason: 'Setup work', kind: 'specification', valueState: 'explicit' },
        { item: 'Domain registration', category: 'Technical', status: 'Confirmed', quote: 'domain registration', reason: 'Setup work', kind: 'specification', valueState: 'explicit' },
        { item: 'Budget', category: 'Budget', status: 'Confirmed', quote: '₹75,000 preferred, up to ₹90,000 if necessary', reason: 'Confirmed preferred + max cap', kind: 'constraint', valueState: 'explicit', details: '₹75,000 preferred, up to ₹90,000 if necessary' },
        { item: 'Optional loyalty programme', category: 'Features', status: 'Confirmed', quote: 'Optional loyalty programme may be considered', reason: 'Optional feature', kind: 'feature', valueState: 'conditional' },
      ],
    });

    expect(safe.items.find((i) => i.item === 'Budget').status).toBe('Confirmed');
    expect(field(brief, 'budget').value).toContain('₹75,000');
    expect(field(brief, 'budget').value).toContain('₹90,000');
    expect(safe.items.find((i) => /loyalty/i.test(i.item)).status).toBe('Unclear');

    const confirmedDel = deliverables.filter((d) => d.group === 'confirmed').map((d) => d.name);
    const conditionalDel = deliverables.filter((d) => d.group === 'conditional').map((d) => d.name);
    for (const expected of [
      'Urban Threads — E-commerce website',
      'Customer accounts',
      'Product listings',
      'Product pages',
      'Shopping cart',
      'Wishlist',
      'Checkout',
      'Order tracking',
      'Product descriptions',
      'Size charts',
      'Product categories',
      'Hosting setup',
      'Domain registration',
    ]) {
      expect(confirmedDel.some((n) => n.includes(expected))).toBe(true);
    }
    expect(confirmedDel.some((n) => /loyalty/i.test(n))).toBe(false);
    expect(conditionalDel.some((n) => /loyalty/i.test(n))).toBe(true);
    expect(questions.some((q) => /preferred payment gateway/i.test(q.text))).toBe(true);
    expect(questions.some((q) => /120 products/i.test(q.text))).toBe(true);
    // Single confirmed 45-day working-version milestone (extracted deterministically!) prevents generic Deadline question
    expect(safe.items.some((i) => i.item === 'First working version milestone' && i.status === 'Confirmed')).toBe(true);
    expect(safe.items.some((i) => i.item === 'Deadline' && i.status === 'Missing')).toBe(false);
    expect(field(brief, 'timeline').value).toContain('45 days');
    expect(questions.some((q) => /what is your target deadline/i.test(q.text))).toBe(false);
  });

  it('Test 3: NovaCart — Electronics E-commerce Website (full catalog/cart/account/payment modules, colour conflict, 2,000 products, milestones)', () => {
    const text =
      'Build NovaCart electronics e-commerce website for 2,000 products and 500 concurrent users with product catalog, product pages, shopping cart, checkout, customer accounts, and order history. The website should have a dark and minimal colour scheme. However, it should also look bright and colourful. First working version within 30 days. Complete website launch within 20 days. Budget is ₹1,00,000 preferred, up to ₹1,40,000 if necessary. Product descriptions and technical specifications need to be created. Payments via UPI and cards; gateway undecided. Preferred delivery date is 10 March, but I can accept delivery by 20 March.';

    const { safe, brief, deliverables, questions } = runFullFlow({
      projectType: 'website',
      text,
      aiItems: [
        { item: 'Brand name', category: 'Business', status: 'Confirmed', quote: 'NovaCart', reason: 'Explicit', kind: 'context', valueState: 'explicit' },
        { item: 'Product capacity', category: 'Capacity', status: 'Confirmed', quote: '2,000 products', reason: 'Explicit', kind: 'specification', valueState: 'explicit', details: '2,000 products' },
        { item: 'Concurrent users', category: 'Capacity', status: 'Confirmed', quote: '500 concurrent users', reason: 'Explicit', kind: 'specification', valueState: 'explicit', details: '500 concurrent users' },
        { item: 'Product catalog', category: 'Features', status: 'Confirmed', quote: 'product catalog', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Product pages', category: 'Features', status: 'Confirmed', quote: 'product pages', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Shopping cart', category: 'Features', status: 'Confirmed', quote: 'shopping cart', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Checkout', category: 'Features', status: 'Confirmed', quote: 'checkout', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Customer accounts', category: 'Features', status: 'Confirmed', quote: 'customer accounts', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Order history', category: 'Features', status: 'Confirmed', quote: 'order history', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Budget', category: 'Budget', status: 'Confirmed', quote: '₹1,00,000 preferred, up to ₹1,40,000 if necessary', reason: 'Confirmed preferred + max', kind: 'constraint', valueState: 'explicit', details: '₹1,00,000 preferred, up to ₹1,40,000 if necessary' },
        { item: 'Product descriptions', category: 'Content', status: 'Confirmed', quote: 'Product descriptions', reason: 'Creation needed', kind: 'asset', valueState: 'needs_creation' },
        { item: 'Technical specifications', category: 'Content', status: 'Confirmed', quote: 'technical specifications need to be created', reason: 'Creation needed', kind: 'asset', valueState: 'needs_creation' },
        { item: 'Payment methods', category: 'Features', status: 'Confirmed', quote: 'UPI and cards', reason: 'Confirmed', kind: 'feature', valueState: 'explicit' },
        { item: 'Payment gateway', category: 'Technical', status: 'Not decided', quote: 'gateway undecided', reason: 'Undecided', kind: 'decision', valueState: 'undecided' },
      ],
    });

    const colourItem = safe.items.find((i) => i.status === 'Contradictory' && /colou?r|theme/i.test(i.item));
    expect(colourItem).toBeDefined();
    expect(colourItem.quote).toMatch(/dark and minimal/i);
    expect(colourItem.conflictingQuote).toMatch(/bright and colourful/i);

    expect(safe.items.find((i) => i.item === 'First working version milestone').status).toBe('Confirmed');
    expect(safe.items.find((i) => i.item === 'Complete launch milestone').status).toBe('Confirmed');
    expect(safe.items.some((i) => i.item === 'Deadline' && i.status === 'Missing')).toBe(false);
    expect(questions.some((q) => /milestone/i.test(q.topic) || /come first/i.test(q.text))).toBe(true);

    expect(field(brief, 'timeline').value).toContain('10 March');
    expect(field(brief, 'timeline').value).toContain('20 March');
    expect(field(brief, 'pagesAndScope').value).toContain('2,000 products');
    expect(field(brief, 'pagesAndScope').value).toContain('500 concurrent users');

    const descQ = questions.find((q) => /product descriptions/i.test(q.text));
    expect(descQ).toBeDefined();
    expect(descQ.text).toContain('2,000');
    expect(descQ.text).not.toMatch(/500 products/i);
    expect(questions.find((q) => q.topic === 'Contradiction — Design').text).toMatch(/overall website design/i);

    const confirmedDel = deliverables.filter((d) => d.group === 'confirmed').map((d) => d.name);
    for (const expected of [
      'Product catalog',
      'Product pages',
      'Shopping cart',
      'Checkout',
      'Customer accounts',
      'Order history',
      'Payment methods',
      'Product descriptions',
      'Technical specifications',
    ]) {
      expect(confirmedDel.some((n) => n.includes(expected))).toBe(true);
    }
  });

  it('Test 4: WanderFrame — Promotional Travel Video (existing voiceover script != unrecorded voiceover, full editing tasks, no false deadline missing)', () => {
    const text =
      'Edit a promotional travel video for WanderFrame. We have approximately 18 minutes of source footage and a written voiceover script. Target output duration is 90 seconds. Include editing, transitions, colour grading, subtitles, background music, and logo placement. Deliver vertical 9:16 and horizontal 16:9 versions in MP4 format. Optional teaser video may be needed. Voiceover recording is needed. First edited draft within 7 days. Final video delivery within 14 days. Budget is ₹12,000 preferred, up to ₹15,000 if necessary. Editable project files are not yet decided.';

    const { safe, brief, deliverables, questions } = runFullFlow({
      projectType: 'video editing',
      text,
      aiItems: [
        { item: 'Brand name', category: 'Business', status: 'Confirmed', quote: 'WanderFrame', reason: 'Explicit', kind: 'context', valueState: 'explicit' },
        { item: 'Main 90-second promotional video', category: 'Deliverables', status: 'Confirmed', quote: 'promotional travel video', reason: 'Explicit', kind: 'deliverable', valueState: 'explicit' },
        { item: 'Source footage', category: 'Assets', status: 'Confirmed', quote: 'approximately 18 minutes of source footage', reason: 'Raw footage', kind: 'asset', valueState: 'existing_asset', details: '~18 minutes' },
        { item: 'Voiceover script', category: 'Assets', status: 'Confirmed', quote: 'written voiceover script', reason: 'Existing script supplied', kind: 'asset', valueState: 'existing_asset' },
        { item: 'Target output duration', category: 'Specification', status: 'Confirmed', quote: '90 seconds', reason: 'Final runtime', kind: 'specification', valueState: 'explicit', details: '90 seconds' },
        { item: 'Video editing', category: 'Features', status: 'Confirmed', quote: 'editing', reason: 'Editing work', kind: 'feature', valueState: 'explicit' },
        { item: 'Transitions', category: 'Features', status: 'Confirmed', quote: 'transitions', reason: 'Editing work', kind: 'feature', valueState: 'explicit' },
        { item: 'Colour grading', category: 'Features', status: 'Confirmed', quote: 'colour grading', reason: 'Editing work', kind: 'feature', valueState: 'explicit' },
        { item: 'Subtitles', category: 'Features', status: 'Confirmed', quote: 'subtitles', reason: 'Editing work', kind: 'feature', valueState: 'explicit' },
        { item: 'Background music', category: 'Features', status: 'Confirmed', quote: 'background music', reason: 'Audio editing', kind: 'feature', valueState: 'explicit' },
        { item: 'Logo placement', category: 'Features', status: 'Confirmed', quote: 'logo placement', reason: 'Branding overlay', kind: 'feature', valueState: 'explicit' },
        { item: 'Vertical 9:16 video version', category: 'Deliverables', status: 'Confirmed', quote: 'vertical 9:16', reason: 'Output version', kind: 'deliverable', valueState: 'explicit' },
        { item: 'Horizontal 16:9 video version', category: 'Deliverables', status: 'Confirmed', quote: 'horizontal 16:9', reason: 'Output version', kind: 'deliverable', valueState: 'explicit' },
        { item: 'MP4 output format', category: 'Deliverables', status: 'Confirmed', quote: 'MP4 format', reason: 'Format', kind: 'output_format', valueState: 'explicit', details: 'MP4' },
        { item: 'Optional teaser video', category: 'Deliverables', status: 'Confirmed', quote: 'Optional teaser video may be needed', reason: 'Optional', kind: 'deliverable', valueState: 'conditional' },
        { item: 'Voiceover recording', category: 'Deliverables', status: 'Confirmed', quote: 'Voiceover recording is needed', reason: 'Owner not decided', kind: 'deliverable', valueState: 'explicit' },
        { item: 'Budget', category: 'Budget', status: 'Confirmed', quote: '₹12,000 preferred, up to ₹15,000 if necessary', reason: 'Preferred + max', kind: 'constraint', valueState: 'explicit', details: '₹12,000 preferred, up to ₹15,000 if necessary' },
        { item: 'Editable project files', category: 'Deliverables', status: 'Not decided', quote: 'Editable project files are not yet decided', reason: 'Undecided', kind: 'deliverable', valueState: 'undecided' },
      ],
    });

    // Source footage != output duration
    expect(field(brief, 'rawFootage').value).toContain('18 minutes');
    expect(field(brief, 'desiredDuration').value).toContain('90 seconds');
    expect(field(brief, 'desiredDuration').value).not.toContain('18 minutes');

    // Draft/final NOT contradictory AND no generic missing Deadline item!
    expect(safe.items.some((i) => i.status === 'Contradictory')).toBe(false);
    expect(safe.items.some((i) => i.item === 'Deadline' && i.status === 'Missing')).toBe(false);

    // Existing voiceover script stays existing_asset; voiceover recording MUST NOT be Confirmed!
    expect(safe.items.find((i) => i.item === 'Voiceover script').valueState).toBe('existing_asset');
    const recordingItem = safe.items.find((i) => i.item === 'Voiceover recording');
    expect(recordingItem.status).toBe('Unclear');
    expect(recordingItem.valueState).toBe('undecided');

    const confirmedDel = deliverables.filter((d) => d.group === 'confirmed').map((d) => d.name);
    const conditionalDel = deliverables.filter((d) => d.group === 'conditional').map((d) => d.name);
    for (const expected of [
      'Main 90-second promotional video',
      'Video editing',
      'Transitions',
      'Colour grading',
      'Subtitles',
      'Background music',
      'Logo placement',
      'Vertical 9:16 video version',
      'Horizontal 16:9 video version',
      'MP4 output format',
    ]) {
      expect(confirmedDel.some((n) => n.includes(expected))).toBe(true);
    }
    // Neither existing script nor unrecorded voiceover may sit in Confirmed deliverables!
    expect(confirmedDel.some((n) => /voiceover script/i.test(n))).toBe(false);
    expect(confirmedDel.some((n) => /voiceover recording/i.test(n))).toBe(false);
    expect(conditionalDel.some((n) => /Voiceover recording/i.test(n))).toBe(true);
    expect(conditionalDel.some((n) => /teaser/i.test(n))).toBe(true);
    expect(conditionalDel.some((n) => /Editable project files/i.test(n))).toBe(true);

    expect(questions.some((q) => /record the voiceover yourself/i.test(q.text))).toBe(true);
    expect(questions.some((q) => /editable source project files/i.test(q.text))).toBe(true);
    expect(questions.some((q) => /what is your target deadline/i.test(q.text))).toBe(false);
  });

  it('Test 5: QuickBite — Food Delivery Mobile Application (full role features, no redundant user types or deadline Missing)', () => {
    const text =
      'Build QuickBite food delivery mobile application for Android initially; iOS is undecided. Include customer restaurant/menu browsing, cart and ordering, order tracking, restaurant dashboard with menu/price management, order acceptance/rejection and sales, delivery-partner assignment and status updates, customer notifications, user authentication, and Google Maps integration. Accept UPI and credit cards; payment gateway undecided. Scale for 10 restaurants and 25 delivery partners. We already have the logo and colour palette; UI/UX design and screen creation are required. Optional ratings and reviews may be added later. Initial application testing within 60 days. Public launch within 75 days. Budget is ₹1,20,000 preferred, up to ₹1,50,000 if necessary. Source code handover is required. Post-launch maintenance is optional.';

    const { safe, brief, deliverables, questions } = runFullFlow({
      projectType: 'mobile app',
      text,
      aiItems: [
        { item: 'Brand name', category: 'Business', status: 'Confirmed', quote: 'QuickBite', reason: 'Explicit', kind: 'context', valueState: 'explicit' },
        { item: 'Android platform', category: 'Platform', status: 'Confirmed', quote: 'Android initially', reason: 'Explicit', kind: 'specification', valueState: 'explicit', details: 'Android' },
        { item: 'iOS platform', category: 'Platform', status: 'Not decided', quote: 'iOS is undecided', reason: 'Undecided', kind: 'decision', valueState: 'undecided' },
        { item: 'Customer restaurant/menu browsing, cart and ordering', category: 'Features', status: 'Confirmed', quote: 'customer restaurant/menu browsing, cart and ordering', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Order tracking', category: 'Features', status: 'Confirmed', quote: 'order tracking', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Restaurant dashboard (menu/price management, order acceptance/rejection, sales)', category: 'Features', status: 'Confirmed', quote: 'restaurant dashboard with menu/price management, order acceptance/rejection and sales', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Delivery-partner assignment and status updates', category: 'Features', status: 'Confirmed', quote: 'delivery-partner assignment and status updates', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Customer notifications', category: 'Features', status: 'Confirmed', quote: 'customer notifications', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'User authentication', category: 'Features', status: 'Confirmed', quote: 'user authentication', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Google Maps integration', category: 'Technical', status: 'Confirmed', quote: 'Google Maps integration', reason: 'Explicit', kind: 'feature', valueState: 'explicit' },
        { item: 'Payment methods', category: 'Features', status: 'Confirmed', quote: 'UPI and credit cards', reason: 'Confirmed capability', kind: 'feature', valueState: 'explicit', details: 'UPI and credit cards' },
        { item: 'Payment gateway', category: 'Technical', status: 'Not decided', quote: 'payment gateway undecided', reason: 'Undecided', kind: 'decision', valueState: 'undecided' },
        { item: 'Restaurant & delivery capacity', category: 'Capacity', status: 'Confirmed', quote: '10 restaurants and 25 delivery partners', reason: 'Scale spec', kind: 'specification', valueState: 'explicit', details: '10 restaurants, 25 delivery partners' },
        { item: 'Existing logo and colour palette', category: 'Assets', status: 'Confirmed', quote: 'logo and colour palette', reason: 'Existing', kind: 'asset', valueState: 'existing_asset' },
        { item: 'UI/UX design and screen creation', category: 'Content', status: 'Confirmed', quote: 'UI/UX design and screen creation are required', reason: 'Work required', kind: 'asset', valueState: 'needs_creation' },
        { item: 'Optional ratings and reviews', category: 'Features', status: 'Confirmed', quote: 'Optional ratings and reviews may be added later', reason: 'Optional', kind: 'feature', valueState: 'conditional' },
        { item: 'Budget', category: 'Budget', status: 'Confirmed', quote: '₹1,20,000 preferred, up to ₹1,50,000 if necessary', reason: 'Preferred + max', kind: 'constraint', valueState: 'explicit', details: '₹1,20,000 preferred, up to ₹1,50,000 if necessary' },
        { item: 'Source code handover', category: 'Deliverables', status: 'Confirmed', quote: 'Source code handover is required', reason: 'Final handover', kind: 'deliverable', valueState: 'explicit' },
        { item: 'Post-launch maintenance', category: 'Process', status: 'Confirmed', quote: 'Post-launch maintenance is optional', reason: 'Optional', kind: 'deliverable', valueState: 'conditional' },
      ],
    });

    // No redundant "User types: Missing" or "Deadline: Missing"!
    expect(safe.items.some((i) => i.item === 'User types' && i.status === 'Missing')).toBe(false);
    expect(safe.items.some((i) => i.item === 'Deadline' && i.status === 'Missing')).toBe(false);

    expect(field(brief, 'platforms').verificationStatus).toBe('Partial');
    expect(field(brief, 'capacityRequirements').value).not.toMatch(/authentication|login/i);
    expect(field(brief, 'customerFeatures').value).toContain('User authentication');
    expect(brief.filter((f) => f.value.includes('Restaurant dashboard'))).toHaveLength(1);
    expect(safe.items.some((i) => i.status === 'Contradictory')).toBe(false);
    expect(field(brief, 'budget').verificationStatus).toBe('Confirmed');

    const confirmedDel = deliverables.filter((d) => d.group === 'confirmed').map((d) => d.name);
    const conditionalDel = deliverables.filter((d) => d.group === 'conditional').map((d) => d.name);
    for (const expected of [
      'QuickBite — Android mobile application',
      'Customer restaurant/menu browsing, cart and ordering',
      'Order tracking',
      'Restaurant dashboard',
      'Delivery-partner assignment and status updates',
      'Customer notifications',
      'Google Maps integration',
      'UI/UX design and screen creation',
      'Source code handover',
    ]) {
      expect(confirmedDel.some((n) => n.includes(expected))).toBe(true);
    }
    expect(conditionalDel.some((n) => /ratings and reviews/i.test(n))).toBe(true);
    expect(conditionalDel.some((n) => /Post-launch maintenance/i.test(n))).toBe(true);
    expect(questions.some((q) => /preferred payment gateway/i.test(q.text))).toBe(true);
    expect(questions.some((q) => /rating and review system/i.test(q.text))).toBe(true);
    expect(questions.some((q) => /user roles|user types/i.test(q.text))).toBe(false);
  });

  it('Milestone Examples A, B, and C — never falsely marked contradictory or missing deadline', () => {
    const a = runFullFlow({
      projectType: 'website',
      text: 'First working version within 30 days. Complete website launch within 20 days.',
    });
    expect(a.safe.items.some((i) => i.status === 'Contradictory')).toBe(false);
    expect(a.safe.items.some((i) => i.item === 'Deadline' && i.status === 'Missing')).toBe(false);
    expect(a.questions.some((q) => q.topic === 'Milestone Sequence')).toBe(true);

    const b = runFullFlow({
      projectType: 'video editing',
      text: 'First edited draft within 7 days. Final video delivery within 14 days.',
    });
    expect(b.safe.items.some((i) => i.status === 'Contradictory')).toBe(false);
    expect(b.safe.items.some((i) => i.item === 'Deadline' && i.status === 'Missing')).toBe(false);

    const c = runFullFlow({
      projectType: 'mobile app',
      text: 'Initial application testing within 60 days. Public launch within 75 days.',
    });
    expect(c.safe.items.some((i) => i.status === 'Contradictory')).toBe(false);
    expect(c.safe.items.some((i) => i.item === 'Deadline' && i.status === 'Missing')).toBe(false);
  });
});
