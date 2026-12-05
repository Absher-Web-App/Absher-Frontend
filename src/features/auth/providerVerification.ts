import { appConfig } from '../../app/config'
import { ApiError } from '../../shared/api/apiError'
import { gatewayRequest } from '../../shared/api/httpClient'
import { pick } from '../../shared/i18n/i18n'

/** Limits from POST /providers/me/verification: one JPEG, PNG or WebP image up to 5MB. */
export const idImageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const
export const maxIdImageBytes = 5 * 1024 * 1024

export function validateIdImage(file: File | null | undefined): string | undefined {
  if (!file || file.size === 0) return pick('أرفق صورة الهوية.', 'Attach a photo of your ID.')
  if (!(idImageTypes as readonly string[]).includes(file.type)) return pick('يجب أن تكون الصورة بصيغة JPG أو PNG أو WebP.', 'The image must be a JPG, PNG or WebP file.')
  if (file.size > maxIdImageBytes) return pick('يجب ألا يتجاوز حجم الصورة 5 ميغابايت.', 'The image must be 5 MB or smaller.')
}

/**
 * Uploads the ID photo for admin review. The endpoint requires a provider session, so
 * registration calls it with the access token from the first login, before the app
 * adopts that session.
 */
export async function submitProviderVerification(file: File, accessToken: string | null): Promise<void> {
  const invalid = validateIdImage(file)
  if (invalid) throw new ApiError(invalid, { kind: 'http', status: 400, body: undefined, retryAfter: null })
  if (import.meta.env.DEV && appConfig.useMockApi) return

  if (!accessToken) {
    throw new ApiError('A provider session is required.', { kind: 'http', status: 401, body: undefined, retryAfter: null })
  }
  const form = new FormData()
  form.append('file', file)
  await gatewayRequest('/providers/me/verification', {
    method: 'POST',
    form,
    headers: { Authorization: `Bearer ${accessToken}` },
    response: 'empty',
  })
}
