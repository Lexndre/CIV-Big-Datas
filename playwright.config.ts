import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/visuel',
  fullyParallel: true,
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173', deviceScaleFactor: 1, locale: 'fr-FR' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
