import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app'
import { clearChunkReloadGuardAfterBootSettles, watchForChunkLoadErrors } from '@shared/utils/chunk-reload'

// Once the app has stayed up for a few seconds, treat the last reload (if any) as having worked —
// clear the guard so a later, unrelated chunk failure this session can still trigger its own
// one-time reload instead of being silently skipped.
clearChunkReloadGuardAfterBootSettles()

// Catches a stale chunk failure that happens outside React's render cycle (e.g. a route prefetch),
// which `ErrorBoundary` alone wouldn't see since nothing is actively rendering to receive it.
watchForChunkLoadErrors()

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
