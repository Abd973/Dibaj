import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    // The backend's CORS allowlist is http://localhost:5173 specifically
    // (CORS_ALLOWED_ORIGINS). Vite would otherwise move to 5174 when that port
    // is taken — a stale dev server, for example — and every API call from the
    // browser would then fail CORS with "تعذر الاتصال بالخادم". Fail loudly here
    // instead of silently starting on an origin the API rejects.
    port: 5173,
    strictPort: true,
  },
})
