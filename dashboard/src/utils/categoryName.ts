import type { AppLanguage } from '../i18n'

interface NamedCategory {
  nameAr: string
  nameEn: string
}

/** Category name in the UI language, falling back to the other language when it is empty. */
export function primaryCategoryName(category: NamedCategory, language: AppLanguage): string {
  return (language === 'en' ? category.nameEn || category.nameAr : category.nameAr || category.nameEn)
}

/** The name in the other language, shown as the secondary line. */
export function secondaryCategoryName(category: NamedCategory, language: AppLanguage): string {
  return language === 'en' ? category.nameAr : category.nameEn
}
