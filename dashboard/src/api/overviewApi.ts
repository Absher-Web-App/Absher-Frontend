
import { apiClient } from './client'
import type { AdminOverviewResponse } from './types'
import { realOrMock } from './fallback'
import { mockOverview } from './mocks/dashboardMockStore'

export const ADMIN_OVERVIEW_QUERY_KEY = ['admin', 'overview'] as const

/** GET /admin/overview: dashboard overview statistics. */
export async function getAdminOverview(): Promise<AdminOverviewResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.get<AdminOverviewResponse>(
        '/admin/overview',
        { timeout: 8000 },
      )
      return data
    },
    mockOverview,
    { fallbackOn404: true },
  )
}
