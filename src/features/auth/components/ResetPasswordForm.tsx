import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { resetPassword } from '../auth.api'
import {
  authErrorMessage,
  focusFirstInvalid,
  hasErrors,
  isExpiredResetError,
  minPasswordLength,
  readForm,
  serverFieldErrors,
  usePendingSubmit,
  validateNewPassword,
  type FieldErrors,
} from '../authForm'
import { AuthField } from './AuthField'
import { LockIcon } from './AuthIcons'
import { useLang } from '../../../shared/i18n/i18n'

type ResetPasswordFormProps = {
  resetToken: string
  returnTo?: string
}

export function ResetPasswordForm({ resetToken, returnTo }: ResetPasswordFormProps) {
  const { tr } = useLang()
  const navigate = useNavigate()
  const { pending, run } = usePendingSubmit()
  const [message, setMessage] = useState('')
  const [expired, setExpired] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const read = readForm(event)
    const password = read('password')
    const nextErrors = validateNewPassword(password)
    setErrors(nextErrors)
    setMessage('')
    if (hasErrors(nextErrors)) {
      focusFirstInvalid(event.currentTarget, nextErrors)
      return
    }

    void run(async () => {
      try {
        await resetPassword({ resetToken, password })
        navigate('/login', { replace: true, state: { passwordReset: true, returnTo } })
      } catch (error) {
        setMessage(authErrorMessage(error, 'reset-password'))
        setExpired(isExpiredResetError(error))
        setErrors(serverFieldErrors(error, ['password']))
      }
    })
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {message && (
        <p className="alert alert--error" role="alert">
          {message}{' '}
          {expired && <Link to="/forgot-password" state={{ returnTo }}>{tr('طلب رمز جديد', 'Request a new code')}</Link>}
        </p>
      )}
      <fieldset disabled={pending}>
        <AuthField
          name="password"
          label={tr('كلمة السر الجديدة :', 'New password:')}
          placeholder={tr('كلمة السر', 'Password')}
          type="password"
          autoComplete="new-password"
          minLength={minPasswordLength}
          icon={<LockIcon />}
          error={errors.password}
        />
        <button className="auth-submit auth-submit-spaced" type="submit">{pending ? tr('جارٍ الحفظ…', 'Saving…') : tr('إعادة تعيين', 'Reset password')}</button>
      </fieldset>
    </form>
  )
}
