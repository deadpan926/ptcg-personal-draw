import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  server: {
    host: 'localhost',
    port: 5174,
    strictPort: true,
  },
})
