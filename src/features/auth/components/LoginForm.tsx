import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useRetryAfter } from "../../../shared/api/useRetryAfter";
import { useLang } from "../../../shared/i18n/i18n";
import { getClientReturnTo, getProviderReturnTo } from "../returnTo";
import { normalizeEmail, supportsPasswordReset } from "../auth.api";
import {
  authErrorMessage,
  focusFirstInvalid,
  hasErrors,
  readForm,
  usePendingSubmit,
  validateEmail,
  type FieldErrors,
} from "../authForm";
import { AdminPortalSignInError, signIn } from "../session";
import { AuthField } from "./AuthField";
import { LockIcon, MailIcon } from "./AuthIcons";

type LoginFormProps = {
  initialEmail?: string;
  returnTo?: string;
  disabled?: boolean;
  /** Signing in as a provider: the sign-up link opens provider registration. */
  provider?: boolean;
};

export function LoginForm({
  initialEmail,
  returnTo,
  disabled,
  provider,
}: LoginFormProps) {
  const { tr } = useLang();
  const { pending, run } = usePendingSubmit();
  const [failure, setFailure] = useState<unknown>(null);
  const cooldown = useRetryAfter(failure);
  const message = failure instanceof AdminPortalSignInError
    ? 'حسابات الإدارة تستخدم لوحة تحكم الإدارة. سجّل الدخول بحساب عميل أو مزود خدمة.'
    : failure ? authErrorMessage(failure, "login") : "";
  const [errors, setErrors] = useState<FieldErrors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || cooldown.blocked) return;

    const read = readForm(event);
    const email = normalizeEmail(read("email"));
    const password = read("password");
    const nextErrors: FieldErrors = {
      email: validateEmail(email),
      password: password ? undefined : tr("أدخل كلمة السر.", "Enter your password."),
    };
    setErrors(nextErrors);
    setFailure(null);
    if (hasErrors(nextErrors)) {
      focusFirstInvalid(event.currentTarget, nextErrors);
      return;
    }

    // AuthLayout redirects once the session becomes authenticated.
    void run(async () => {
      try {
        await signIn({ email, password });
      } catch (error) {
        setFailure(error);
      }
    });
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {message && (
        <p className="alert alert--error" role="alert">
          {message}
        </p>
      )}
      {cooldown.blocked && <p className="alert alert--warning" role="status">{tr(`${cooldown.seconds} ث`, `${cooldown.seconds}s`)}</p>}
      <fieldset disabled={pending || disabled || cooldown.blocked}>
        <AuthField
          name="email"
          label={tr("البريد الإلكتروني :", "Email:")}
          placeholder={tr("البريد الإلكتروني", "Email")}
          type="email"
          autoComplete="email"
          defaultValue={initialEmail}
          icon={<MailIcon />}
          error={errors.email}
        />
        <AuthField
          name="password"
          label={tr("كلمة السر :", "Password:")}
          placeholder={tr("كلمة السر", "Password")}
          type="password"
          autoComplete="current-password"
          icon={<LockIcon />}
          error={errors.password}
        />
        {supportsPasswordReset && (
          <Link
            className="auth-forgot"
            to="/forgot-password"
            state={{ returnTo }}
          >
            {tr("نسيت كلمة السر ؟", "Forgot password?")}
          </Link>
        )}
        <button className="auth-submit" type="submit">
          {pending ? tr("جارٍ تسجيل الدخول…", "Signing in…") : tr("تسجيل الدخول", "Sign in")}
        </button>
      </fieldset>
      <p className="auth-switch">
        {tr("ليس لديك حساب بعد؟", "Don't have an account yet?")}{" "}
        <Link
          to={provider ? "/register/provider" : "/register/client"}
          state={{ returnTo: provider ? getProviderReturnTo(returnTo) : getClientReturnTo(returnTo) }}
        >
          {tr("إنشاء حساب", "Create account")}
        </Link>{" "}
      </p>
    </form>
  );
}
