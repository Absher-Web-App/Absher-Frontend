import { apiClient } from './client'
import type { CategoryResponse, CreateCategoryRequest, UpdateCategoryRequest } from './types'
import { realOrMock } from './fallback'
import { mockCreateCategory, mockListCategories, mockUpdateCategory } from './mocks/dashboardMockStore'

export const CATEGORIES_QUERY_KEY = ['categories'] as const

/** GET /admin/categories includes inactive categories so admins can re-enable them. */
export async function listCategories(): Promise<CategoryResponse[]> {
  return realOrMock(
    async () => {
const { data } = await apiClient.get<{ data?: CategoryResponse[] | null }>('/admin/categories', { timeout: 8000 })
return Array.isArray(data?.data) ? data.data : []
    },
    mockListCategories,
  )
}

/** POST /categories */
export async function createCategory(body: CreateCategoryRequest): Promise<CategoryResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.post<CategoryResponse>('/categories', body, { timeout: 8000 })
      return data
    },
    () => mockCreateCategory(body),
  )
}

/** PATCH /categories/{id}. `slug` is not part of UpdateCategoryRequest and must never be sent. */
export async function updateCategory(id: string, body: UpdateCategoryRequest): Promise<CategoryResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.patch<CategoryResponse>(`/categories/${encodeURIComponent(id)}`, body, { timeout: 8000 })
      return data
    },
    () => mockUpdateCategory(id, body),
  )
}
