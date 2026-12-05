import { useSyncExternalStore } from 'react'

/*
 * The site's two languages. Arabic is the default and reads right to left; English reads left to right.
 * Texts live next to the code that shows them, as an Arabic/English pair: tr('مرحبًا', 'Hello').
 * The choice is saved in this browser and applied to <html lang dir>, so the whole page flips.
 */

export type Lang = 'ar' | 'en'
export type Dir = 'rtl' | 'ltr'
/** A text in both languages, for data tables such as menus, options and labels. */
export type Text = { ar: string; en: string }

const storageKey = 'absher-lang'
const listeners = new Set<() => void>()

function readSaved(): Lang {
  try {
    const saved = globalThis.localStorage?.getItem(storageKey)
    return saved === 'en' || saved === 'ar' ? saved : 'ar'
  } catch {
    return 'ar'
  }
}

let current: Lang = readSaved()

function applyToDocument(lang: Lang) {
  const root = globalThis.document?.documentElement
  if (!root) return
  root.lang = lang
  root.dir = dirOf(lang)
}

applyToDocument(current)

export function dirOf(lang: Lang): Dir {
  return lang === 'ar' ? 'rtl' : 'ltr'
}

export function getLang(): Lang {
  return current
}

export function setLang(lang: Lang) {
  if (lang === current) return
  current = lang
  try {
    globalThis.localStorage?.setItem(storageKey, lang)
  } catch {
    // Private mode or storage disabled: the choice lasts for this visit only.
  }
  applyToDocument(lang)
  for (const listener of listeners) listener()
}

export function subscribeLang(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/**
 * Picks the text for the current language. Use it outside components (helpers, schemas, error
 * describers), and only at call time: a module-level constant built with it would freeze one language.
 */
export function pick<T>(ar: T, en: T): T {
  return current === 'ar' ? ar : en
}

/** Reads a Text pair in the current language (outside components; see pick). */
export function text(value: Text) {
  return value[current]
}

/** Intl locale for numbers and dates. Arabic keeps Latin digits, as the site always has. */
export function intlLocale(lang: Lang = current) {
  return lang === 'ar' ? 'ar-u-nu-latn' : 'en'
}

/** The current language for components; they re-render when it changes. */
export function useLang() {
  const lang = useSyncExternalStore(subscribeLang, getLang, getLang)
  return {
    lang,
    dir: dirOf(lang),
    locale: intlLocale(lang),
    tr: <T,>(ar: T, en: T): T => (lang === 'ar' ? ar : en),
    t: (value: Text) => value[lang],
  }
}
