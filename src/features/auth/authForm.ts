import { useCallback, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../shared/api/apiError'
import { pick } from '../../shared/i18n/i18n'

export type FieldErrors = Record<string, string | undefined>

export type AuthAction = 'login' | 'register' | 'request-reset' | 'verify-code' | 'reset-password' | 'verify-registration' | 'resend-registration'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const minPasswordLength = 8

export function validateEmail(email: string): string | undefined {
  if (!email) return pick('أدخل البريد الإلكتروني.', 'Enter your email.')
  if (!emailPattern.test(email)) return pick('أدخل بريداً إلكترونياً صالحاً.', 'Enter a valid email address.')
}

export function validateNewPassword(password: string): FieldErrors {
  return {
    password: password.length < minPasswordLength
      ? pick(`يجب أن تتكون كلمة السر من ${minPasswordLength} أحرف على الأقل.`, `Password must be at least ${minPasswordLength} characters.`)
      : undefined,
  }
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.values(errors).some(Boolean)
}

/** Moves focus to the first invalid control, following the form's DOM order. */
export function focusFirstInvalid(form: HTMLFormElement, errors: FieldErrors) {
  for (const element of Array.from(form.elements)) {
    if (element instanceof HTMLElement && 'name' in element && errors[String(element.name)]) {
      element.focus()
      return
    }
  }
}

/** The reset token was rejected, so the user must request a new code. */
export function isExpiredResetError(error: unknown): boolean {
  return error instanceof ApiError && error.details.kind === 'http' &&
    (error.details.status === 401 || error.details.status === 410)
}

export function authErrorMessage(error: unknown, action: AuthAction): string {
  if (error instanceof ApiError && error.details.kind === 'network') {
    return pick('تعذّر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.', 'Could not reach the server. Check your connection and try again.')
  }
  if (error instanceof ApiError && error.details.kind === 'http') {
    const { status } = error.details
    if (status === 429) return pick('محاولات كثيرة. حاول مرة أخرى لاحقاً.', 'Too many attempts. Please try again later.')
    if (action === 'login' && (status === 401 || status === 403)) return pick('البريد الإلكتروني أو كلمة السر غير صحيحة.', 'Incorrect email or password.')
    if (action === 'register' && status === 409) return pick('يوجد حساب مسجّل بهذه البيانات.', 'An account with these details already exists.')
    if (action === 'verify-registration' && (status === 400 || status === 401)) {
      return pick(
        'رمز التحقق غير صحيح أو منتهي الصلاحية. بعد 5 محاولات خاطئة، اطلب رمزاً جديداً أو سجّل من جديد.',
        'Invalid or expired code. After 5 wrong tries, request a new code or register again.',
      )
    }
    if ((action === 'verify-registration' || action === 'resend-registration') && status === 409) {
      return pick('يوجد حساب مسجّل بهذه البيانات.', 'An account with these details already exists.')
    }
    if (action === 'resend-registration' && status === 401) {
      return pick(
        'انتهت صلاحية التحقق من بريدك الإلكتروني. عدّل بياناتك وأرسلها من جديد.',
        'Your email verification has expired. Edit your details and submit them again.',
      )
    }
    if (action === 'verify-code' && (status === 400 || status === 401 || status === 410)) {
      return pick('رمز التحقق غير صحيح أو منتهي الصلاحية.', 'The verification code is incorrect or has expired.')
    }
    if (action === 'reset-password' && isExpiredResetError(error)) {
      return pick('انتهت صلاحية طلب إعادة التعيين. اطلب رمزاً جديداً.', 'Your reset request has expired. Request a new code.')
    }
    if (status === 400) return pick('راجع البيانات المدخلة وحاول مرة أخرى.', 'Check the details you entered and try again.')
  }
  return pick('الخدمة غير متاحة حالياً. حاول مرة أخرى لاحقاً.', 'The service is unavailable right now. Please try again later.')
}

/** Reads `{ error: { details: [{ field, message }] } }` from a 400 response. */
export function serverFieldErrors(error: unknown, fields: readonly string[]): FieldErrors {
  if (!(error instanceof ApiError) || error.details.kind !== 'http' || error.details.status !== 400) {
    return {}
  }

  const body = error.details.body as { error?: { details?: unknown } } | undefined
  const details = body?.error?.details
  if (!Array.isArray(details)) return {}

  const errors: FieldErrors = {}
  for (const detail of details) {
    if (detail && fields.includes(detail.field) && typeof detail.message === 'string') {
      errors[detail.field] = detail.message
    }
  }
  return errors
}

/** Runs one submission at a time and exposes its pending state. */
export function usePendingSubmit() {
  const running = useRef(false)
  const [pending, setPending] = useState(false)

  const run = useCallback(async (task: () => Promise<void>) => {
    if (running.current) return
    running.current = true
    setPending(true)
    try {
      await task()
    } finally {
      running.current = false
      setPending(false)
    }
  }, [])

  return { pending, run }
}

export function readForm(event: FormEvent<HTMLFormElement>) {
  const values = new FormData(event.currentTarget)
  return (name: string) => String(values.get(name) ?? '')
}
