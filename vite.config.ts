import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'

const manuals = ['ISC2_AI_Cert_Unofficial_Book.pdf', 'ISC2_AI_Cert_Unofficial_Book_Slides.pdf']
export default defineConfig({
  base: '/isc2-AI-Cert-Trainer/',
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'aisc-bank', test: /src[/\\]data[/\\]aisc_(?:boss|exams)\.json$/ },
            { name: 'study-content', test: /src[/\\]data[/\\](?!aisc_(?:boss|exams)\.json$)[^/\\]+\.json$/ },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'include-source-pdfs',
      generateBundle() {
        for (const fileName of manuals)
          this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) })
      },
    },
  ],
})
