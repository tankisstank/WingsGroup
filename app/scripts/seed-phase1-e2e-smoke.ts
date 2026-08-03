import 'dotenv/config'

import { seedPhase1LaunchSmoke } from '../tests/helpers/seedPhase1Launch'

try {
  await seedPhase1LaunchSmoke()
  // Payload's background resources can keep this standalone fixture process alive.
  // The phase-1 runner waits synchronously for this script before launching Playwright.
  process.exit(0)
} catch (error) {
  console.error(error)
  process.exit(1)
}
