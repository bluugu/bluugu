// Runs the unit tests twice, in two far-apart time zones, to catch date drift.
import { spawnSync } from 'node:child_process'
for (const tz of ['America/Los_Angeles', 'Australia/Sydney']) {
  console.log(`\n=== TZ=${tz} ===`)
  const r = spawnSync('npx', ['vitest', 'run', ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, TZ: tz },
  })
  if (r.status !== 0) process.exit(r.status ?? 1)
}
