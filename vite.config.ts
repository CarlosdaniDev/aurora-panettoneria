import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' para o build funcionar em qualquer pasta (GitHub Pages, Vercel, artifact)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
