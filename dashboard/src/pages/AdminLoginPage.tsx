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
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { isApiError } from '../api/errors'
import loginPromoImage from '../assets/brand/absher-login-promo.png'
import { useAuth } from '../auth/useAuth'
import { BrandMark } from '../components/BrandMark'
import { BRAND_PALETTE, UI_COLORS } from '../theme/brand'

const RATE_LIMIT_COOLDOWN_MS = 10_000

/** Share of the screen taken by the promo image (md and up). Raise it for a bigger image, lower it for a smaller one. */
const PROMO_PANEL_WIDTH = '40%'

interface LocationState {
  from?: string
}

/** Input look: soft field with a hairline border and small label above it. Hover and focus states come from the theme. */
const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '10px',
    bgcolor: UI_COLORS.card,
    '& input': { py: 1.25, fontSize: '0.875rem' },
    // Browser autofill paints its own light-blue box inside the field; make it match the white field instead.
    '& input:-webkit-autofill': {
      WebkitBoxShadow: `0 0 0 100px ${UI_COLORS.card} inset`,
      WebkitTextFillColor: UI_COLORS.text,
      caretColor: UI_COLORS.text,
      borderRadius: 'inherit',
    },
     '& .MuiOutlinedInput-notchedOutline': { borderColor: UI_COLORS.divider },
  
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: BRAND_PALETTE.primary.blueLight },

    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
      borderColor: BRAND_PALETTE.primary.blueLight,
      borderWidth: 2,
    },
    '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: UI_COLORS.error },
  },
  '& .MuiInputAdornment-root': { color: UI_COLORS.textLabel },
} as const

const labelSx = { display: 'block', mb: 0.75, fontSize: '0.8125rem', fontWeight: 600, color: UI_COLORS.textMuted } as const

export default function AdminLoginPage() {
  const { status, user, signIn } = useAuth()
  const location = useLocation()
  const from = (location.state as LocationState | null)?.from
  const redirectTo = from && from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [coolingDown, setCoolingDown] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!coolingDown) return
    const timer = window.setTimeout(() => setCoolingDown(false), RATE_LIMIT_COOLDOWN_MS)
    return () => window.clearTimeout(timer)
  }, [coolingDown])

  if (status === 'authenticated' && user?.role === 'admin') {
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})
    setSubmitting(true)
    try {
      await signIn(email.trim(), password)
      // On success the redirect above runs because auth state changed.
    } catch (error) {
      if (isApiError(error)) {
        if (error.status === 429) {
          setCoolingDown(true)
          setFormError('محاولات كثيرة جدًا، يرجى الانتظار قليلًا ثم المحاولة مجددًا.')
        } else if (error.status === 400 && error.details.length > 0) {
          const next: Record<string, string> = {}
          for (const detail of error.details) {
            if (detail.field && detail.message) next[detail.field] = detail.message
          }
          setFieldErrors(next)
          if (Object.keys(next).length === 0) setFormError(error.message)
        } else {
          setFormError(error.message)
        }
      } else {
        setFormError('حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box component="main" sx={{ minHeight: '100vh', display: 'flex', bgcolor: UI_COLORS.card }}>
      {/* Form column (right in RTL) */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 3, sm: 6 },
          py: 5,
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 420 }}>
          <Box sx={{ mb: 3 }}>
            {/* The logo file is 141 x 67 px, so it is shown at that native size to stay sharp. */}
            <BrandMark height={67} />
          </Box>

          <Typography variant="h1" component="h1" sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem' }, mb: 1 }}>
            أهلاً بعودتك !
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3.5 }}>
            سجّل الدخول بحساب المسؤول للوصول إلى لوحة التحكم.
          </Typography>

          {formError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          ) : null}

          <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'grid', gap: 2.25 }}>
            <Box>
              <Typography component="label" htmlFor="login-email" sx={labelSx}>
                البريد الإلكتروني
              </Typography>
              <TextField
                id="login-email"
                placeholder="البريد الإلكتروني"
                type="email"
                name="email"
                autoComplete="username"
                autoFocus
                required
                fullWidth
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={Boolean(fieldErrors.email)}
                helperText={fieldErrors.email}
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
                name="password"
                autoComplete="current-password"
                required
                fullWidth
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={Boolean(fieldErrors.password)}
                helperText={fieldErrors.password}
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
              disabled={submitting || coolingDown || !email.trim() || !password}
              startIcon={submitting ? <CircularProgress size={18} color="inherit" aria-hidden="true" /> : undefined}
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
              {submitting ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}
            </Button>
          </Box>
        </Box>
      </Box>

      {/* Promotional image panel (left in RTL). Its width is a share of the screen (PROMO_PANEL_WIDTH), and the image
          fills the whole panel; the bottom of the artwork is cropped when the panel is wider than the image. */}
      <Box
        sx={{
          display: { xs: 'none', md: 'block' },
          position: 'relative',
          flex: `0 0 ${PROMO_PANEL_WIDTH}`,
          overflow: 'hidden',
          bgcolor: UI_COLORS.card,
          borderInlineStart: `4px solid ${BRAND_PALETTE.primary.blueLight}`,
        }}
      >
        <Box
          component="img"
          src={loginPromoImage}
          alt="أبشر: مشاويرك علينا، ووقتك إليك"
          width={730}
          height={1024}
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center top',
          }}
        />
      </Box>

      
    </Box>
  )
}