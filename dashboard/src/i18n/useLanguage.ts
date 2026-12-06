import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { DEFAULT_LANGUAGE, getDirection, isAppLanguage } from './index'
import type { AppLanguage } from './index'

/** Active UI language, its text direction, and a setter. Re-renders the caller when the language changes. */
export function useLanguage() {
  const { i18n } = useTranslation()
  const language: AppLanguage = isAppLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE
  const setLanguage = useCallback((next: AppLanguage) => void i18n.changeLanguage(next), [i18n])
  return { language, direction: getDirection(language), isRtl: language === 'ar', setLanguage }
}
