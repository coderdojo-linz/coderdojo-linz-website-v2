// npm run setup: prepares everything for local work. It can be repeated and never overwrites anything.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { viennaClock } from '../src/lib/time.ts';
import { openLocalDb } from './lib/local-db.ts';
import { seed } from './lib/seed.ts';

if (!existsSync('.dev.vars')) {
  writeFileSync(
    '.dev.vars',
    `# Lokale Einstellungen. Diese Datei kommt nie ins Git-Repository.
SITE_URL=http://localhost:4321
BETTER_AUTH_URL=http://localhost:4321
BETTER_AUTH_SECRET=${randomBytes(32).toString('base64url')}

# Echte Anmeldung: Werte aus docs/betrieb.md eintragen. Ein leerer Eintrag blendet den Anbieter aus.
CLUB_TENANT_ID=
MENTOR_GROUP_ID=
ENTRA_CLIENT_ID=
ENTRA_CLIENT_SECRET=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
`,
  );
  console.log('✓ .dev.vars angelegt');
}

const db = openLocalDb();
console.log('✓ Lokale Datenbank ist auf dem neuesten Stand');
const { count } = db.prepare('SELECT count(*) AS count FROM events').get() as { count: number };
if (count === 0) {
  const legacy = JSON.parse(readFileSync('scripts/beispieldaten/termine.json', 'utf8'));
  db.exec(seed(legacy, viennaClock().date).join('\n'));
  console.log('✓ Beispieldaten eingetragen (echte Termine, erfundene Personen)');
}
db.close();
console.log('\nFertig. "npm run dev" startet die Website auf http://localhost:4321');
