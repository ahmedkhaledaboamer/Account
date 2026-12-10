import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorState } from '@/components/common/error-state'
import { t } from '@/lib/i18n'

interface Props {
  children: ReactNode
}
interface State {
  error: unknown
}

/** Last-resort boundary around the whole app (router handles route-level errors). */
export class AppErrorBoundary extends Component<Props, State> {
  override state: State = { error: null }

  static getDerivedStateFromError(error: unknown): State {
    return { error }
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Unhandled application error', error, info.componentStack)
  }

  override render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-xl p-8">
          <ErrorState
            title={t('حدث خطأ غير متوقع في التطبيق', 'Something went wrong in the app')}
            error={this.state.error}
            onRetry={() => window.location.reload()}
          />
        </div>
      )
    }
    return this.props.children
  }
}
