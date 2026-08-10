import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Align local/preview responses with production headers in vercel.json.
// CSP allows Vite HMR (ws:) and 'unsafe-eval' required by the Vite client in dev.
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss: https://wvczdtophefiovlrxyok.supabase.co wss://wvczdtophefiovlrxyok.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Allow sharing the app through tunneling services (cloudflared, localtunnel).
  // The leading dot permits any subdomain of these providers.
  server: {
    allowedHosts: ['.trycloudflare.com', '.loca.lt'],
    headers: securityHeaders,
  },
  preview: {
    allowedHosts: ['.trycloudflare.com', '.loca.lt'],
    headers: securityHeaders,
  },
})
