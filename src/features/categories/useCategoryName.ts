import { useCallback, useMemo } from 'react'
import { useCategories } from './categories.queries'

/** Posts and offers carry only the English category name; this looks up the Arabic one. */
export function useCategoryName() {
  const { data } = useCategories()
  const names = useMemo(() => new Map(data?.map(category => [category.id, category.nameAr || category.nameEn])), [data])
  return useCallback((category: { id: string; nameEn: string }) => names.get(category.id) ?? category.nameEn, [names])
}
