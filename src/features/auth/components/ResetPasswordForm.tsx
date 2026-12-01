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

type ResetPasswordFormProps = {
  resetToken: string
  returnTo?: string
}

export function ResetPasswordForm({ resetToken, returnTo }: ResetPasswordFormProps) {
  const navigate = useNavigate()
  const { pending, run } = usePendingSubmit()
  const [message, setMessage] = useState('')
  const [expired, setExpired] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const read = readForm(event)
    const password = read('password')
    const nextErrors = validateNewPassword(password, read('confirmPassword'))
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
        <p className="auth-alert" role="alert">
          {message}{' '}
          {expired && <Link to="/forgot-password" state={{ returnTo }}>طلب رمز جديد</Link>}
        </p>
      )}
      <fieldset disabled={pending}>
        <AuthField
          name="password"
          label="كلمة السر الجديدة :"
          placeholder="كلمة السر"
          type="password"
          autoComplete="new-password"
          minLength={minPasswordLength}
          icon={<LockIcon />}
          error={errors.password}
        />
        <AuthField
          name="confirmPassword"
          label="تأكيد كلمة السر :"
          placeholder="تأكيد كلمة السر"
          type="password"
          autoComplete="new-password"
          icon={<LockIcon />}
          error={errors.confirmPassword}
        />
        <button className="auth-submit auth-submit-spaced" type="submit">{pending ? 'جارٍ الحفظ…' : 'إعادة تعيين'}</button>
      </fieldset>
    </form>
  )
}
