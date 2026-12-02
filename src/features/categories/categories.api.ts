import { appConfig } from '../../app/config'
import { ApiError } from '../../shared/api/apiError'
import { gatewayRequest } from '../../shared/api/httpClient'

export type Category = {
  id: string
  nameAr: string
  nameEn: string
  slug: string
  iconName: string
  isActive: boolean
}

function isCategory(item: unknown): item is Category {
  if (typeof item !== 'object' || item === null) return false
  const { id, nameAr, nameEn, slug, iconName, isActive } = item as Partial<Category>
  return typeof id === 'string' && Boolean(id.trim()) && typeof nameAr === 'string' && typeof nameEn === 'string' && Boolean(nameEn.trim()) &&
    typeof slug === 'string' && typeof iconName === 'string' && typeof isActive === 'boolean'
}

export async function getCategories(signal?: AbortSignal): Promise<Category[]> {
  let result: unknown
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { mockCategories } = await import('../../mocks/categories')
    signal?.throwIfAborted()
    result = mockCategories
  } else {
    const response = await gatewayRequest<{ data?: unknown } | null>('/categories', { signal })
    result = response?.data
  }
  if (!Array.isArray(result) || !result.every(isCategory) || new Set(result.map(item => item.id)).size !== result.length) {
    throw new ApiError('The gateway returned an invalid category list.', { kind: 'invalid-response' })
  }
  return result.filter(category => category.isActive).map(({ id, nameAr, nameEn, slug, iconName, isActive }) =>
    ({ id, nameAr, nameEn, slug, iconName, isActive }))
}
