import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

/**
 * Un solo origen (D-14): los equipos abren el puerto 5173 y Vite reenvía /api al backend, que solo escucha en el servidor.
 * `changeOrigin: false` conserva el Host del navegador; así el backend no trata la petición como de otro origen.
 */
const proxy = { '/api': { target: process.env.HISTOMED_API ?? 'http://127.0.0.1:8080', changeOrigin: false } }
/** Solo si se entra por un nombre de equipo: Vite rechaza los nombres que no conoce. Las IP se aceptan siempre. */
const allowedHosts = process.env.HISTOMED_HOST ? [process.env.HISTOMED_HOST] : []

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: { port: 5173, strictPort: true, proxy, allowedHosts },
  preview: { host: '0.0.0.0', port: 5173, strictPort: true, proxy, allowedHosts },
})
