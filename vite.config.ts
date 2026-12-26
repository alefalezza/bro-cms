import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Used only by the Workers: found late, they would reload the page when they are needed.
  optimizeDeps: { include: ['@astrojs/compiler', 'astro/runtime/server/index.js', 'sucrase', 'libsodium-wrappers'] },
  // Lets the Workers load large libraries on demand.
  worker: { format: 'es' },
})
