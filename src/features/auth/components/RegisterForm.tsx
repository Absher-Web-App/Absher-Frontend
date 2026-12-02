import { useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { normalizeEmail, registerClient, registerProvider } from '../auth.api'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import type { RegistrationRole } from '../auth.types'
import {
  authErrorMessage,
  focusFirstInvalid,
  hasErrors,
  minPasswordLength,
  readForm,
  serverFieldErrors,
  usePendingSubmit,
  validateEmail,
  validateNewPassword,
  type FieldErrors,
} from '../authForm'
import { AuthField } from './AuthField'
import { LockIcon, MailIcon, PhoneIcon } from './AuthIcons'

const countryCodes = ['+963', '+966', '+971', '+962', '+961', '+20'] as const
const serverFields = ['fullName', 'email', 'phone', 'password', 'city'] as const

type RegisterFormProps = {
  role: RegistrationRole
  returnTo?: string
  disabled?: boolean
}

export function RegisterForm({ role, returnTo, disabled }: RegisterFormProps) {
  const navigate = useNavigate()
  const { pending, run } = usePendingSubmit()
  const [failure, setFailure] = useState<unknown>(null)
  const cooldown = useRetryAfter(failure)
  const message = failure ? authErrorMessage(failure, 'register') : ''
  const [errors, setErrors] = useState<FieldErrors>({})
  const ids = useId()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled || cooldown.blocked) return

    const form = event.currentTarget
    const read = readForm(event)
    const firstName = read('firstName').trim()
    const lastName = read('lastName').trim()
    const email = normalizeEmail(read('email'))
    const phoneDigits = read('phone').replace(/[\s-]/g, '').replace(/^0+/, '')
    const password = read('password')
    const client = role === 'client'
    const city = read('city').trim()
    const phone = client ? read('countryCode') + phoneDigits : read('phone').trim()

    const nextErrors: FieldErrors = {
      firstName: firstName ? undefined : 'أدخل الاسم الأول.',
      lastName: lastName ? undefined : 'أدخل الاسم الأخير.',
      email: validateEmail(email),
      phone: (client ? /^\+[1-9]\d{6,14}$/.test(phone) : Boolean(phone)) ? undefined : 'أدخل رقم هاتف صالحاً.',
      ...validateNewPassword(password, read('confirmPassword')),
      city: !city ? 'أدخل المدينة.' : undefined,
    }
    setErrors(nextErrors)
    setFailure(null)
    if (hasErrors(nextErrors)) {
      focusFirstInvalid(form, nextErrors)
      return
    }

    void run(async () => {
      try {
        const input = { name: firstName + ' ' + lastName, email, phone, password }
        if (client) await registerClient({ ...input, city })
        if (!client) await registerProvider({ ...input, city })
        navigate('/login?role=' + role, { replace: true, state: { registered: true, email, returnTo } })
      } catch (error) {
        const fieldErrors = serverFieldErrors(error, serverFields)
        setFailure(error)
        // The API reports the combined name; show it under the first name input.
        setErrors({ ...fieldErrors, firstName: fieldErrors.fullName })
      }
    })
  }

  const phoneErrorId = `${ids}-phone-error`

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {message && <p className="auth-alert" role="alert">{message}</p>}
      {cooldown.blocked && <p role="status">{cooldown.seconds} ث</p>}
      <fieldset disabled={pending || disabled || cooldown.blocked}>
        <fieldset className="auth-group">
          <legend className="auth-label">الاسم الكامل :</legend>
          <div className="auth-row">
            <AuthField name="firstName" label="الاسم الأول" hideLabel placeholder="الاسم الأول" autoComplete="given-name" error={errors.firstName} />
            <AuthField name="lastName" label="الاسم الأخير" hideLabel placeholder="الاسم الأخير" autoComplete="family-name" error={errors.lastName} />
          </div>
        </fieldset>

        <AuthField
          name="email"
          label="البريد الإلكتروني :"
          placeholder="البريد الإلكتروني"
          type="email"
          autoComplete="email"
          icon={<MailIcon />}
          error={errors.email}
        />

        <div className="auth-field">
          <label className="auth-label" htmlFor={`${ids}-phone`}>رقم الهاتف :</label>
          <div className="auth-phone">
            <div className="auth-control" data-invalid={errors.phone ? true : undefined}>
              <PhoneIcon />
              <input
                id={`${ids}-phone`}
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="939140550"
                dir="ltr"
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={errors.phone ? phoneErrorId : undefined}
              />
            </div>
            {role === 'client' && <div className="auth-control auth-country">
              <select name="countryCode" aria-label="رمز الدولة" defaultValue="+963" dir="ltr">
                {countryCodes.map(code => <option key={code} value={code}>{code}</option>)}
              </select>
            </div>}
          </div>
          {errors.phone && <p id={phoneErrorId} className="auth-error">{errors.phone}</p>}
        </div>

        <AuthField name="city" label="المدينة" autoComplete="address-level2" error={errors.city} />

        <AuthField
          name="password"
          label="كلمة السر :"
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

        <button className="auth-submit" type="submit">{pending ? 'جارٍ إنشاء الحساب…' : 'إنشاء حساب'}</button>
      </fieldset>
      <p className="auth-switch">
        لديك حساب بالفعل؟ <Link to={'/login?role=' + role} state={{ returnTo }}>تسجيل دخول</Link>
      </p>
    </form>
  )
}
