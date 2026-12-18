/**
 * After a deploy, the old build's hashed chunk files are gone from the server, but anyone still on
 * the old `index.html` keeps trying to `import()` them — Vite's dynamic imports throw a load error
 * (message/name vary by browser) rather than a normal JS exception. The fix is almost always just
 * a fresh load of the current `index.html`, which points at the new build's chunks.
 */
function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const text = `${error.name} ${error.message}`
  return (
    /Failed to fetch dynamically imported module/i.test(text) ||
    /Importing a module script failed/i.test(text) || // Safari
    /error loading dynamically imported module/i.test(text) ||
    /Unable to preload CSS/i.test(text) ||
    error.name === 'ChunkLoadError'
  )
}

const RELOAD_GUARD_KEY = 'servd:chunk-reload-attempted'

/**
 * Reloads the page exactly once per chunk-load failure, guarded via sessionStorage so a build that
 * is somehow still broken after a reload (bad deploy, CDN cache not yet purged) falls through to
 * the error boundary's fallback UI instead of reload-looping the tab forever.
 */
export function recoverFromChunkLoadError(error: unknown): boolean {
  if (!isChunkLoadError(error)) return false
  if (sessionStorage.getItem(RELOAD_GUARD_KEY)) return false

  sessionStorage.setItem(RELOAD_GUARD_KEY, '1')
  window.location.reload()
  return true
}

/**
 * Clears the guard a few seconds after boot — deliberately not immediately. If the guard were
 * cleared synchronously at startup, a reload that lands back on a build that's *still* broken (bad
 * deploy, CDN not yet purged) would crash again straight away, find the guard already clear, and
 * reload again: an infinite loop. Waiting lets a same-page crash during that window find the guard
 * still set, so it falls through to the fallback screen instead of reloading forever. Once the app
 * has stayed up this long, it's reasonable to treat the reload as having worked.
 */
const GUARD_CLEAR_DELAY_MS = 5000

export function clearChunkReloadGuardAfterBootSettles(): void {
  setTimeout(() => sessionStorage.removeItem(RELOAD_GUARD_KEY), GUARD_CLEAR_DELAY_MS)
}

/**
 * React's ErrorBoundary only catches errors thrown during render/lifecycle. A `React.lazy()` chunk
 * can also fail to load while nothing is actively rendering to receive the rejection — e.g. a route
 * prefetch — which surfaces only as a global `unhandledrejection`. Listen for that case too so a
 * stale chunk gets the same one-time-reload treatment no matter which path it fails on.
 */
export function watchForChunkLoadErrors(): void {
  window.addEventListener('unhandledrejection', (event) => {
    if (recoverFromChunkLoadError(event.reason)) event.preventDefault()
  })
}
