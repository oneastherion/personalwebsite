import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync } from 'node:fs'

// The resume links appear only once the PDF is in public/ (see site.resume in src/content.js).
const hasResume = existsSync(new URL('./public/juan-gonzalez-flores-resume.pdf', import.meta.url))

export default defineConfig({
  plugins: [react()],
  define: { __HAS_RESUME__: JSON.stringify(hasResume) },
  build: { target: 'es2020', cssCodeSplit: false },
})
