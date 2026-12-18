import { z } from 'zod'
import { APPOINTMENT_REASONS } from '../types'

const STANDARD_REASONS = new Set<string>(APPOINTMENT_REASONS)

/**
 * Shared zod schema for the admin multi-treatment picker.
 * Blocks the literal "Other" placeholder so a custom name is always typed
 * before the form can be submitted.
 */
export const treatmentsSchema = z
  .array(z.string())
  .min(1, 'Select at least one treatment')
  .refine((arr) => !arr.includes('Other'), {
    message: "Type the custom treatment name next to 'Other'.",
  })

/**
 * Map a treatments list to a single backend-valid `reason` value.
 * Free-text ("Other") entries are represented as "Other" in the reason
 * column; the full list (including custom names) travels in `treatments`.
 */
export function primaryReasonFor(treatments: string[], fallback?: string): string {
  const standard = treatments.find((t) => STANDARD_REASONS.has(t))
  if (standard) return standard
  if (fallback && STANDARD_REASONS.has(fallback)) return fallback
  return 'Other'
}

/** Display label for an appointment's treatment(s). */
export function treatmentLabel(a: { treatments?: string[] | null; reason: string }): string {
  return a.treatments && a.treatments.length > 0 ? a.treatments.join(', ') : a.reason
}
