import { defineConfig, devices } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
  ...base,
  testDir: './tests/acceptance',
  testMatch: '**/*.acceptance.ts',
  reporter: [['line'], ['html', { outputFolder: 'artifacts/remaining-report', open: 'never' }]],
  outputDir: 'artifacts/remaining-results',
  projects: [{
    name: 'chromium',
    use: {
      ...devices['Desktop Chrome'],
      channel: 'chrome',
      ignoreHTTPSErrors: true,
      launchOptions: { args: [
        '--no-proxy-server',
        '--host-resolver-rules=MAP wingsgo.local 127.0.0.1,MAP wingside.local 127.0.0.1,MAP wingsgo.vn 127.0.0.1,MAP wingside.vn 127.0.0.1,MAP wingsgroup.vn 127.0.0.1',
      ] },
    },
  }],
  webServer: [],
})
