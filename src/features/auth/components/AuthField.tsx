import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import { EyeIcon } from './AuthIcons'

type AuthFieldProps = Omit<ComponentPropsWithoutRef<'input'>, 'id' | 'name'> & {
  name: string
  label: string
  /** Keeps the label for screen readers when a group heading already names the field. */
  hideLabel?: boolean
  icon?: ReactNode
  error?: string
}

export function AuthField({ name, label, hideLabel, icon, error, type = 'text', ...input }: AuthFieldProps) {
  const { tr } = useLang()
  const id = useId()
  const errorId = `${id}-error`
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className="auth-field">
      <label className={hideLabel ? 'auth-visually-hidden' : 'auth-label'} htmlFor={id}>{label}</label>
      <div className="auth-control" data-invalid={error ? true : undefined}>
        {icon}
        <input
          {...input}
          id={id}
          name={name}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        {isPassword && (
          <button
            className="auth-icon-button"
            type="button"
            aria-label={visible ? tr('إخفاء كلمة السر', 'Hide password') : tr('إظهار كلمة السر', 'Show password')}
            aria-controls={id}
            aria-pressed={visible}
            onClick={() => setVisible(current => !current)}
          >
            <EyeIcon crossed={visible} />
          </button>
        )}
      </div>
      {error && <p id={errorId} className="auth-error">{error}</p>}
    </div>
  )
}
