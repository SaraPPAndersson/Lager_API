import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Vart anropen skickas vidare i utveckling. Kan bytas med miljövariabeln VITE_API_TARGET.
const apiTarget = process.env.VITE_API_TARGET ?? 'https://localhost:7065'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Proxy: webbläsaren pratar bara med Vite (samma origin), och Vite skickar vidare till API:et.
    // Då följer inloggningskakan med, även om Vite kör på http och API:et på https.
    proxy: {
      '/Auth': { target: apiTarget, secure: false },
      '/Products': { target: apiTarget, secure: false },
      '/Deliveries': { target: apiTarget, secure: false },
    },
  },
})
