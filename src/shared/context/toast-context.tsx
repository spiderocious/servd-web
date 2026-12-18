import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { Toast as ToastView } from '@ui/components/toast'

type ToastVariant = 'success' | 'error' | 'info'

interface Toast {
  id: string
  message: string
  variant: ToastVariant
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} })

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = crypto.randomUUID()
    setToasts((prev) => [...prev, { id, message, variant }])
    setTimeout(() => dismiss(id), 3500)
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className="fixed bottom-[24px] right-[24px] z-[9999] flex flex-col items-end gap-[8px] pointer-events-none"
      >
        {toasts.map((t) => (
          <ToastView
            key={t.id}
            type={t.variant}
            message={t.message}
            onDismiss={() => dismiss(t.id)}
            className="pointer-events-auto max-w-[360px] animate-[toast-in_200ms_ease-out]"
          />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
