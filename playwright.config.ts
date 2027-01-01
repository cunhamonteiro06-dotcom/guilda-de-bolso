import { defineConfig } from '@playwright/test'

// Serve a build em uma subpasta, igual ao GitHub Pages.
const URL_BASE = 'http://127.0.0.1:4173/guilda-de-bolso/'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { baseURL: URL_BASE, browserName: 'chromium' },
  projects: [
    { name: 'celular', use: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true } },
    { name: 'computador', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'npx vite preview --base /guilda-de-bolso/ --host 127.0.0.1 --port 4173 --strictPort',
    url: URL_BASE,
    reuseExistingServer: !process.env.CI,
  },
})
