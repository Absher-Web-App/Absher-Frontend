import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { normalizeEmail, requestPasswordReset } from '../auth.api'
import { authErrorMessage, readForm, usePendingSubmit, validateEmail } from '../authForm'
import { AuthField } from './AuthField'
import { MailIcon } from './AuthIcons'
import { useLang } from '../../../shared/i18n/i18n'

type ForgotPasswordFormProps = {
  initialEmail?: string
  returnTo?: string
  disabled?: boolean
}

export function ForgotPasswordForm({ initialEmail, returnTo, disabled }: ForgotPasswordFormProps) {
  const { tr } = useLang()
  const navigate = useNavigate()
  const { pending, run } = usePendingSubmit()
  const [message, setMessage] = useState('')
  const [emailError, setEmailError] = useState<string>()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return

    const email = normalizeEmail(readForm(event)('email'))
    const error = validateEmail(email)
    setEmailError(error)
    setMessage('')
    if (error) {
      (event.currentTarget.elements.namedItem('email') as HTMLInputElement).focus()
      return
    }

    void run(async () => {
      try {
        await requestPasswordReset(email)
        navigate('/forgot-password/verify', { state: { email, returnTo } })
      } catch (requestError) {
        setMessage(authErrorMessage(requestError, 'request-reset'))
      }
    })
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {message && <p className="alert alert--error" role="alert">{message}</p>}
      <fieldset disabled={pending || disabled}>
        <AuthField
          name="email"
          label={tr('البريد الإلكتروني :', 'Email:')}
          placeholder={tr('البريد الإلكتروني', 'Email')}
          type="email"
          autoComplete="email"
          defaultValue={initialEmail}
          icon={<MailIcon />}
          error={emailError}
        />
        <button className="auth-submit" type="submit">{pending ? tr('جارٍ الإرسال…', 'Sending…') : tr('إرسال كود التحقق', 'Send verification code')}</button>
      </fieldset>
    </form>
  )
}
