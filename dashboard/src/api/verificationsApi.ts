import { apiClient } from './client'
import type {
  ListProviderVerificationsData,
  PaginatedProviderVerificationsResponse,
  ProviderVerificationItemResponse,
  ReviewProviderVerificationRequest,
} from './types'
import { realOrMock } from './fallback'
import { mockListVerifications, mockReviewVerification, mockVerificationDocument } from './mocks/dashboardMockStore'

export const ADMIN_VERIFICATIONS_QUERY_KEY = ['admin', 'verifications'] as const

/** Query parameters accepted by GET /admin/verifications (taken from the generated contract). */
export type AdminVerificationsQuery = NonNullable<ListProviderVerificationsData['query']>

/** GET /admin/verifications: offset pagination `{ data, total, page, limit }`. */
export async function listProviderVerifications(
  query: AdminVerificationsQuery,
): Promise<PaginatedProviderVerificationsResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.get<PaginatedProviderVerificationsResponse>('/admin/verifications', {
        params: query,
        timeout: 8000,
      })
      return data
    },
    () => mockListVerifications(query),
    { fallbackOn404: true },
  )
}

/** GET /admin/verifications/{userId}/document. */
export async function getVerificationDocument(userId: string): Promise<Blob> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.get<Blob>(`/admin/verifications/${encodeURIComponent(userId)}/document`, {
        responseType: 'blob',
        timeout: 8000,
      })
      return data
    },
    mockVerificationDocument,
  )
}

/** PATCH /admin/verifications/{userId}. `reason` is required (min 3 chars) when status is `rejected`. */
export async function reviewProviderVerification(
  userId: string,
  body: ReviewProviderVerificationRequest,
): Promise<ProviderVerificationItemResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.patch<ProviderVerificationItemResponse>(
        `/admin/verifications/${encodeURIComponent(userId)}`,
        body,
        { timeout: 8000 },
      )
      return data
    },
    () => mockReviewVerification(userId, body),
  )
}
