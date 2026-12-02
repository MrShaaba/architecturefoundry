import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.DIAGRAMFOUNDRY_CHROME || (existsSync(systemChrome) ? systemChrome : undefined);
export default defineConfig({
  testDir: './tests/browser', timeout: 30_000, workers: 1,
  outputDir: '../.artifacts/diagramfoundry-browser',
  use: { baseURL: 'http://127.0.0.1:43173', viewport: { width: 1440, height: 1000 }, launchOptions: { executablePath }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: { command: 'npm run build && node scripts/serve.mjs', env: { PORT: '43173' }, url: 'http://127.0.0.1:43173', reuseExistingServer: false }
});
