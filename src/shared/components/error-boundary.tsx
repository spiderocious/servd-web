import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { useRouteError } from 'react-router-dom'
import { AlertTriangle, RefreshCw } from '@icons'
import { Button } from '@ui/primitives/button'
import { recoverFromChunkLoadError } from '@shared/utils/chunk-reload'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Catches render/lifecycle errors anywhere below it — but note `createBrowserRouter`'s route tree
 * has its own, higher-priority error catching per route (see `RouteErrorBoundary` below, wired via
 * each route's `ErrorBoundary` prop in `app.routes.tsx`). This class component exists as defense in
 * depth for anything rendered outside the router (there is none today, but a future top-level
 * provider error wouldn't otherwise be caught) rather than as the primary catch point.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (recoverFromChunkLoadError(error)) return
    console.error('Unhandled render error:', error, info.componentStack)
  }

  render() {
    if (this.state.error && !recoverFromChunkLoadError(this.state.error)) {
      return <ErrorFallback />
    }
    return this.props.children
  }
}

/**
 * The route-level counterpart: wired onto routes via `ErrorBoundary: RouteErrorBoundary` in
 * `app.routes.tsx`. React Router's data router catches a route's render error (including a failed
 * lazy-chunk `import()`) before it can reach a plain React error boundary higher up the tree, and
 * renders this in the route's place instead — so this, not the class component above, is what
 * actually runs for almost every real error in this app.
 */
export function RouteErrorBoundary() {
  const error = useRouteError()
  if (recoverFromChunkLoadError(error)) return null
  console.error('Unhandled route error:', error)
  return <ErrorFallback />
}

function ErrorFallback() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-page px-6">
      <div className="max-w-[360px] w-full text-center flex flex-col items-center gap-5">
        <div className="w-12 h-12 rounded-full bg-[var(--color-action-destructive)]/10 flex items-center justify-center">
          <AlertTriangle size={24} className="text-[var(--color-action-destructive)]" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[17px] font-semibold text-[var(--color-text-primary)]">Something went wrong</h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            This page hit an unexpected error. Reloading usually fixes it — if it keeps happening,
            let us know what you were doing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => { window.location.href = '/' }}>
            Go home
          </Button>
          <Button
            variant="primary"
            leftIcon={<RefreshCw size={16} aria-hidden="true" />}
            onClick={() => window.location.reload()}
          >
            Reload page
          </Button>
        </div>
      </div>
    </div>
  )
}
