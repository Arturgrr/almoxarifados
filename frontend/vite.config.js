import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// O proxy deixa front e API na mesma origem em desenvolvimento.
// Assim o cookie de sessão (SameSite=Strict) funciona sem configuração extra.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
})
