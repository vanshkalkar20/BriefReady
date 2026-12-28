import { describe, it, expect } from 'vitest';
import {
  normalizeForQuoteCheck,
  isQuoteInText,
  verifyQuotes,
  convertRejectedToMissing,
} from '../src/utils/quoteVerifier.js';

describe('quoteVerifier', () => {
  describe('normalizeForQuoteCheck', () => {
    it('lowercases text and collapses whitespace only', () => {
      expect(normalizeForQuoteCheck('  Build   a\nModern\tWebsite!  ')).toBe(
        'build a modern website!',
      );
    });

    it('preserves punctuation (does not strip it)', () => {
      expect(normalizeForQuoteCheck('website, please.')).toBe('website, please.');
    });

    it('handles non-string inputs safely', () => {
      expect(normalizeForQuoteCheck(null)).toBe('');
      expect(normalizeForQuoteCheck(undefined)).toBe('');
    });
  });

  describe('isQuoteInText', () => {
    const source = 'Build a   modern\nwebsite quickly, please.';

    it('matches exact quote ignoring letter case and whitespace differences', () => {
      expect(isQuoteInText('build a modern website', source)).toBe(true);
      expect(isQuoteInText('MODERN WEBSITE', source)).toBe(true);
      expect(isQuoteInText('quickly, please.', source)).toBe(true);
    });

    it('rejects paraphrased or fabricated quotes (no fuzzy matching)', () => {
      expect(isQuoteInText('create a contemporary site', source)).toBe(false);
      expect(isQuoteInText('five pages', source)).toBe(false);
      expect(isQuoteInText('contact form', source)).toBe(false);
    });

    it('rejects punctuation mismatches because only case and whitespace are normalised', () => {
      expect(isQuoteInText('quickly please', source)).toBe(false);
    });

    it('rejects empty or non-string quotes', () => {
      expect(isQuoteInText('', source)).toBe(false);
      expect(isQuoteInText('   ', source)).toBe(false);
      expect(isQuoteInText(null, source)).toBe(false);
    });
  });

  describe('verifyQuotes', () => {
    const source = 'I need a professional logo for my startup.';

    it('keeps verified Confirmed/Unclear items and passes Missing items through with null quote', () => {
      const items = [
        { item: 'Project type', category: 'Scope', status: 'Confirmed', quote: 'logo', reason: 'Explicit' },
        { item: 'Style', category: 'Design', status: 'Unclear', quote: 'PROFESSIONAL', reason: 'Subjective' },
        { item: 'Deadline', category: 'Timeline', status: 'Missing', quote: null, reason: 'Not given' },
      ];

      const res = verifyQuotes(items, source);
      expect(res.allVerified).toBe(true);
      expect(res.verifiedItems).toHaveLength(3);
      expect(res.rejectedItems).toHaveLength(0);
      expect(res.verifiedItems[0].quoteVerified).toBe(true);
      expect(res.verifiedItems[2].quote).toBeNull();
    });

    it('rejects items with fabricated quotes', () => {
      const items = [
        { item: 'Project type', category: 'Scope', status: 'Confirmed', quote: 'logo', reason: 'Explicit' },
        { item: 'File formats', category: 'Deliverables', status: 'Confirmed', quote: 'SVG and PNG', reason: 'Invented' },
      ];

      const res = verifyQuotes(items, source);
      expect(res.allVerified).toBe(false);
      expect(res.verifiedItems).toHaveLength(1);
      expect(res.rejectedItems).toHaveLength(1);
      expect(res.rejectedItems[0].item).toBe('File formats');
    });

    it('rejects Confirmed items with missing/null quotes', () => {
      const items = [
        { item: 'Deadline', category: 'Timeline', status: 'Confirmed', quote: null, reason: 'Bad AI' },
      ];

      const res = verifyQuotes(items, source);
      expect(res.allVerified).toBe(false);
      expect(res.rejectedItems).toHaveLength(1);
    });

    it('handles empty or masked quotes accurately', () => {
      const masked = 'Email me at [email] about a website.';
      const res = verifyQuotes(
        [{ item: 'Contact method', category: 'Process', status: 'Confirmed', quote: '[email]', reason: 'Masked email' }],
        masked,
      );
      expect(res.allVerified).toBe(true);
    });
  });

  describe('convertRejectedToMissing', () => {
    it('downgrades rejected items to Missing with null quote and warning metadata', () => {
      const converted = convertRejectedToMissing([
        { item: 'Payment gateway', category: 'Features', status: 'Confirmed', quote: 'Stripe', reason: 'Hallucinated' },
      ]);

      expect(converted).toHaveLength(1);
      expect(converted[0]).toMatchObject({
        item: 'Payment gateway',
        category: 'Features',
        status: 'Missing',
        quote: null,
        origin: 'excluded-fallback',
        verificationExcluded: true,
        rejectedQuote: 'Stripe',
      });
    });

    it('returns an empty array for empty inputs', () => {
      expect(convertRejectedToMissing([])).toEqual([]);
      expect(convertRejectedToMissing(null)).toEqual([]);
    });
  });
});
