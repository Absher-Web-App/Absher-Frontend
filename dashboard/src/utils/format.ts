import i18n from '../i18n'

/**
 * Locale per UI language, always with the Gregorian calendar and Western digits (`nu-latn`), so dates, prices
 * and phone numbers read the same way across the dashboard. English uses en-GB to keep the same dd/mm/yyyy order
 * as Arabic. Change `nu-latn` to `nu-arab` in the `ar` entry to switch Arabic to Arabic-Indic digits.
 */
const LOCALES: Record<string, string> = {
  ar: 'ar-u-ca-gregory-nu-latn',
  en: 'en-GB-u-ca-gregory-nu-latn',
}

function currentLocale(): string {
  return LOCALES[i18n.language] ?? LOCALES.ar
}

// Intl formatters are costly to build, so they are created once per locale.
const cache = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat | Intl.RelativeTimeFormat>()

function cached<T extends Intl.DateTimeFormat | Intl.NumberFormat | Intl.RelativeTimeFormat>(
  kind: string,
  create: (locale: string) => T,
): T {
  const locale = currentLocale()
  const key = kind + '|' + locale
  let formatter = cache.get(key)
  if (!formatter) {
    formatter = create(locale)
    cache.set(key, formatter)
  }
  return formatter as T
}

const dateFormatter = () =>
  cached('date', (locale) => new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }))

/** ISO timestamp -> dd/mm/yyyy, or an em dash when the value is not a valid date. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter().format(date)
}

const dateTimeFormatter = () =>
  cached(
    'datetime',
    (locale) =>
      new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
  )

/** ISO timestamp -> dd/mm/yyyy, hh:mm, or an em dash when empty or not a valid date. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter().format(date)
}

const numberFormatter = () => cached('number', (locale) => new Intl.NumberFormat(locale))

/** 1250 -> "1,250" (grouping follows the active language) */
export function formatNumber(value: number | null | undefined): string {
  return Number.isFinite(value) ? numberFormatter().format(value as number) : '—'
}

const relativeTime = () => cached('relative', (locale) => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }))

export function formatAge(iso: string | null, reference: number): string | null {
  if (!iso) return null
  const minutes = Math.max(0, Math.floor((reference - Date.parse(iso)) / 60000))
  if (!Number.isFinite(minutes)) return null
  if (minutes >= 1440) return relativeTime().format(-Math.floor(minutes / 1440), 'day')
  if (minutes >= 60) return relativeTime().format(-Math.floor(minutes / 60), 'hour')
  return minutes === 0 ? i18n.t('common.now') : relativeTime().format(-minutes, 'minute')
}
