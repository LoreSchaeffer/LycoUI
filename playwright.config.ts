import {defineConfig, devices} from '@playwright/test';

const docsUrl = 'http://127.0.0.1:4175';
const serveDocs = process.env.LYCO_TEST_DOCS === '1' && !process.env.LYCO_DOCS_TEST_ORIGIN;
if (serveDocs) process.env.LYCO_DOCS_TEST_ORIGIN = docsUrl;
const compatibilitySpec = '**/compatibility.spec.ts';

export default defineConfig({
  testDir: './tests/parity',
  timeout: 30_000,
  projects: [
    ...(['chromium', 'firefox', 'webkit'] as const).map(browserName => ({name: browserName, use: {browserName}})),
    {name: 'android-chromium', testMatch: compatibilitySpec, use: {...devices['Pixel 7'], browserName: 'chromium'}},
    {name: 'ios-webkit', testMatch: compatibilitySpec, use: {...devices['iPhone 13'], browserName: 'webkit'}},
    ...(process.env.LYCO_TEST_BROWSER_CHANNELS === '1'
      ? ['chrome', 'msedge'].map(channel => ({name: channel, testMatch: compatibilitySpec, use: {browserName: 'chromium' as const, channel}}))
      : []),
  ],
  use: {
    baseURL: 'http://127.0.0.1:4174',
  },
  webServer: [
    {
      command: 'npm run build -w @loreschaeffer/lyco-ui && vite --config tests/fixtures/vite.config.ts --host 127.0.0.1 --port 4174 --strictPort',
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    ...(serveDocs ? [{
      command: 'npm run dev -w lyco-ui-docs -- --host 127.0.0.1 --port 4175 --strictPort',
      url: docsUrl,
      reuseExistingServer: false,
      timeout: 120_000,
    }] : []),
  ],
});
