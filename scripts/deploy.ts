// npm run deploy: puts the finished build into production. GitHub Actions runs it after a merge, see docs/deployment.md.
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { DATABASE_ID, PRODUCTION_URL } from './lib/production.ts';

if (!process.env['GITHUB_ACTIONS']) {
  console.error('Production is deployed only by GitHub Actions, after a pull request was merged. See docs/deployment.md.');
  process.exit(1);
}

const cf = (...args: string[]) => execFileSync('npx', ['cf', ...args], { stdio: 'inherit' });

// The database first: the new code may need it, and the old code can live with it, because migrations only add things.
cf('d1', 'migrations', 'apply', DATABASE_ID);
cf('deploy', '--prebuilt');

// Only reads. Each page needs another part: static files, the database, the sign-in with its secrets.
const PAGES = { '/': 'CoderDojo Linz', '/termine/': 'Termine', '/anmelden': 'Vereinskonto' };
for (const [path, text] of Object.entries(PAGES)) {
  for (let attempt = 1; ; attempt++) {
    const problem = await check(path, text);
    if (!problem) break;
    if (attempt === 5) throw new Error(`${path} does not work in production: ${problem}`);
    await sleep(3000); // a new version needs a moment to arrive everywhere
  }
  console.log(`✓ ${path}`);
}

async function check(path: string, text: string): Promise<string | undefined> {
  try {
    const response = await fetch(new URL(path, PRODUCTION_URL), { signal: AbortSignal.timeout(10_000) });
    if (response.status !== 200) return `status ${response.status}`;
    return (await response.text()).includes(text) ? undefined : `"${text}" is missing`;
  } catch (error) {
    return String(error);
  }
}
