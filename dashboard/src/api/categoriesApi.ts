import { apiClient } from './client'
import type { CategoryResponse, CreateCategoryRequest, UpdateCategoryRequest } from './types'

export const CATEGORIES_QUERY_KEY = ['categories'] as const

/** GET /categories. The contract wraps the list as `{ data: CategoryResponse[] }`. */
export async function listCategories(): Promise<CategoryResponse[]> {
  const { data } = await apiClient.get<{ data: CategoryResponse[] }>('/categories')
  return data.data
}

/** POST /categories */
export async function createCategory(body: CreateCategoryRequest): Promise<CategoryResponse> {
  const { data } = await apiClient.post<CategoryResponse>('/categories', body)
  return data
}

/** PATCH /categories/{id}. `slug` is not part of UpdateCategoryRequest and must never be sent. */
export async function updateCategory(id: string, body: UpdateCategoryRequest): Promise<CategoryResponse> {
  const { data } = await apiClient.patch<CategoryResponse>(`/categories/${encodeURIComponent(id)}`, body)
  return data
}
