import { apiClient } from './client'
import i18n from '../i18n'
import { ApiError, isApiError } from './errors'
import type {
  ListProviderVerificationsData,
  PaginatedProviderVerificationsResponse,
  ProviderVerificationItemResponse,
  ReviewProviderVerificationRequest,
} from './types'

export const ADMIN_VERIFICATIONS_QUERY_KEY = ['admin', 'verifications'] as const

export type AdminVerificationsQuery = NonNullable<ListProviderVerificationsData['query']>

export async function listProviderVerifications(query: AdminVerificationsQuery, signal?: AbortSignal) {
  if (__DASHBOARD_DEMO__) {
    const { mockListVerifications } = await import('./mocks/dashboardMockStore')
    return { ...mockListVerifications(query), sortSupported: true }
  }

  const { sort, ...filters } = query
  async function fetchPage(params: AdminVerificationsQuery) {
    const { data } = await apiClient.get<PaginatedProviderVerificationsResponse>('/admin/verifications', {
      params, signal, timeout: 8000,
    })
    return {
      ...data,
      data: data.data.map((item) => ({
        ...item,
        submissionId: item.submissionId ?? null,
        submittedAt: item.submittedAt ?? null,
      })),
    }
  }

  try {
    return { ...await fetchPage(query), sortSupported: true }
  } catch (error) {
    // Older gateways explicitly reject the new query field. Keep their live queue readable.
    const unsupportedSort = sort && isApiError(error) && error.status === 400 &&
      error.details.length === 1 && error.details[0].field === 'sort' &&
      error.details[0].message === 'property sort should not exist'
    if (!unsupportedSort) throw error
    return { ...await fetchPage(filters), sortSupported: false }
  }
}

export async function getVerificationDocument(userId: string, submissionId: string, signal: AbortSignal): Promise<Blob> {
  if (__DASHBOARD_DEMO__) {
    const { mockVerificationDocument } = await import('./mocks/dashboardMockStore')
    signal.throwIfAborted()
    return mockVerificationDocument(userId, submissionId)
  }
  const { data } = await apiClient.get<Blob>('/admin/verifications/' + encodeURIComponent(userId) + '/document', {
    params: { submissionId }, responseType: 'blob', signal, timeout: 8000,
  })
  return data
}

export async function reviewProviderVerification(
  userId: string,
  body: ReviewProviderVerificationRequest,
): Promise<ProviderVerificationItemResponse> {
  if (__DASHBOARD_DEMO__) {
    const { mockReviewVerification } = await import('./mocks/dashboardMockStore')
    return mockReviewVerification(userId, body)
  }
  const { data } = await apiClient.patch<ProviderVerificationItemResponse>(
    '/admin/verifications/' + encodeURIComponent(userId), body, { timeout: 8000 },
  )
  if (data?.submissionId !== body.submissionId || data.verificationStatus !== body.status) {
    throw new ApiError(0, 'UNCONFIRMED_WRITE', i18n.t('errors.unconfirmedVerification'))
  }
  return data
}
