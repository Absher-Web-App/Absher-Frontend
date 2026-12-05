import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useRetryAfter } from "../../../shared/api/useRetryAfter";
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
      password: password ? undefined : "أدخل كلمة السر.",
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
      {cooldown.blocked && <p className="alert alert--warning" role="status">{cooldown.seconds} ث</p>}
      <fieldset disabled={pending || disabled || cooldown.blocked}>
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
        {supportsPasswordReset && (
          <Link
            className="auth-forgot"
            to="/forgot-password"
            state={{ returnTo }}
          >
            نسيت كلمة السر ؟
          </Link>
        )}
        <button className="auth-submit" type="submit">
          {pending ? "جارٍ تسجيل الدخول…" : "تسجيل الدخول"}
        </button>
      </fieldset>
      <p className="auth-switch">
        ليس لديك حساب بعد؟{" "}
        <Link
          to={provider ? "/register/provider" : "/register/client"}
          state={{ returnTo: provider ? getProviderReturnTo(returnTo) : getClientReturnTo(returnTo) }}
        >
          إنشاء حساب
        </Link>{" "}
      </p>
    </form>
  );
}
