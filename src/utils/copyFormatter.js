/**
 * Formats BriefReady outputs as clean plain text suitable for WhatsApp and email.
 */

export function formatBriefForCopy(briefFields = [], deliverables = []) {
  const lines = [
    'DRAFT PROJECT BRIEF – REVIEW BEFORE SENDING',
    '===========================================',
    '',
  ];

  for (const field of briefFields) {
    const editedTag = field.userEdited ? ' [Edited manually]' : '';
    lines.push(`${field.label}${editedTag}:`);
    lines.push(field.value.trim() || 'To be confirmed.');
    lines.push('');
  }

  const verifiedDeliverables = deliverables.filter((d) => d.source !== 'manual');
  const manualDeliverables = deliverables.filter((d) => d.source === 'manual');

  if (verifiedDeliverables.length > 0) {
    lines.push('Deliverables Checklist (From Review):');
    for (const item of verifiedDeliverables) {
      const mark = item.checked ? '[x]' : '[ ]';
      const editedTag = item.userEdited ? ' [Edited manually]' : '';
      lines.push(`${mark} ${item.name}${editedTag}`);
    }
    lines.push('');
  }

  if (manualDeliverables.length > 0) {
    lines.push('Manually Added Deliverables (Not Quote-Verified):');
    for (const item of manualDeliverables) {
      const mark = item.checked ? '[x]' : '[ ]';
      lines.push(`${mark} ${item.name}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

export function formatQuestionsForCopy(questions = []) {
  const lines = [
    'Clarification Questions Before We Begin:',
    '',
  ];

  questions.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.text.trim()}`);
  });

  return lines.join('\n').trim();
}

export function formatAllForCopy(briefFields = [], deliverables = [], questions = []) {
  return [
    formatBriefForCopy(briefFields, deliverables),
    '',
    '-------------------------------------------',
    '',
    formatQuestionsForCopy(questions),
  ].join('\n');
}
