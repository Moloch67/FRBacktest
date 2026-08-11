import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Align local/preview responses with production headers in vercel.json.
// The Vite dev/preview server injects an inline preamble script for React Fast
// Refresh, so the dev CSP must allow 'unsafe-inline' scripts (dev only). The
// production CSP in vercel.json stays strict and does NOT allow inline scripts.
const scriptSrc = "script-src 'self' 'unsafe-eval' 'unsafe-inline'"
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy':
    `default-src 'self'; ${scriptSrc}; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss: https://wvczdtophefiovlrxyok.supabase.co wss://wvczdtophefiovlrxyok.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`,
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
