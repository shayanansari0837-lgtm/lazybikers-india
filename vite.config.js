import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Allow the public Cloudflare Tunnel address (https://xxxx.trycloudflare.com)
    // so the site can be shared with devices outside this Wi-Fi network.
    allowedHosts: ['.trycloudflare.com'],
  },
})
