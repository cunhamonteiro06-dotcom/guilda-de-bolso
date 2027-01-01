import { defineConfig } from '@playwright/test'

// Duas versões do site, servidas em uma subpasta como no GitHub Pages:
// a publicada, e a que usa os emuladores do Firebase (precisam estar ligados: npm run e2e).
const PUBLICADA = 'http://127.0.0.1:4173/guilda-de-bolso/'
const EMULADOR = 'http://127.0.0.1:4174/guilda-de-bolso/'
// O Vite recusa dois servidores no mesmo projeto. Aqui cada um serve uma pasta, então pode.
const servir = (porta: number, pasta: string) =>
  `npx vite preview --base /guilda-de-bolso/ --host 127.0.0.1 --port ${porta} --strictPort --outDir ${pasta} --bypass-lock`

const celular = { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }
const computador = { viewport: { width: 1280, height: 800 } }

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 60_000, // as partidas têm vários aparelhos e demoram mais em máquina fraca
  forbidOnly: !!process.env.CI,
  use: { browserName: 'chromium' },
  projects: [
    { name: 'celular', testMatch: 'inicio.spec.ts', use: { ...celular, baseURL: PUBLICADA } },
    { name: 'computador', testMatch: 'inicio.spec.ts', use: { ...computador, baseURL: PUBLICADA } },
    { name: 'mesa', testMatch: ['mesa.spec.ts', 'historia.spec.ts', 'guia.spec.ts'], use: { ...celular, baseURL: EMULADOR } },
    // Troca as regras do emulador inteiro, então roda sozinho, depois dos outros.
    { name: 'regras-antigas', testMatch: 'regras-antigas.spec.ts', dependencies: ['mesa'], use: { ...celular, baseURL: EMULADOR } },
  ],
  webServer: [
    { command: servir(4173, 'dist'), url: PUBLICADA, reuseExistingServer: !process.env.CI },
    { command: servir(4174, 'dist-emulador'), url: EMULADOR, reuseExistingServer: !process.env.CI },
  ],
})
