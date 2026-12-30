import { verifyQuotes, convertRejectedToMissing } from './quoteVerifier.js';
import { applyVagueWordCheck } from './vagueWordDetector.js';
import {
  separateSecurityNotices,
  applySemanticClassification,
} from './semanticClassifier.js';
import { applyDecisionChecklist } from './decisionChecklist.js';

/**
 * Deduplicates:
 * - Missing items with the same normalised requirement name.
 * - Exact duplicate non-Missing items sharing the same status, name, quote, and conflictingQuote.
 */
function deduplicateItems(items) {
  const seenMissing = new Set();
  const seenActive = new Set();
  const output = [];

  for (const entry of items) {
    if (entry.status === 'Missing') {
      const key = entry.item.trim().toLowerCase();
      if (seenMissing.has(key)) continue;
      seenMissing.add(key);
    } else {
      const activeKey = `${entry.status}::${entry.item.trim().toLowerCase()}::${(entry.quote || '').trim().toLowerCase()}::${(entry.conflictingQuote || '').trim().toLowerCase()}`;
      if (seenActive.has(activeKey)) continue;
      seenActive.add(activeKey);
    }
    output.push(entry);
  }

  return output;
}

/**
 * Runs the full deterministic safety pipeline on a Zod-validated AI extraction:
 * 1. Separates embedded prompt-injection instructions into securityNotices.
 * 2. Verifies every non-Missing quote literally exists in the masked text.
 * 3. Converts any still-rejected items to Missing with visible warnings.
 * 4. Runs the independent vague-word detector.
 * 5. Applies semantic classification (Not decided, Contradictory, kinds, valueStates).
 * 6. Applies the project-type decision checklist.
 * 7. Deduplicates Missing entries and assigns stable IDs.
 */
export function runDeterministicSafetyChecks({
  projectType,
  aiItems,
  securityNotices: aiSecurityNotices = [],
  maskedText,
  schemaRetried = false,
  quoteRetried = false,
}) {
  // 1. Isolate prompt-injection instructions out of project requirements
  const { cleanItems, securityNotices } = separateSecurityNotices({
    items: aiItems,
    securityNotices: aiSecurityNotices,
    sourceText: maskedText,
  });

  // 2. Verify quotes strictly (normalising case & whitespace only)
  const verification = verifyQuotes(cleanItems, maskedText);
  const excludedFallbacks = convertRejectedToMissing(verification.rejectedItems);
  const warnings = [];

  if (verification.rejectedItems.length > 0) {
    const names = verification.rejectedItems.map((entry) => `"${entry.item}"`).join(', ');
    warnings.push(
      `${verification.rejectedItems.length} AI-generated item${verification.rejectedItems.length === 1 ? '' : 's'} (${names}) could not be verified against an exact quote in your request and ${verification.rejectedItems.length === 1 ? 'was' : 'were'} downgraded to Missing.`,
    );
  }

  // Only keep verified security notices too
  const verifiedNotices = securityNotices.filter((notice) => {
    if (!notice?.quote) return false;
    const check = verifyQuotes(
      [{ item: 'Security notice', category: 'Security', status: 'Unclear', quote: notice.quote, reason: notice.reason }],
      maskedText,
    );
    return check.allVerified;
  });

  // 3. Independent vague-word check (skips all occurrences of verified security-notice text)
  let textForVagueCheck = maskedText || '';
  for (const notice of verifiedNotices) {
    textForVagueCheck = textForVagueCheck.split(notice.quote).join(' ');
  }
  const afterVerification = [...verification.verifiedItems, ...excludedFallbacks];
  const afterVagueCheck = applyVagueWordCheck(afterVerification, textForVagueCheck);

  // 4. Explicit states (Not decided, Contradictory, conditional, existing_asset, needs_creation)
  const afterSemantic = applySemanticClassification(afterVagueCheck, textForVagueCheck);

  // 5. Project-type decision checklist
  const afterChecklist = applyDecisionChecklist(afterSemantic, projectType);

  // 6. Deduplicate & assign stable IDs
  const finalItems = deduplicateItems(afterChecklist).map((entry, idx) => ({
    ...entry,
    id: `req-${idx + 1}`,
    origin: entry.origin || 'ai',
  }));

  return {
    projectType: projectType || 'unknown',
    items: finalItems,
    securityNotices: verifiedNotices,
    validation: {
      schemaRetried,
      quoteRetried,
      excludedItems: verification.rejectedItems.map((entry) => ({
        item: entry.item,
        quote: entry.quote || null,
        originalStatus: entry.status,
      })),
      warnings,
    },
  };
}
