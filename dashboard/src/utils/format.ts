/**
 * Arabic locale with the Gregorian calendar and Western digits (`nu-latn`), so dates, prices and phone
 * numbers read the same way across the dashboard. Change this one constant to switch to Arabic-Indic digits.
 */
const LOCALE = 'ar-u-ca-gregory-nu-latn'

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** ISO timestamp -> dd/mm/yyyy, or an em dash when the value is not a valid date. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** ISO timestamp -> dd/mm/yyyy, hh:mm, or an em dash when empty or not a valid date. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}

const numberFormatter = new Intl.NumberFormat(LOCALE)

/** 1250 -> "1,250" (Arabic grouping separator) */
export function formatNumber(value: number | null | undefined): string {
  return Number.isFinite(value) ? numberFormatter.format(value as number) : '—'
}

const relativeTime = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' })

export function formatAge(iso: string | null, reference: number): string | null {
  if (!iso) return null
  const minutes = Math.max(0, Math.floor((reference - Date.parse(iso)) / 60000))
  if (!Number.isFinite(minutes)) return null
  if (minutes >= 1440) return relativeTime.format(-Math.floor(minutes / 1440), 'day')
  if (minutes >= 60) return relativeTime.format(-Math.floor(minutes / 60), 'hour')
  return minutes === 0 ? 'الآن' : relativeTime.format(-minutes, 'minute')
}
