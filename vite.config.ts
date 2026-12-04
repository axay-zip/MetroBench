import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
