import { execFileSync } from 'node:child_process'

async function globalSetup() {
  const res = await fetch('http://localhost:8090/healthz').catch(() => null)
  if (!res || !res.ok) {
    throw new Error(
      'Local backend not reachable at http://localhost:8090/healthz. ' +
        'Start it per ai-engineering/sprints/004-17-12-2026-frontend-integration/frontend/backend-integration.md §8.',
    )
  }

  // The backend's /auth/* rate limiter is a fixed 5-requests-per-10-minutes window per IP
  // (flagged.md FLAG-10). Each spec file keeps itself under that budget in isolation, but the
  // full suite runs ~9 files back-to-back from this machine's one IP, which collectively blows
  // past 5 within the first couple of files. Flushing the counter once before the whole run
  // starts gives every file in this run a clean budget (notice.md NOTE-33) — it does not help a
  // suite much larger than this one, but matches today's file count.
  try {
    execFileSync('redis-cli', ['DEL', 'rl:auth:::1'])
  } catch {
    // best-effort: if redis-cli isn't on PATH here, the suite just runs with whatever budget
    // is already left, same as before this existed.
  }
}

export default globalSetup
