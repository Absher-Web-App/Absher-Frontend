import { zodResolver } from '@hookform/resolvers/zod'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from '@mui/material'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { isApiError } from '../../api/errors'
import { useAuth } from '../../auth/useAuth'
import { BRAND_PALETTE, UI_COLORS } from '../../theme/brand'
import { fieldSx, labelSx } from './loginFieldStyles'
import { loginSchema } from './loginSchema'
import type { LoginFormValues } from './loginSchema'

const RATE_LIMIT_COOLDOWN_MS = 10_000

export function LoginForm() {
  const { signIn } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [coolingDown, setCoolingDown] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  })

  // MUI's TextField puts `ref` on the root div, so the input ref goes through `inputRef` to let focus-on-error work.
  const { ref: emailRef, ...emailField } = register('email')
  const { ref: passwordRef, ...passwordField } = register('password')

  useEffect(() => {
    if (!coolingDown) return
    const timer = window.setTimeout(() => setCoolingDown(false), RATE_LIMIT_COOLDOWN_MS)
    return () => window.clearTimeout(timer)
  }, [coolingDown])

  async function onSubmit(values: LoginFormValues) {
    setFormError(null)
    try {
      await signIn(values.email, values.password)
      // On success the page redirects because auth state changed.
    } catch (error) {
      if (isApiError(error)) {
        if (error.status === 429) {
          setCoolingDown(true)
          setFormError('محاولات كثيرة جدًا، يرجى الانتظار قليلًا ثم المحاولة مجددًا.')
        } else if (error.status === 400 && error.details.length > 0) {
          let mapped = 0
          for (const detail of error.details) {
            if ((detail.field === 'email' || detail.field === 'password') && detail.message) {
              setError(detail.field, { type: 'server', message: detail.message })
              mapped += 1
            }
          }
          if (mapped === 0) setFormError(error.message)
        } else {
          setFormError(error.message)
        }
      } else {
        setFormError('حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.')
      }
    }
  }

  return (
    <>
      {formError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {formError}
        </Alert>
      ) : null}

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={{ display: 'grid', gap: 2.25 }}>
        <Box>
          <Typography component="label" htmlFor="login-email" sx={labelSx}>
            البريد الإلكتروني
          </Typography>
          <TextField
            id="login-email"
            placeholder="البريد الإلكتروني"
            type="email"
            autoComplete="username"
            autoFocus
            fullWidth
            {...emailField}
            inputRef={emailRef}
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
            sx={fieldSx}
            slotProps={{
              // Addresses are typed left-to-right, but the text hugs the icon on the right.
              htmlInput: { dir: 'ltr', style: { textAlign: 'right' }, 'aria-label': 'البريد الإلكتروني' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Mail size={18} aria-hidden="true" />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>

        <Box>
          <Typography component="label" htmlFor="login-password" sx={labelSx}>
            كلمة السر
          </Typography>
          <TextField
            id="login-password"
            placeholder="كلمة السر"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            fullWidth
            {...passwordField}
            inputRef={passwordRef}
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            sx={fieldSx}
            slotProps={{
              htmlInput: { 'aria-label': 'كلمة السر' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock size={18} aria-hidden="true" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      edge="end"
                      size="small"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={isSubmitting || coolingDown}
          startIcon={isSubmitting ? <CircularProgress size={18} color="inherit" aria-hidden="true" /> : undefined}
          sx={{
            minHeight: 48,
            fontSize: '0.9375rem',
            mt: 4,
            transition: 'background-color 0.2s ease',
            '&&.MuiButton-contained.MuiButton-colorPrimary': {
              bgcolor: BRAND_PALETTE.primary.ink,
              '&:hover, &:active, &.Mui-focusVisible': { bgcolor: BRAND_PALETTE.primary.blue },
              '&.Mui-disabled': { bgcolor: BRAND_PALETTE.primary.ink, color: UI_COLORS.card },
            },
          }}
        >
          {isSubmitting ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}
        </Button>
      </Box>
    </>
  )
}
