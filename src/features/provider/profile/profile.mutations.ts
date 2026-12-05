import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { ApiError } from '../../../shared/api/apiError'
import { isConflict } from '../../../shared/api/isConflict'
import { pick } from '../../../shared/i18n/i18n'
import { assertProviderAccount, providerRequestGuard } from '../providerSession'
import { submitProviderVerification, updateProviderProfile } from './profile.api'
import { ownProfileKey } from './profile.queries'
import type { ProfileUpdate } from './profile.schema'
import type { OwnProviderProfile } from './profile.types'

/** Keep the upload file and the write result out of the mutation cache. */
export async function uploadVerificationForProfile(
  cache: QueryClient, accountId: string, profileId: string, file: File, signal: AbortSignal,
) {
  const checkSession = providerRequestGuard(accountId)
  const queryKey = ownProfileKey(accountId, profileId)
  try {
    const profile = await submitProviderVerification(accountId, file, signal)
    await cache.cancelQueries({ queryKey, exact: true })
    signal.throwIfAborted()
    checkSession()
    // A bio update or profile refresh may have completed during the upload.
    cache.setQueryData<OwnProviderProfile>(queryKey, current =>
      current ? { ...current, verification: profile.verification } : profile)
  } catch (error) {
    if (isConflict(error)) {
      signal.throwIfAborted()
      checkSession()
      await cache.invalidateQueries({ queryKey, exact: true })
    }
    throw error
  }
}

export function describeVerificationUploadError(error: unknown): string {
  if (error instanceof ApiError) {
    const { details } = error
    if (details.kind === 'network') return pick('تعذّر الوصول إلى الخادم. أعد تحميل ملفك للتحقق من الرفع قبل المحاولة مجددًا.', 'Could not reach the server. Reload your profile to check the upload before trying again.')
    if (details.kind === 'timeout') return pick('انتهت مهلة الرفع. أعد تحميل ملفك للتحقق من الرفع قبل المحاولة مجددًا.', 'The upload timed out. Reload your profile to check the upload before trying again.')
    if (details.kind === 'http') {
      switch (details.status) {
        case 400: return pick('اختر صورة صالحة بصيغة JPEG أو PNG أو WebP.', 'Choose a valid JPEG, PNG, or WebP image.')
        case 401: return pick('تعذّر تفويض الرفع بجلستك الحالية. أعد تحميل ملفك أو سجّل الدخول مجددًا.', 'Your session could not authorize the upload. Reload your profile or sign in again.')
        case 403: return pick('لا تملك صلاحية رفع صورة هوية لهذا الملف.', 'You do not have permission to upload an ID photo for this profile.')
        case 404: return pick('تعذّر العثور على ملفك كمزوّد خدمة.', 'Your provider profile could not be found.')
        case 409: return pick('تم التحقق من هويتك مسبقًا.', 'Your identity has already been verified.')
        case 413: return pick('اختر صورة لا يتجاوز حجمها 5 ميغابايت.', 'Choose an image up to 5 MB.')
        case 429: return pick('محاولات رفع كثيرة. حاول مجددًا بعد قليل.', 'Too many upload attempts. Try again shortly.')
      }
    }
  }
  return pick('تعذّر تأكيد الرفع. أعد تحميل ملفك قبل المحاولة مجددًا.', 'The upload could not be confirmed. Reload your profile before trying again.')
}

export function updateProfileOptions(cache: QueryClient, accountId: string, profileId: string) {
  return {
    mutationFn: (input: ProfileUpdate) => updateProviderProfile(accountId, input),
    retry: false as const,
    onSettled: async () => {
      // A late response from an old account must not refill cleared query caches.
      try { assertProviderAccount(accountId) } catch { return }
      await Promise.all([
        cache.invalidateQueries({ queryKey: ownProfileKey(accountId, profileId), exact: true }),
        cache.invalidateQueries({ queryKey: queryKeys.providerProfile(profileId), exact: true }),
      ])
    },
  }
}

export function useUpdateProviderProfile(accountId: string, profileId: string) {
  return useMutation(updateProfileOptions(useQueryClient(), accountId, profileId))
}
