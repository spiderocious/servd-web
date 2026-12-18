import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@app':      new URL('src', import.meta.url).pathname,
      '@features': new URL('src/features', import.meta.url).pathname,
      '@shared':   new URL('src/shared', import.meta.url).pathname,
      '@ui':       new URL('src/ui', import.meta.url).pathname,
      '@icons':    new URL('src/ui/icons', import.meta.url).pathname,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    exclude: ['**/node_modules/**', '**/e2e/**'],
  },
})
