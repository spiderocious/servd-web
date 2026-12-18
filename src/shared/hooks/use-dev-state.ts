import { useSearchParams } from 'react-router-dom'
import { ENV } from '@shared/config/env'

/**
 * Dev-only URL param hook. Only active when VITE_USE_MOCK=true.
 * ?s=empty → forces empty states across pages.
 */
export function useDevState() {
  const [params] = useSearchParams()

  if (!ENV.USE_MOCK) return { isEmpty: false }

  return { isEmpty: params.get('s') === 'empty' }
}
