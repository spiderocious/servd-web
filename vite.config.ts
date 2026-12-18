import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@app':      new URL('src', import.meta.url).pathname,
      '@features': new URL('src/features', import.meta.url).pathname,
      '@shared':   new URL('src/shared', import.meta.url).pathname,
      '@ui':       new URL('src/ui', import.meta.url).pathname,
      '@icons':    new URL('src/ui/icons', import.meta.url).pathname,
    },
  },
})
