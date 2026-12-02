import { useId, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { normalizeEmail, registerClient, registerProvider } from '../auth.api'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import type { LoginInput, RegistrationRole } from '../auth.types'
import { submitProviderVerification, validateIdImage, idImageTypes } from '../providerVerification'
import { signIn } from '../session'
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
  const [idImage, setIdImage] = useState<File | null>(null)
  // Set once the provider account exists, so a retry only signs in and uploads the ID again.
  const [registered, setRegistered] = useState<LoginInput | null>(null)
  const [uploadFailed, setUploadFailed] = useState(false)
  const ids = useId()
  const client = role === 'client'

  /** Signs the new provider in and uploads the ID photo before the app opens the provider area. */
  async function verifyProvider(credentials: LoginInput, file: File) {
    try {
      // On success the session changes and AuthLayout opens the provider area.
      await signIn(credentials, grant => submitProviderVerification(file, grant.accessToken))
    } catch (error) {
      setFailure(error)
      setUploadFailed(true)
    }
  }

  function pickIdImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null
    setIdImage(file)
    setErrors(current => ({ ...current, idImage: file ? validateIdImage(file) : current.idImage }))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled || cooldown.blocked) return

    const form = event.currentTarget
    const file = idImage
    if (registered) {
      const idError = validateIdImage(file)
      setErrors({ idImage: idError })
      setFailure(null)
      if (idError || !file) {
        focusFirstInvalid(form, { idImage: idError })
        return
      }
      void run(() => verifyProvider(registered, file))
      return
    }

    const read = readForm(event)
    const firstName = read('firstName').trim()
    const lastName = read('lastName').trim()
    const email = normalizeEmail(read('email'))
    const phoneDigits = read('phone').replace(/[\s-]/g, '').replace(/^0+/, '')
    const password = read('password')
    const city = read('city').trim()
    const phone = read('countryCode') + phoneDigits

    const nextErrors: FieldErrors = {
      firstName: firstName ? undefined : 'أدخل الاسم الأول.',
      lastName: lastName ? undefined : 'أدخل الاسم الأخير.',
      email: validateEmail(email),
      phone: /^\+[1-9]\d{6,14}$/.test(phone) ? undefined : 'أدخل رقم هاتف صالحاً.',
      city: !city ? 'أدخل المدينة.' : undefined,
      ...validateNewPassword(password, read('confirmPassword')),
      idImage: client ? undefined : validateIdImage(file),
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
        if (client) {
          await registerClient({ ...input, city })
          navigate('/login?role=' + role, { replace: true, state: { registered: true, email, returnTo } })
          return
        }
        await registerProvider({ ...input, city })
      } catch (error) {
        const fieldErrors = serverFieldErrors(error, serverFields)
        setFailure(error)
        // The API reports the combined name; show it under the first name input.
        setErrors({ ...fieldErrors, firstName: fieldErrors.fullName })
        return
      }
      const credentials = { email, password }
      setRegistered(credentials)
      if (file) await verifyProvider(credentials, file)
    })
  }

  const phoneErrorId = `${ids}-phone-error`
  const idLabelId = `${ids}-id-label`
  const idErrorId = `${ids}-id-error`
  const locked = registered !== null

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {uploadFailed ? (
        <p className="auth-alert" role="alert">
          تم إنشاء حسابك، لكن تعذّر رفع صورة الهوية. {message && message + ' '}أعد المحاولة، ويمكنك اختيار صورة أخرى.
        </p>
      ) : message && <p className="auth-alert" role="alert">{message}</p>}
      {cooldown.blocked && <p role="status">{cooldown.seconds} ث</p>}
      <fieldset disabled={pending || disabled || cooldown.blocked}>
        <fieldset className="auth-details" disabled={locked}>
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
            <div className="auth-control auth-country">
              <select name="countryCode" aria-label="رمز الدولة" defaultValue="+963" dir="ltr">
                {countryCodes.map(code => <option key={code} value={code}>{code}</option>)}
              </select>
            </div>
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
        </fieldset>

        {!client && (
          <div className="auth-field">
            <span id={idLabelId} className="auth-label">إرفاق صورة الهوية :</span>
            <label className="auth-control auth-file" data-invalid={errors.idImage ? true : undefined}>
              <ImageIcon />
              <span className={idImage ? 'auth-file-name' : 'auth-placeholder'}>{idImage ? idImage.name : 'أضف صورة الهوية'}</span>
              <input
                className="auth-visually-hidden"
                type="file"
                name="idImage"
                accept={idImageTypes.join(',')}
                aria-labelledby={idLabelId}
                aria-invalid={errors.idImage ? true : undefined}
                aria-describedby={errors.idImage ? idErrorId : undefined}
                onChange={pickIdImage}
              />
            </label>
            {errors.idImage && <p id={idErrorId} className="auth-error">{errors.idImage}</p>}
          </div>
        )}

        <button className="auth-submit" type="submit">
          {pending ? (locked ? 'جارٍ رفع صورة الهوية…' : 'جارٍ إنشاء الحساب…') : uploadFailed ? 'إعادة رفع صورة الهوية' : 'إنشاء حساب'}
        </button>
      </fieldset>
      <p className="auth-switch">
        لديك حساب بالفعل؟ <Link to={'/login?role=' + role} state={{ returnTo }}>تسجيل دخول</Link>
      </p>
    </form>
  )
}
