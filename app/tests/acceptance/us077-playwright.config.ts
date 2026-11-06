import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: 'us077-conversion.acceptance.ts',
  timeout: 45000,
  expect: { timeout: 10000 },
  workers: 1,
  retries: 0,
  reporter: [['list']],
  outputDir: './us077-results',
  use: {
    baseURL: process.env.US077_LOCAL_ORIGIN || 'https://wingsgo.vn',
    ignoreHTTPSErrors: true,
    channel: 'chrome',
    launchOptions: {
      args: ['--no-proxy-server', '--ignore-certificate-errors', '--host-resolver-rules=MAP wingsgo.vn 127.0.0.1,MAP wingsgo.local 127.0.0.1'],
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
})
