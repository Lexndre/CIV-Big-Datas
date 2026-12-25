import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/visuel',
  fullyParallel: true,
  timeout: 30_000,
  // Au-delà, les animations de l'accueil se gênent et des tests échouent pour rien.
  workers: 4,
  use: {
    baseURL: 'http://localhost:4173',
    deviceScaleFactor: 1,
    locale: 'fr-FR',
    // Sur Mac, la carte graphique dessine l'accueil animé : sans elle, il occupe tous les cœurs et les tests traînent.
    launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [] },
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
