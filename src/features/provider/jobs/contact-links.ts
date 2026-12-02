/**
 * A `tel:` link for a server-returned phone number, or null if it does not
 * look like a phone number (so a malformed value never becomes a link).
 * Keeps an optional leading "+" and the digits; drops spaces, dashes, brackets.
 */
export function telHref(phone: string): string | null {
  const trimmed = phone.trim()
  if (!/^\+?[\d\s\-().]+$/.test(trimmed)) return null
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 3 || digits.length > 15) return null
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${digits}`
}
