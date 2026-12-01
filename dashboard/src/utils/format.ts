const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** ISO timestamp -> dd/mm/yyyy, or an em dash when the value is not a valid date. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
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

const numberFormatter = new Intl.NumberFormat('en-US')

/** 1250 -> "1,250" */
export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}
