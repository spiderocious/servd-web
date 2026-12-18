import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { ErrorBoundary } from '@shared/components/error-boundary'
import { routes } from './app.routes'

const router = createBrowserRouter(routes)

export function App() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  )
}
