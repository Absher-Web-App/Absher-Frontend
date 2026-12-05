import { useCallback, useMemo } from 'react'
import { useLang, type Lang } from '../../shared/i18n/i18n'
import { useCategories } from './categories.queries'

/** A category's name in the given language. The Arabic name may be empty; English is always set. */
export function categoryDisplayName(category: { nameAr?: string; nameEn: string }, lang: Lang) {
  return lang === 'ar' ? category.nameAr || category.nameEn : category.nameEn
}

/** Posts and offers carry only the English category name; this looks up the name in the current language. */
export function useCategoryName() {
  const { data } = useCategories()
  const { lang } = useLang()
  const names = useMemo(
    () => new Map(data?.map(category => [category.id, categoryDisplayName(category, lang)])),
    [data, lang],
  )
  return useCallback((category: { id: string; nameEn: string }) => names.get(category.id) ?? category.nameEn, [names])
}
