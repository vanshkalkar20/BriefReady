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

  const confirmed = deliverables.filter((d) => d.source !== 'manual' && d.group === 'confirmed');
  const conditional = deliverables.filter((d) => d.source !== 'manual' && d.group === 'conditional');
  const discuss = deliverables.filter(
    (d) => d.source !== 'manual' && (d.group === 'discuss' || (!d.group && d.status !== 'Confirmed')),
  );
  const manual = deliverables.filter((d) => d.source === 'manual');

  if (confirmed.length > 0) {
    lines.push('Confirmed Deliverables:');
    for (const item of confirmed) {
      const mark = item.checked ? '[x]' : '[ ]';
      const editedTag = item.userEdited ? ' [Edited manually]' : '';
      lines.push(`${mark} ${item.name}${editedTag}`);
    }
    lines.push('');
  }

  if (conditional.length > 0) {
    lines.push('Conditional / Unclear Deliverables:');
    for (const item of conditional) {
      const mark = item.checked ? '[x]' : '[ ]';
      const editedTag = item.userEdited ? ' [Edited manually]' : '';
      lines.push(`${mark} ${item.name}${editedTag}`);
    }
    lines.push('');
  }

  if (discuss.length > 0) {
    lines.push('Items to Be Discussed (Not Deliverables):');
    for (const item of discuss) {
      const mark = item.checked ? '[x]' : '[ ]';
      const editedTag = item.userEdited ? ' [Edited manually]' : '';
      lines.push(`${mark} ${item.name}${editedTag}`);
    }
    lines.push('');
  }

  if (manual.length > 0) {
    lines.push('Manually Added Items (Not Quote-Verified):');
    for (const item of manual) {
      const mark = item.checked ? '[x]' : '[ ]';
      lines.push(`${mark} ${item.name}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

export function formatQuestionsForCopy(questions = []) {
  const nonEmpty = questions.map((q) => q.text.trim()).filter(Boolean);
  const lines = ['Clarification Questions Before We Begin:', ''];
  nonEmpty.forEach((text, idx) => {
    lines.push(`${idx + 1}. ${text}`);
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
