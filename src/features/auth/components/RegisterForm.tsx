import { useId, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { normalizeEmail, registerClient, registerProvider } from '../auth.api'
import { maxIdImageBytes } from '../auth.schema'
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
import { ImageIcon, LockIcon, MailIcon, PhoneIcon } from './AuthIcons'

const countryCodes = ['+963', '+966', '+971', '+962', '+961', '+20'] as const
const serverFields = ['name', 'email', 'phone', 'password', 'city', 'idImage'] as const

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
  const [idImageName, setIdImageName] = useState('')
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
    const idImage = (form.elements.namedItem('idImage') as HTMLInputElement | null)?.files?.[0]

    const nextErrors: FieldErrors = {
      firstName: firstName ? undefined : 'أدخل الاسم الأول.',
      lastName: lastName ? undefined : 'أدخل الاسم الأخير.',
      email: validateEmail(email),
      phone: (client ? /^\+[1-9]\d{6,14}$/.test(phone) : Boolean(phone)) ? undefined : 'أدخل رقم هاتف صالحاً.',
      ...validateNewPassword(password, read('confirmPassword')),
      city: !client && !city ? 'أدخل المدينة.' : undefined,
      idImage: !client ? undefined : !idImage
        ? 'أرفق صورة الهوية.'
        : !idImage.type.startsWith('image/') || idImage.size === 0
          ? 'يجب أن يكون الملف صورة.'
          : idImage.size > maxIdImageBytes ? 'يجب ألا يتجاوز حجم الصورة 5 ميغابايت.' : undefined,
    }
    setErrors(nextErrors)
    setFailure(null)
    if (hasErrors(nextErrors) || (client && !idImage)) {
      focusFirstInvalid(form, nextErrors)
      return
    }

    void run(async () => {
      try {
        const input = { name: firstName + ' ' + lastName, email, phone, password }
        if (client && idImage) await registerClient({ ...input, idImage })
        if (!client) await registerProvider({ ...input, city })
        navigate('/login', { replace: true, state: { registered: true, email, returnTo } })
      } catch (error) {
        const fieldErrors = serverFieldErrors(error, serverFields)
        setFailure(error)
        // The API reports the combined name; show it under the first name input.
        setErrors({ ...fieldErrors, firstName: fieldErrors.name })
      }
    })
  }

  function pickIdImage(event: ChangeEvent<HTMLInputElement>) {
    setIdImageName(event.target.files?.[0]?.name ?? '')
    setErrors(current => ({ ...current, idImage: undefined }))
  }

  const phoneErrorId = `${ids}-phone-error`
  const idImageErrorId = `${ids}-id-image-error`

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

        {role === 'provider' && <AuthField name="city" label="المدينة" autoComplete="address-level2" error={errors.city} />}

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

        {role === 'client' && <div className="auth-field">
          <label className="auth-label" htmlFor={`${ids}-id-image`}>إرفاق صورة الهوية :</label>
          <label className="auth-control auth-file" data-invalid={errors.idImage ? true : undefined}>
            <ImageIcon />
            <span className={idImageName ? 'auth-file-name' : 'auth-placeholder'}>
              {idImageName || 'أضف صورة الهوية'}
            </span>
            <input
              id={`${ids}-id-image`}
              className="auth-visually-hidden"
              name="idImage"
              type="file"
              accept="image/*"
              onChange={pickIdImage}
              aria-invalid={errors.idImage ? true : undefined}
              aria-describedby={errors.idImage ? idImageErrorId : undefined}
            />
          </label>
          {errors.idImage && <p id={idImageErrorId} className="auth-error">{errors.idImage}</p>}
        </div>}

        <button className="auth-submit" type="submit">{pending ? 'جارٍ إنشاء الحساب…' : 'إنشاء حساب'}</button>
      </fieldset>
      <p className="auth-switch">
        لديك حساب بالفعل؟ <Link to="/login" state={{ returnTo }}>تسجيل دخول</Link>
      </p>
    </form>
  )
}
