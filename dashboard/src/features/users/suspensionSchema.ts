import { z } from 'zod'

/** Maximum length of `reason` in SuspendUserRequest. */
export const SUSPENSION_REASON_MAX_LENGTH = 300

/**
 * Messages are translation keys, resolved with t() where they are rendered (same convention as loginSchema).
 * The reason is optional: an empty string is valid, and the value is trimmed before it is submitted.
 */
export const suspensionSchema = z.object({
  reason: z.string().trim().max(SUSPENSION_REASON_MAX_LENGTH, 'suspension.reasonTooLong'),
})

export type SuspensionFormValues = z.infer<typeof suspensionSchema>