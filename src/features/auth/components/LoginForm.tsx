import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { normalizeEmail } from '../auth.api'
import { authErrorMessage, focusFirstInvalid, hasErrors, readForm, usePendingSubmit, validateEmail, type FieldErrors } from '../authForm'
import { signIn } from '../session'
import { AuthField } from './AuthField'
import { LockIcon, MailIcon } from './AuthIcons'

type LoginFormProps = {
  initialEmail?: string
  returnTo?: string
  disabled?: boolean
}

export function LoginForm({ initialEmail, returnTo, disabled }: LoginFormProps) {
  const { pending, run } = usePendingSubmit()
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return

    const read = readForm(event)
    const email = normalizeEmail(read('email'))
    const password = read('password')
    const nextErrors: FieldErrors = {
      email: validateEmail(email),
      password: password ? undefined : 'أدخل كلمة السر.',
    }
    setErrors(nextErrors)
    setMessage('')
    if (hasErrors(nextErrors)) {
      focusFirstInvalid(event.currentTarget, nextErrors)
      return
    }

    // AuthLayout redirects once the session becomes authenticated.
    void run(async () => {
      try {
        await signIn({ email, password })
      } catch (error) {
        setMessage(authErrorMessage(error, 'login'))
      }
    })
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {message && <p className="auth-alert" role="alert">{message}</p>}
      <fieldset disabled={pending || disabled}>
        <AuthField
          name="email"
          label="البريد الإلكتروني :"
          placeholder="البريد الإلكتروني"
          type="email"
          autoComplete="email"
          defaultValue={initialEmail}
          icon={<MailIcon />}
          error={errors.email}
        />
        <AuthField
          name="password"
          label="كلمة السر :"
          placeholder="كلمة السر"
          type="password"
          autoComplete="current-password"
          icon={<LockIcon />}
          error={errors.password}
        />
        <Link className="auth-forgot" to="/forgot-password" state={{ returnTo }}>نسيت كلمة السر ؟</Link>
        <button className="auth-submit" type="submit">{pending ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}</button>
      </fieldset>
      <p className="auth-switch">
        ليس لديك حساب بعد؟ <Link to="/register/client" state={{ returnTo }}>إنشاء حساب</Link>
      </p>
    </form>
  )
}
