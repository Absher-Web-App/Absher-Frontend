import { apiClient } from './client'
import type { CategoryResponse, CreateCategoryRequest, UpdateCategoryRequest } from './types'

export const CATEGORIES_QUERY_KEY = ['categories'] as const

/** GET /admin/categories includes inactive categories so admins can re-enable them. */
export async function listCategories(): Promise<CategoryResponse[]> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/dashboardMockStore')).mockListCategories()
  const { data } = await apiClient.get<{ data?: CategoryResponse[] | null }>('/admin/categories', { timeout: 8000 })
  return Array.isArray(data?.data) ? data.data : []
}

/** POST /categories */
export async function createCategory(body: CreateCategoryRequest): Promise<CategoryResponse> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/dashboardMockStore')).mockCreateCategory(body)
  const { data } = await apiClient.post<CategoryResponse>('/categories', body, { timeout: 8000 })
  return data
}

/** PATCH /categories/{id}. `slug` is not part of UpdateCategoryRequest and must never be sent. */
export async function updateCategory(id: string, body: UpdateCategoryRequest): Promise<CategoryResponse> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/dashboardMockStore')).mockUpdateCategory(id, body)
  const { data } = await apiClient.patch<CategoryResponse>(`/categories/${encodeURIComponent(id)}`, body, { timeout: 8000 })
  return data
}
