import { useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react'
import { authErrorMessage, usePendingSubmit, type AuthAction } from '../authForm'
import { ApiError } from '../../../shared/api/apiError'
import { useLang } from '../../../shared/i18n/i18n'

const codeLength = 6
const defaultCooldownSeconds = 60

/** Seconds left until a 429 lets the request through again, if the server said. */
function retryAfterSeconds(error: unknown): number | undefined {
  const retryAt = error instanceof ApiError ? error.retryAt : undefined
  return retryAt ? Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)) : undefined
}

type VerifyCodeFormProps = {
  /** Text above the code boxes. */
  label: string
  /** Checks the code and moves on; a thrown error is shown as a wrong or expired code. */
  onVerify: (code: string) => Promise<void>
  /** Emails a new code. May return the server's cooldown in seconds before the next resend. */
  onResend: () => Promise<number | void>
  /** Seconds before the first resend; defaults to 60. */
  initialCooldown?: number
  /** Picks the error texts for this flow. */
  verifyAction?: AuthAction
  resendAction?: AuthAction
}

/** Six-digit emailed code, used by password reset and sign-up email verification. */
export function VerifyCodeForm({
  label,
  onVerify,
  onResend,
  initialCooldown = defaultCooldownSeconds,
  verifyAction = 'verify-code',
  resendAction = 'request-reset',
}: VerifyCodeFormProps) {
  const { tr } = useLang()
  const id = useId()
  const { pending, run } = usePendingSubmit()
  const [digits, setDigits] = useState<string[]>(() => Array(codeLength).fill(''))
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [cooldown, setCooldown] = useState(initialCooldown)
  const [resending, setResending] = useState(false)
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown(current => current - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  function fillFrom(index: number, value: string) {
    const incoming = value.replace(/\D/g, '').slice(0, codeLength - index).split('')
    if (!incoming.length) return
    setDigits(current => current.map((digit, position) =>
      position >= index && position < index + incoming.length ? incoming[position - index] : digit))
    inputs.current[Math.min(index + incoming.length, codeLength - 1)]?.focus()
  }

  function handleChange(index: number, value: string) {
    if (!value) {
      setDigits(current => current.map((digit, position) => (position === index ? '' : digit)))
      return
    }
    // Typing into a filled box appends to its old digit; keep only the new input.
    // Longer values come from autofill and spread across the following boxes.
    const previous = digits[index]
    fillFrom(index, previous && value.length === 2 ? value.replace(previous, '') : value)
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault()
      setDigits(current => current.map((digit, position) => (position === index - 1 ? '' : digit)))
      inputs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      // The code reads left to right in both languages.
      event.preventDefault()
      inputs.current[index + (event.key === 'ArrowRight' ? 1 : -1)]?.focus()
    }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault()
    fillFrom(index, event.clipboardData.getData('text'))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = digits.join('')
    setNotice('')
    if (code.length !== codeLength) {
      setMessage(tr('أدخل رمز التحقق المكوّن من 6 أرقام.', 'Enter the 6-digit verification code.'))
      inputs.current[digits.findIndex(digit => !digit)]?.focus()
      return
    }

    setMessage('')
    void run(async () => {
      try {
        await onVerify(code)
      } catch (error) {
        setMessage(authErrorMessage(error, verifyAction))
      }
    })
  }

  async function resend() {
    if (cooldown > 0 || resending) return
    setResending(true)
    setMessage('')
    setNotice('')
    try {
      const nextCooldown = await onResend()
      setDigits(Array(codeLength).fill(''))
      setCooldown(typeof nextCooldown === 'number' ? nextCooldown : defaultCooldownSeconds)
      setNotice(tr('أرسلنا رمز تحقق جديداً إلى بريدك الإلكتروني.', 'We sent a new verification code to your email.'))
      inputs.current[0]?.focus()
    } catch (error) {
      setMessage(authErrorMessage(error, resendAction))
      const wait = retryAfterSeconds(error)
      if (wait) setCooldown(wait)
    } finally {
      setResending(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {message && <p className="alert alert--error" role="alert">{message}</p>}
      {notice && <p className="alert alert--success" role="status">{notice}</p>}
      <fieldset disabled={pending}>
        <fieldset className="auth-group">
          <legend className="auth-label" id={`${id}-legend`}>{label}</legend>
          <div className="auth-otp" dir="ltr">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={element => { inputs.current[index] = element }}
                className="auth-otp-digit"
                value={digit}
                onChange={event => handleChange(index, event.target.value)}
                onKeyDown={event => handleKeyDown(index, event)}
                onPaste={event => handlePaste(index, event)}
                onFocus={event => event.target.select()}
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={codeLength}
                aria-label={tr(`الرقم ${index + 1} من ${codeLength}`, `Digit ${index + 1} of ${codeLength}`)}
                aria-invalid={message ? true : undefined}
                autoFocus={index === 0}
              />
            ))}
          </div>
        </fieldset>
        <p className="auth-switch auth-resend">
          {tr('لم يصلك الرمز بعد؟', 'Didn\'t get the code?')}{' '}
          <button type="button" className="auth-link-button" onClick={() => { void resend() }} disabled={cooldown > 0 || resending}>
            {tr('إعادة الإرسال', 'Resend')}
          </button>
          {cooldown > 0 && <span className="auth-countdown"> ({tr(`${cooldown} ث`, `${cooldown}s`)})</span>}
        </p>
        <button className="auth-submit" type="submit">{pending ? tr('جارٍ التحقق…', 'Verifying…') : tr('تحقق', 'Verify')}</button>
      </fieldset>
    </form>
  )
}
