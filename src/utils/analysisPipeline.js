import { verifyQuotes, convertRejectedToMissing } from './quoteVerifier.js';
import { applyVagueWordCheck } from './vagueWordDetector.js';
import { applyDecisionChecklist } from './decisionChecklist.js';

/**
 * Deduplicates Missing items with the same normalised requirement name.
 */
function deduplicateItems(items) {
  const seenMissing = new Set();
  const output = [];

  for (const entry of items) {
    if (entry.status === 'Missing') {
      const key = entry.item.trim().toLowerCase();
      if (seenMissing.has(key)) continue;
      seenMissing.add(key);
    }
    output.push(entry);
  }

  return output;
}

/**
 * Runs the full deterministic safety pipeline on a Zod-validated AI extraction:
 * 1. Verifies every Confirmed/Unclear quote literally exists in the masked text.
 * 2. Converts any still-rejected items to Missing with visible warnings.
 * 3. Runs the independent vague-word detector.
 * 4. Applies the project-type decision checklist.
 * 5. Assigns stable IDs and returns transparent validation metadata.
 */
export function runDeterministicSafetyChecks({
  projectType,
  aiItems,
  maskedText,
  schemaRetried = false,
  quoteRetried = false,
}) {
  const verification = verifyQuotes(aiItems, maskedText);
  const excludedFallbacks = convertRejectedToMissing(verification.rejectedItems);
  const warnings = [];

  if (verification.rejectedItems.length > 0) {
    const names = verification.rejectedItems.map((entry) => `"${entry.item}"`).join(', ');
    warnings.push(
      `${verification.rejectedItems.length} AI-generated item${verification.rejectedItems.length === 1 ? '' : 's'} (${names}) could not be verified against an exact quote in your request and ${verification.rejectedItems.length === 1 ? 'was' : 'were'} downgraded to Missing.`,
    );
  }

  const afterVerification = [...verification.verifiedItems, ...excludedFallbacks];
  const afterVagueCheck = applyVagueWordCheck(afterVerification, maskedText);
  const afterChecklist = applyDecisionChecklist(afterVagueCheck, projectType);
  const finalItems = deduplicateItems(afterChecklist).map((entry, idx) => ({
    ...entry,
    id: `req-${idx + 1}`,
    origin: entry.origin || 'ai',
  }));

  return {
    projectType: projectType || 'unknown',
    items: finalItems,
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
