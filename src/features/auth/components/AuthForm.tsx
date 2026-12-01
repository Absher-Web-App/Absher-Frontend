import { useRef, useState, type ComponentPropsWithoutRef, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { normalizeEmail, registerClient, registerProvider } from '../auth.api'
import { signIn } from '../session'
import './AuthForm.css'

type Field = 'name' | 'email' | 'phone' | 'city' | 'password' | 'confirmPassword'
type FieldErrors = Partial<Record<Field, string>>
const fields: Field[] = ['name', 'email', 'phone', 'city', 'password']

function errorMessage(error: unknown, registering: boolean) {
  if (error instanceof ApiError && error.details.kind === 'http') {
    const { status } = error.details
    if (!registering && (status === 401 || status === 403)) return 'Check your email and password.'
    if (registering && status === 409) return 'An account already uses those details.'
    if (status === 400) return 'Review your details and try again.'
    if (status === 429) return 'Too many attempts. Please try again later.'
  }

  return registering ? 'Registration is unavailable right now.' : 'Sign-in is unavailable right now.'
}

function fieldErrors(error: unknown): FieldErrors {
  if (!(error instanceof ApiError) || error.details.kind !== 'http' || error.details.status !== 400) {
    return {}
  }

  const body = error.details.body as { error?: { details?: unknown } } | undefined
  const details = body?.error?.details
  if (!Array.isArray(details)) return {}

  const errors: FieldErrors = {}
  for (const detail of details) {
    if (detail && fields.includes(detail.field) && typeof detail.message === 'string') {
      errors[detail.field as Field] = detail.message
    }
  }
  return errors
}

type AuthFormProps = {
  registering?: boolean
  registrationRole?: 'client' | 'provider'
  initialEmail?: string
  returnTo?: string
  disabled?: boolean
}

export function AuthForm({ registering = false, registrationRole = 'client', initialEmail, returnTo, disabled }: AuthFormProps) {
  const navigate = useNavigate()
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [failure, setFailure] = useState<unknown>(null)
  const retry = useRetryAfter(failure)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [visiblePasswords, setVisiblePasswords] = useState({ password: false, confirmPassword: false })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || disabled || retry.blocked) return

    const values = new FormData(event.currentTarget)
    const read = (field: Field) => String(values.get(field) ?? '')
    const email = normalizeEmail(read('email'))
    const password = read('password')
    const name = read('name').trim()
    const phone = read('phone').trim()
    const city = read('city').trim()
    const missing: FieldErrors = {}
    if (registering && !name) missing.name = 'Enter your name.'
    if (registering && !phone) missing.phone = 'Enter your phone number.'
    if (registering && !city) missing.city = 'Enter your city.'
    if (registering && password.length < 8) missing.password = 'Use at least eight characters.'
    if (registering && read('confirmPassword') !== password) {
      missing.confirmPassword = 'Passwords do not match.'
    }
    setErrors(missing)
    setMessage('')
    setFailure(null)
    if (Object.keys(missing).length) {
      const firstInvalid = event.currentTarget.elements.namedItem(Object.keys(missing)[0])
      if (firstInvalid instanceof HTMLElement) firstInvalid.focus()
      return
    }

    submitting.current = true
    setPending(true)
    try {
      if (registering) {
        const register = registrationRole === 'provider' ? registerProvider : registerClient
        await register({ name, email, phone, city, password })
        navigate('/login', { replace: true, state: { registered: true, email, returnTo } })
      } else {
        await signIn({ email, password })
      }
    } catch (error) {
      setFailure(error)
      setMessage(errorMessage(error, registering))
      setErrors(fieldErrors(error))
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  function field(name: Field, label: string, input: ComponentPropsWithoutRef<'input'>) {
    const errorId = `auth-${name}-error`
    const passwordField = name === 'password' || name === 'confirmPassword' ? name : null
    const visible = passwordField ? visiblePasswords[passwordField] : false
    const control = (
      <input
        {...input}
        type={passwordField ? (visible ? 'text' : 'password') : input.type}
        id={`auth-${name}`}
        name={name}
        required
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? errorId : undefined}
      />
    )
    return (
      <p>
        <label htmlFor={`auth-${name}`}>{label}</label>{' '}
        {passwordField ? (
          <span className="auth-password">
            {control}
            <button
              className="auth-password-toggle"
              type="button"
              aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
              aria-controls={`auth-${name}`}
              onClick={() => setVisiblePasswords(current => ({ ...current, [passwordField]: !current[passwordField] }))}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {visible && <path d="m3 3 18 18" />}
              </svg>
            </button>
          </span>
        ) : control}
        {errors[name] && <span id={errorId} role="alert"> {errors[name]}</span>}
      </p>
    )
  }

  return (
    <form onSubmit={submit}>
      {message && <p role="alert">{message}</p>}
      {retry.blocked && <p role="status">Try again in {retry.seconds} seconds.</p>}
      <fieldset disabled={pending || disabled || retry.blocked}>
        <legend>{registering ? 'Account details' : 'Credentials'}</legend>
        {registering && field('name', 'Name', { autoComplete: 'name' })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email', defaultValue: initialEmail })}
        {registering && field('phone', 'Phone', { type: 'tel', autoComplete: 'tel' })}
        {registering && field('city', 'City', { autoComplete: 'address-level2' })}
        {field('password', 'Password', {
          type: 'password',
          autoComplete: registering ? 'new-password' : 'current-password',
          minLength: registering ? 8 : undefined,
        })}
        {registering && field('confirmPassword', 'Confirm password', {
          type: 'password',
          autoComplete: 'new-password',
          minLength: 8,
        })}
        <button type="submit">{pending ? 'Please wait…' : registering ? 'Create account' : 'Log in'}</button>
      </fieldset>
    </form>
  )
}
