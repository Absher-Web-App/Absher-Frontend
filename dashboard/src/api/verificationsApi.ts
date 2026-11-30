import { apiClient } from './client'
import type {
  ListProviderVerificationsData,
  PaginatedProviderVerificationsResponse,
  ProviderVerificationItemResponse,
  ReviewProviderVerificationRequest,
} from './types'

export const ADMIN_VERIFICATIONS_QUERY_KEY = ['admin', 'verifications'] as const

/** Query parameters accepted by GET /admin/verifications (taken from the generated contract). */
export type AdminVerificationsQuery = NonNullable<ListProviderVerificationsData['query']>

/** GET /admin/verifications: offset pagination `{ data, total, page, limit }`. */
export async function listProviderVerifications(
  query: AdminVerificationsQuery,
): Promise<PaginatedProviderVerificationsResponse> {
  const { data } = await apiClient.get<PaginatedProviderVerificationsResponse>('/admin/verifications', {
    params: query,
  })
  return data
}

/**
 * GET /admin/verifications/{userId}/document. The image is private (needs the Bearer token),
 * so it is fetched as a Blob; a plain <img src> would fail with 401.
 */
export async function getVerificationDocument(userId: string): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(`/admin/verifications/${encodeURIComponent(userId)}/document`, {
    responseType: 'blob',
  })
  return data
}

/** PATCH /admin/verifications/{userId}. `reason` is required (min 3 chars) when status is `rejected`. */
export async function reviewProviderVerification(
  userId: string,
  body: ReviewProviderVerificationRequest,
): Promise<ProviderVerificationItemResponse> {
  const { data } = await apiClient.patch<ProviderVerificationItemResponse>(
    `/admin/verifications/${encodeURIComponent(userId)}`,
    body,
  )
  return data
}
