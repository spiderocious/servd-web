import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { AppProvider } from './app.provider'

function PageSpinner() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-page">
      <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" role="status" aria-label="Loading" />
    </div>
  )
}

export function AppEntrypoint() {
  return (
    <AppProvider>
      <Suspense fallback={<PageSpinner />}>
        <Outlet />
      </Suspense>
    </AppProvider>
  )
}
