import { describe, it, expect } from 'vitest';
import {
  DEFAULT_VAGUE_TERMS,
  detectVagueTerms,
  applyVagueWordCheck,
} from '../src/utils/vagueWordDetector.js';

describe('vagueWordDetector', () => {
  it('includes all required vague terms in the default extendable list', () => {
    const terms = DEFAULT_VAGUE_TERMS.map((t) => t.term.toLowerCase());
    for (const required of [
      'modern',
      'simple',
      'asap',
      'quickly',
      'user-friendly',
      'etc.',
      'clean',
      'nice',
      'professional',
      'soon',
      'good',
      'attractive',
      'fast',
      'easy',
      'high-quality',
    ]) {
      expect(terms).toContain(required);
    }
  });

  it('detects multiple vague words and preserves exact original casing', () => {
    const text = 'Build a Modern, Clean, user-friendly website ASAP, etc.';
    const detected = detectVagueTerms(text);
    const quotes = detected.map((d) => d.quote);

    expect(quotes).toContain('Modern');
    expect(quotes).toContain('Clean');
    expect(quotes).toContain('user-friendly');
    expect(quotes).toContain('ASAP');
    expect(quotes).toContain('etc.');
    expect(detected.every((d) => d.status === 'Unclear')).toBe(true);
    expect(detected.every((d) => d.origin === 'vague-detector')).toBe(true);
  });

  it('does not falsely match vague terms inside longer words', () => {
    const text = 'Build a breakfast booking platform with easy cleanup options sooner.';
    const detected = detectVagueTerms(text);
    const quotes = detected.map((d) => d.quote.toLowerCase());

    expect(quotes).toContain('easy');
    expect(quotes).not.toContain('fast'); // inside "breakfast"
    expect(quotes).not.toContain('clean'); // inside "cleanup"
    expect(quotes).not.toContain('soon'); // inside "sooner"
  });

  it('does not duplicate vague words already flagged as Unclear by Gemini', () => {
    const text = 'Build a modern website quickly.';
    const aiItems = [
      { item: 'Project type', category: 'Scope', status: 'Confirmed', quote: 'website', reason: 'Explicit' },
      { item: 'Design style', category: 'Design', status: 'Unclear', quote: 'modern', reason: 'Subjective' },
    ];

    const merged = applyVagueWordCheck(aiItems, text);
    const modernItems = merged.filter((i) => i.quote?.toLowerCase().includes('modern'));
    const quicklyItems = merged.filter((i) => i.quote?.toLowerCase().includes('quickly'));

    expect(modernItems).toHaveLength(1);
    expect(quicklyItems).toHaveLength(1);
    expect(quicklyItems[0].status).toBe('Unclear');
    expect(quicklyItems[0].origin).toBe('vague-detector');
  });

  it('downgrades a lone vague word wrongly marked Confirmed by the AI to Unclear', () => {
    const text = 'Need a professional logo.';
    const aiItems = [
      { item: 'Logo style', category: 'Design', status: 'Confirmed', quote: 'professional', reason: 'AI error' },
    ];

    const merged = applyVagueWordCheck(aiItems, text);
    expect(merged).toHaveLength(1);
    expect(merged[0].status).toBe('Unclear');
    expect(merged[0].flaggedByVagueDetector).toBe(true);
  });

  it('supports extending the vague-word list with custom terms', () => {
    const customList = [
      ...DEFAULT_VAGUE_TERMS,
      { term: 'scalable', item: 'Scalability ("scalable")', category: 'Technical', reason: 'No traffic target given.' },
    ];
    const detected = detectVagueTerms('Build a scalable web app.', customList);
    expect(detected.some((d) => d.quote === 'scalable')).toBe(true);
  });

  it('handles empty or non-string inputs safely', () => {
    expect(detectVagueTerms('')).toEqual([]);
    expect(detectVagueTerms(null)).toEqual([]);
  });
});
