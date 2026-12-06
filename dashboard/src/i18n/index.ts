import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ar from './locales/ar.json'
import en from './locales/en.json'

export const SUPPORTED_LANGUAGES = ['ar', 'en'] as const
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number]

/** Arabic stays the default: it is what every visitor saw before English was added. */
export const DEFAULT_LANGUAGE: AppLanguage = 'ar'

const STORAGE_KEY = 'absher-admin-language'

export function isAppLanguage(value: unknown): value is AppLanguage {
  return SUPPORTED_LANGUAGES.some((language) => language === value)
}

export function getDirection(language: string): 'rtl' | 'ltr' {
  return language === 'ar' ? 'rtl' : 'ltr'
}

function readStoredLanguage(): AppLanguage {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (isAppLanguage(stored)) return stored
  } catch {
    // Storage can be blocked (private mode, strict settings): fall back to the default.
  }
  return DEFAULT_LANGUAGE
}

function storeLanguage(language: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // Not critical: the choice just will not survive a reload.
  }
}

/** Keeps <html lang>, <html dir> and the tab title in step with the active language. */
function applyDocumentLanguage(language: string): void {
  const root = document.documentElement
  root.lang = language
  root.dir = getDirection(language)
  document.title = i18n.t('app.title')
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: readStoredLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: SUPPORTED_LANGUAGES,
  interpolation: { escapeValue: false }, // React already escapes rendered values.
  returnNull: false,
  react: { useSuspense: false },
})

applyDocumentLanguage(i18n.language)

i18n.on('languageChanged', (language) => {
  storeLanguage(language)
  applyDocumentLanguage(language)
})

export default i18n
