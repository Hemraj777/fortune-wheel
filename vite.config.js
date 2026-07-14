import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})

function tailwindcss() {
  return {
    name: 'tailwindcss',
    transform(code, id) {
      if (id.endsWith('.css')) {
        return import('tailwindcss').then(m =>
          m.default({ content: ['./index.html', './src/**/*.{js,jsx}'] }).process(code)
        )
      }
    }
  }
}
