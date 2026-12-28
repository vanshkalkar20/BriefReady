import { describe, it, expect } from 'vitest';
import {
  COMMON_DECISIONS,
  getChecklistForProjectType,
  applyDecisionChecklist,
} from '../src/utils/decisionChecklist.js';

describe('decisionChecklist', () => {
  it('returns only common decisions for unknown project types', () => {
    const checklist = getChecklistForProjectType('unknown');
    expect(checklist.map((d) => d.key)).toEqual(COMMON_DECISIONS.map((d) => d.key));
  });

  it('falls back to common decisions for unrecognized project type strings', () => {
    const checklist = getChecklistForProjectType('rocket ship');
    expect(checklist.map((d) => d.key)).toEqual(COMMON_DECISIONS.map((d) => d.key));
  });

  it('combines common and website decisions without duplicates', () => {
    const checklist = getChecklistForProjectType('website');
    const items = checklist.map((d) => d.item);
    expect(items).toContain('Deadline');
    expect(items).toContain('Definition of done');
    expect(items).toContain('Number of pages');
    expect(items).toContain('Platform or technology');
    expect(items).toContain('Required features');
    expect(items).toContain('Hosting/domain responsibilities');
  });

  it('deduplicates shared decisions like "Number of revisions" for video editing', () => {
    const checklist = getChecklistForProjectType('video editing');
    const revisionEntries = checklist.filter((d) => d.key === 'number_of_revisions');
    expect(revisionEntries).toHaveLength(1);
  });

  it('does NOT treat "Build an e-commerce website." as confirming pages, features, or platform', () => {
    const aiItems = [
      { item: 'Project type', category: 'Scope', status: 'Confirmed', quote: 'e-commerce website', reason: 'Explicit' },
    ];

    const updated = applyDecisionChecklist(aiItems, 'website');
    const missingNames = updated.filter((i) => i.status === 'Missing').map((i) => i.item);

    expect(missingNames).toContain('Scope');
    expect(missingNames).toContain('Deadline');
    expect(missingNames).toContain('Number of pages');
    expect(missingNames).toContain('Platform or technology');
    expect(missingNames).toContain('Required features');
    expect(missingNames).toContain('Who provides content');
    expect(missingNames).toContain('Definition of done');
    expect(missingNames).toContain('Number of revisions');
    expect(missingNames).toContain('Hosting/domain responsibilities');

    // No newly added checklist item may ever be Confirmed or carry a quote
    const added = updated.filter((i) => i.origin === 'checklist');
    expect(added.every((i) => i.status === 'Missing' && i.quote === null)).toBe(true);
  });

  it('avoids adding duplicate Missing items when Gemini already listed a decision', () => {
    const aiItems = [
      { item: 'Project type', category: 'Scope', status: 'Confirmed', quote: 'logo', reason: 'Explicit' },
      { item: 'Deadline', category: 'Timeline', status: 'Missing', quote: null, reason: 'Not mentioned' },
      { item: 'Number of variations', category: 'Deliverables', status: 'Missing', quote: null, reason: 'Not mentioned' },
    ];

    const updated = applyDecisionChecklist(aiItems, 'logo design');
    const deadlines = updated.filter((i) => i.item.toLowerCase() === 'deadline');
    const variations = updated.filter((i) => i.item.toLowerCase() === 'number of variations');

    expect(deadlines).toHaveLength(1);
    expect(variations).toHaveLength(1);
  });

  it('covers mobile app, branding, and content writing checklists', () => {
    expect(getChecklistForProjectType('mobile app').map((d) => d.item)).toContain('Target platform');
    expect(getChecklistForProjectType('branding').map((d) => d.item)).toContain('Typography');
    expect(getChecklistForProjectType('content writing').map((d) => d.item)).toContain('Word count');
  });
});
