import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Sets the browser tab title to "<page title> | <app title>" while the calling page is mounted.
 * The app title comes from `app.title`, so the suffix follows the active language.
 * On unmount the title goes back to the plain app title, so a page that is still loading
 * (lazy chunk) never shows the previous page's title.
 */
export function useDocumentTitle(pageTitle: string) {
  const { t, i18n } = useTranslation()
  const appTitle = t('app.title')
  const fullTitle = pageTitle ? `${pageTitle} | ${appTitle}` : appTitle

  // Only runs when the resulting text changes (page change or language switch).
  useEffect(() => {
    document.title = fullTitle
  }, [fullTitle])

  useEffect(() => () => {
    document.title = i18n.t('app.title')
  }, [i18n])
}