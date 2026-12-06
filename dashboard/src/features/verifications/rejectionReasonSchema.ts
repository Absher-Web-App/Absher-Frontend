import { z } from 'zod'

export const REASON_MIN_LENGTH = 3
export const REASON_MAX_LENGTH = 300

/**
 * Messages are translation keys, resolved with t() where they are rendered (same convention as loginSchema).
 * The reason is trimmed first, so the length limits apply to the text that is actually submitted.
 */
export const rejectionReasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(REASON_MIN_LENGTH, 'verifications.dialog.reasonInvalid')
    .max(REASON_MAX_LENGTH, 'verifications.dialog.reasonInvalid'),
})

export type RejectionReasonFormValues = z.infer<typeof rejectionReasonSchema>