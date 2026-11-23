import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// Explicitly selected suites require disposable fixtures; ordinary E2E discovery stays unchanged.
export default defineConfig({
  ...base,
  testDir: './tests/acceptance',
  testMatch: '**/*.acceptance.ts',
  reporter: [['line'], ['html', { outputFolder: 'artifacts/acceptance-report', open: 'never' }]],
  outputDir: 'artifacts/acceptance-results',
  webServer: [],
})
