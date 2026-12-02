import { Button, Card, CardContent, Typography } from '@mui/material'
import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Called when the user presses Retry, before the boundary resets. */
  onRetry?: () => void
}

interface ErrorBoundaryState {
  error: Error | null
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
      return (
        <Card role="alert">
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h3" component="h2" gutterBottom>
              تعذّر تحميل هذه الصفحة
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2.5 }}>
              حدث خطأ أثناء تحميل هذا القسم، وبقية أقسام لوحة التحكم تعمل بشكل طبيعي. تحقّق من اتصالك بالإنترنت ثم حاول مرة أخرى.
            </Typography>
            <Button variant="contained" onClick={this.handleRetry}>
              إعادة المحاولة
            </Button>
          </CardContent>
        </Card>
      )
    }
    return this.props.children
  }
}
