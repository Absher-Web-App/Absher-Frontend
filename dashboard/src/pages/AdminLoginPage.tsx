import { Alert, Box, Button, Card, CardContent, TextField, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { isApiError } from '../api/errors'
import { BrandMark } from '../components/BrandMark'
import { useAuth } from '../auth/useAuth'
import { SIDEBAR_BG } from '../theme/theme'

const RATE_LIMIT_COOLDOWN_MS = 10_000

/**
 * Optional photo for the left panel. Put an image in src/assets, import it here and
 * assign it (e.g. import loginImage from '../assets/login.jpg'). While null, the
 * panel shows the brand gradient.
 */
const PANEL_IMAGE_URL: string | null = null

interface LocationState {
  from?: string
}

export default function AdminLoginPage() {
  const { status, user, signIn } = useAuth()
  const location = useLocation()
  const from = (location.state as LocationState | null)?.from
  const redirectTo = from && from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
          setFormError('Too many attempts, please wait a moment.')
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
        setFormError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box
      component="main"
      sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: { xs: 2, md: 4 }, bgcolor: 'background.default' }}
    >
      <Card
        sx={{
          width: '100%',
          maxWidth: 960,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          overflow: 'hidden',
          borderRadius: 6,
        }}
      >
        {/* Image / brand section (hidden on small screens) */}
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            position: 'relative',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 520,
            p: 5,
            color: '#FFFFFF',
            overflow: 'hidden',
            background: PANEL_IMAGE_URL
              ? `linear-gradient(rgba(71, 72, 154, 0.55), rgba(71, 72, 154, 0.85)), url(${PANEL_IMAGE_URL}) center / cover`
              : `linear-gradient(160deg, #6A6DBB 0%, ${SIDEBAR_BG} 60%, #3A3B84 100%)`,
          }}
        >
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              width: 320,
              height: 320,
              borderRadius: '50%',
              right: -110,
              top: -90,
              bgcolor: 'rgba(255, 255, 255, 0.1)',
            }}
          />
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              width: 220,
              height: 220,
              borderRadius: '50%',
              left: -70,
              bottom: -60,
              bgcolor: 'rgba(255, 255, 255, 0.08)',
            }}
          />
          <Box sx={{ position: 'relative' }}>
            <BrandMark inverted />
          </Box>
          <Box sx={{ position: 'relative' }}>
            <Typography variant="h2" component="p" sx={{ color: 'inherit', mb: 1 }}>
              Absher Admin
            </Typography>
            <Typography sx={{ color: 'rgba(255, 255, 255, 0.82)', maxWidth: 320 }}>
           
            </Typography>
          </Box>
        </Box>

        {/* Form section */}
        <CardContent sx={{ p: { xs: 3, sm: 5 }, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <Box sx={{ mb: 3, display: { xs: 'block', md: 'none' } }}>
            <BrandMark />
          </Box>
          <Typography variant="h2" component="h1" gutterBottom>
            Admin sign in
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Sign in with your administrator account.
          </Typography>

          {formError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          ) : null}

          <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'grid', gap: 2 }}>
            <TextField
              label="Email"
              type="email"
              name="email"
              autoComplete="username"
              autoFocus
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={Boolean(fieldErrors.email)}
              helperText={fieldErrors.email}
              slotProps={{ htmlInput: { dir: 'ltr' } }}
            />
            <TextField
              label="Password"
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={Boolean(fieldErrors.password)}
              helperText={fieldErrors.password}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={submitting || coolingDown || !email.trim() || !password}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}
