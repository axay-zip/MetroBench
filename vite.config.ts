import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const contentSecurityPolicy =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none';";

// Vite's React refresh preamble is an inline module. The HTTP header applies
// before that script runs, so the dev server has to allow it. Production and
// preview keep script-src 'self'.
const devContentSecurityPolicy = contentSecurityPolicy.replace(
  "script-src 'self'",
  "script-src 'self' 'unsafe-inline'",
);

function devCspAllowsRefreshPreamble(): Plugin {
  return {
    name: 'dev-csp-refresh-preamble',
    apply: 'serve',
    transformIndexHtml(html) {
      return html.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'");
    },
  };
}

export default defineConfig({
  plugins: [react(), devCspAllowsRefreshPreamble(), tailwindcss()],
  server: {
    headers: { 'Content-Security-Policy': devContentSecurityPolicy },
  },
  preview: {
    headers: { 'Content-Security-Policy': contentSecurityPolicy },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@noble/')) return 'pqc-crypto';
          if (id.includes('pdf-lib')) return 'pdf-engine';
          if (id.includes('fflate') || id.includes('qrcode')) return 'zip-qr';
        },
      },
    },
  },
})
