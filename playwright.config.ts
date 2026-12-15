import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  workers: 3,
  timeout: 90000,
  use: { baseURL: 'http://127.0.0.1:5173/isc2-AI-Cert-Trainer/', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
    url: 'http://127.0.0.1:5173/isc2-AI-Cert-Trainer/',
    reuseExistingServer: !process.env.CI,
  },
})
