import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const django = 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.js'],
  },
  server: {
    proxy: {
      '/api': django,
      '/media': django,
      '^/books/[^/]+/download/': django,
    },
  },
})
