import { z } from 'zod';

export const PROJECT_TYPES = [
  'website',
  'logo design',
  'video editing',
  'mobile app',
  'branding',
  'content writing',
  'unknown',
];

export const ITEM_STATUSES = ['Confirmed', 'Unclear', 'Missing'];

/**
 * Schema for a single requirement item returned by the AI extraction step.
 * Enforces:
 * - Confirmed and Unclear items MUST have a non-empty quote.
 * - Missing items MUST have quote === null.
 */
export const requirementItemSchema = z
  .object({
    item: z.string().trim().min(1, 'Requirement name is required.').max(120),
    category: z.string().trim().min(1, 'Category is required.').max(60),
    status: z.enum(ITEM_STATUSES),
    quote: z.string().trim().min(1).max(1000).nullable(),
    reason: z.string().trim().min(1, 'Reason is required.').max(300),
  })
  .superRefine((data, ctx) => {
    if ((data.status === 'Confirmed' || data.status === 'Unclear') && !data.quote) {
      ctx.addIssue({
        code: 'custom',
        path: ['quote'],
        message: `Items with status "${data.status}" must include a non-empty exact quote.`,
      });
    }
    if (data.status === 'Missing' && data.quote !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['quote'],
        message: 'Items with status "Missing" must have quote set to null.',
      });
    }
  });

/**
 * Schema for the complete structured JSON response from the AI provider.
 */
export const aiAnalysisSchema = z.object({
  projectType: z.enum(PROJECT_TYPES),
  items: z.array(requirementItemSchema).min(1, 'At least one requirement item is required.').max(60),
});

/**
 * Standard JSON Schema passed to Gemini's responseJsonSchema config so the model
 * is structurally guided to return JSON matching aiAnalysisSchema.
 */
export const geminiResponseJsonSchema = {
  type: 'object',
  properties: {
    projectType: {
      type: 'string',
      enum: PROJECT_TYPES,
      description: 'Detected type of project requested by the client.',
    },
    items: {
      type: 'array',
      description:
        'Extracted requirements labelled Confirmed, Unclear, or Missing with exact quotes when present.',
      items: {
        type: 'object',
        properties: {
          item: {
            type: 'string',
            description: 'Short requirement name (e.g., Project type, Design style, Deadline).',
          },
          category: {
            type: 'string',
            description:
              'Category such as Scope, Design, Timeline, Features, Content, Deliverables, Platform, Technical, or Process.',
          },
          status: {
            type: 'string',
            enum: ITEM_STATUSES,
            description: 'Confirmed, Unclear, or Missing.',
          },
          quote: {
            type: ['string', 'null'],
            description:
              'Exact substring quote copied verbatim from the client request for Confirmed/Unclear items, or null for Missing items.',
          },
          reason: {
            type: 'string',
            description: 'Concise plain-English explanation of why this status was assigned.',
          },
        },
        required: ['item', 'category', 'status', 'quote', 'reason'],
        additionalProperties: false,
      },
    },
  },
  required: ['projectType', 'items'],
  additionalProperties: false,
};

/**
 * Formats Zod validation issues into a compact string for retry feedback.
 */
export function formatZodErrors(zodError) {
  return zodError.issues
    .slice(0, 10)
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `- ${path}: ${issue.message}`;
    })
    .join('\n');
}
