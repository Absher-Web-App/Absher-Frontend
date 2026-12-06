import { Button, Card, CardContent, Typography } from '@mui/material'
import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Called when the user presses Retry, before the boundary resets. */
  onRetry?: () => void
}

interface ErrorBoundaryState {
  error: Error | null
}

/** Function component so the fallback can use the translation hook (class components cannot). */
function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <Card role="alert">
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h3" component="h2" gutterBottom>
          {t('boundary.title')}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2.5 }}>
          {t('boundary.body')}
        </Typography>
        <Button variant="contained" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      </CardContent>
    </Card>
  )
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page failed to load or render:', error, info.componentStack)
  }

  private handleRetry = () => {
    this.props.onRetry?.()
    this.setState({ error: null })
  }

  render() {
    if (this.state.error) {
      return <ErrorFallback onRetry={this.handleRetry} />
    }
    return this.props.children
  }
}
