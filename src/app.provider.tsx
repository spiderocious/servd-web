import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ApiError } from '@shared/types/api-error'
import { ThemeProvider } from '@shared/context/theme-context'
import { ToastProvider } from '@shared/context/toast-context'
import { AuthProvider } from '@shared/context/auth-context'
import type { ReactNode } from 'react'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.isUnauthorized()) return false
        return failureCount < 2
      },
    },
  },
})

interface AppProviderProps {
  children: ReactNode
}

export function AppProvider({ children }: Readonly<AppProviderProps>) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
