
import { apiClient } from './client'
import type { AdminOverviewResponse } from './types'

export const ADMIN_OVERVIEW_QUERY_KEY = ['admin', 'overview'] as const

/** GET /admin/overview: dashboard overview statistics. */
export async function getAdminOverview(): Promise<AdminOverviewResponse> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/dashboardMockStore')).mockOverview()
  const { data } = await apiClient.get<AdminOverviewResponse>(
    '/admin/overview',
    { timeout: 8000 },
  )
  return { ...data, oldestPendingVerificationSubmittedAt: data.oldestPendingVerificationSubmittedAt ?? null }
}
