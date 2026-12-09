import { useId, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router'
import { normalizeEmail, registerClient, registerProvider, resendRegistrationCode } from '../auth.api'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { useLang } from '../../../shared/i18n/i18n'
import type { LoginInput, RegistrationRole } from '../auth.types'
import { submitProviderVerification, validateIdImage, idImageTypes } from '../providerVerification'
import { completeRegistration, signIn } from '../session'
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
import { ImageIcon, LockIcon, MailIcon, PhoneIcon, PinIcon } from './AuthIcons'
import { demoOtpCode } from '../demoOtp'
import { VerifyCodeForm } from './VerifyCodeForm'

const countryCodes = ['+963', '+966', '+971', '+962', '+961', '+20'] as const
const serverFields = ['fullName', 'email', 'phone', 'password', 'city'] as const

type RegisterFormProps = {
  role: RegistrationRole
  returnTo?: string
  disabled?: boolean
  /** Called when the form switches between the details and the emailed-code step. */
  onVerifyingChange?: (verifying: boolean) => void
}

/** A staged sign-up waiting for its emailed code. Kept in memory only. */
type PendingSignup = {
  email: string
  resendCooldownSeconds: number
  /** Lets a provider sign in again to retry the ID upload if it fails after verification. */
  credentials: LoginInput
  idImage: File | null
}

export function RegisterForm({ role, returnTo, disabled, onVerifyingChange }: RegisterFormProps) {
  const { tr } = useLang()
  const { pending, run } = usePendingSubmit()
  const [failure, setFailure] = useState<unknown>(null)
  const cooldown = useRetryAfter(failure)
  const message = failure ? authErrorMessage(failure, 'register') : ''
  const [errors, setErrors] = useState<FieldErrors>({})
  const [idImage, setIdImage] = useState<File | null>(null)
  // Set once the provider account exists, so a retry only signs in and uploads the ID again.
  const [registered, setRegistered] = useState<LoginInput | null>(null)
  const [uploadFailed, setUploadFailed] = useState(false)
  const [pendingSignup, setPendingSignupState] = useState<PendingSignup | null>(null)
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

  function setPendingSignup(next: PendingSignup | null) {
    setPendingSignupState(next)
    onVerifyingChange?.(next !== null)
  }

  /** Step two: the code creates the account and signs in. A provider uploads the ID photo first. */
  async function verifyCode(signup: PendingSignup, code: string) {
    const { idImage: file, credentials } = signup
    let verified = false
    try {
      await completeRegistration({ email: signup.email, code }, file ? async grant => {
        verified = true
        await submitProviderVerification(file, grant.accessToken)
      } : undefined)
    } catch (error) {
      // A wrong or expired code stays on the code step, which shows the error.
      if (!verified) throw error
      // The account exists but the ID upload failed: retry by signing in, as before.
      setRegistered(credentials)
      setFailure(error)
      setUploadFailed(true)
      setPendingSignup(null)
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
      firstName: firstName ? undefined : tr('أدخل الاسم الأول.', 'Enter your first name.'),
      lastName: lastName ? undefined : tr('أدخل الاسم الأخير.', 'Enter your last name.'),
      email: validateEmail(email),
      phone: /^\+[1-9]\d{6,14}$/.test(phone) ? undefined : tr('أدخل رقم هاتف صالحاً.', 'Enter a valid phone number.'),
      city: !city ? tr('أدخل المدينة.', 'Enter your city.') : undefined,
      ...validateNewPassword(password),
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
        const input = { name: firstName + ' ' + lastName, email, phone, password, city }
        const otp = client ? await registerClient(input) : await registerProvider(input)
        setPendingSignup({
          email: otp.email,
          resendCooldownSeconds: otp.resendCooldownSeconds,
          credentials: { email: otp.email, password },
          idImage: client ? null : file,
        })
      } catch (error) {
        const fieldErrors = serverFieldErrors(error, serverFields)
        setFailure(error)
        // The API reports the combined name; show it under the first name input.
        setErrors({ ...fieldErrors, firstName: fieldErrors.fullName })
      }
    })
  }

  const phoneErrorId = `${ids}-phone-error`
  const idLabelId = `${ids}-id-label`
  const idErrorId = `${ids}-id-error`
  const locked = registered !== null

  return (
    <>
    {pendingSignup && (
      <>
        <p className="auth-subtitle">
          {tr('أرسلنا رمز تحقق مكوّناً من 6 أرقام إلى', 'We sent a 6-digit code to')}{' '}
          <bdi dir="ltr">{pendingSignup.email}</bdi>
        </p>
        <VerifyCodeForm
          label={tr('أدخل رمز التحقق المرسل إلى بريدك الالكتروني :', 'Enter the verification code sent to your email:')}
          initialCooldown={pendingSignup.resendCooldownSeconds}
          verifyAction="verify-registration"
          resendAction="resend-registration"
          autoFillCode={demoOtpCode}
          onVerify={code => verifyCode(pendingSignup, code)}
          onResend={async () => (await resendRegistrationCode(pendingSignup.email)).resendCooldownSeconds}
        />
        <p className="auth-switch">
          <button type="button" className="auth-link-button" onClick={() => setPendingSignup(null)}>
            {tr('تعديل البيانات', 'Edit details')}
          </button>
        </p>
      </>
    )}
    {/* Hidden, not removed, during the code step so "Edit details" keeps what was typed. */}
    <form className="auth-form" onSubmit={submit} noValidate hidden={pendingSignup !== null}>
      {uploadFailed ? (
        <p className="alert alert--error" role="alert">
          {tr('تم إنشاء حسابك، لكن تعذّر رفع صورة الهوية.', 'Your account was created, but the ID photo could not be uploaded.')}{' '}
          {message && message + ' '}{tr('أعد المحاولة، ويمكنك اختيار صورة أخرى.', 'Try again; you can choose a different photo.')}
        </p>
      ) : message && <p className="alert alert--error" role="alert">{message}</p>}
      {cooldown.blocked && <p className="alert alert--warning" role="status">{tr(`${cooldown.seconds} ث`, `${cooldown.seconds}s`)}</p>}
      <fieldset disabled={pending || disabled || cooldown.blocked}>
        <fieldset className="auth-details" disabled={locked}>
        <fieldset className="auth-group">
          <legend className="auth-label">{tr('الاسم الكامل :', 'Full name:')}</legend>
          <div className="auth-row">
            <AuthField name="firstName" label={tr('الاسم الأول', 'First name')} hideLabel placeholder={tr('الاسم الأول', 'First name')} autoComplete="given-name" error={errors.firstName} />
            <AuthField name="lastName" label={tr('الاسم الأخير', 'Last name')} hideLabel placeholder={tr('الاسم الأخير', 'Last name')} autoComplete="family-name" error={errors.lastName} />
          </div>
        </fieldset>

        <AuthField
          name="email"
          label={tr('البريد الإلكتروني :', 'Email:')}
          placeholder={tr('البريد الإلكتروني', 'Email')}
          type="email"
          autoComplete="email"
          icon={<MailIcon />}
          error={errors.email}
        />

        <div className="auth-field">
          <label className="auth-label" htmlFor={`${ids}-phone`}>{tr('رقم الهاتف :', 'Phone number:')}</label>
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
              <select name="countryCode" aria-label={tr('رمز الدولة', 'Country code')} defaultValue="+963" dir="ltr">
                {countryCodes.map(code => <option key={code} value={code}>{code}</option>)}
              </select>
            </div>
          </div>
          {errors.phone && <p id={phoneErrorId} className="auth-error">{errors.phone}</p>}
        </div>

        <AuthField name="city" label={tr('المدينة :', 'City:')} placeholder={tr('المدينة', 'City')} autoComplete="address-level2" icon={<PinIcon />} error={errors.city} />

        <AuthField
          name="password"
          label={tr('كلمة السر :', 'Password:')}
          placeholder={tr('كلمة السر', 'Password')}
          type="password"
          autoComplete="new-password"
          minLength={minPasswordLength}
          icon={<LockIcon />}
          error={errors.password}
        />
        </fieldset>

        {!client && (
          <div className="auth-field">
            <span id={idLabelId} className="auth-label">{tr('إرفاق صورة الهوية :', 'ID photo:')}</span>
            <label className="auth-control auth-file" data-invalid={errors.idImage ? true : undefined}>
              <ImageIcon />
              <span className={idImage ? 'auth-file-name' : 'auth-placeholder'}>{idImage ? idImage.name : tr('أضف صورة الهوية', 'Add a photo of your ID')}</span>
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
          {pending
            ? (locked ? tr('جارٍ رفع صورة الهوية…', 'Uploading ID photo…') : tr('جارٍ إنشاء الحساب…', 'Creating account…'))
            : uploadFailed ? tr('إعادة رفع صورة الهوية', 'Upload ID photo again') : tr('إنشاء حساب', 'Create account')}
        </button>
      </fieldset>
      <p className="auth-switch">
        {tr('لديك حساب بالفعل؟', 'Already have an account?')}{' '}
        <Link to={'/login?role=' + role} state={{ returnTo }}>{tr('تسجيل دخول', 'Sign in')}</Link>
      </p>
    </form>
    </>
  )
}
