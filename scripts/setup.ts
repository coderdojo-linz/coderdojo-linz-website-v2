// npm run setup: prepares everything for local work. It can be repeated: it adds what is missing and never overwrites anything.
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { viennaClock } from '../src/lib/time.ts';
import { openLocalDb } from './lib/local-db.ts';
import { seed } from './lib/seed.ts';

const SETTINGS = `# Lokale Einstellungen. Diese Datei kommt nie ins Git-Repository.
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

# Spamschutz im Kontaktformular: öffentliche Testschlüssel von Cloudflare, die immer zustimmen (docs/betrieb.md).
TURNSTILE_SITE_KEY=1x00000000000000000000AA
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
`;

if (!existsSync('.dev.vars')) {
  writeFileSync('.dev.vars', SETTINGS);
  console.log('✓ .dev.vars angelegt');
} else {
  const existing = parseEnv(readFileSync('.dev.vars', 'utf8'));
  const missing = Object.entries(parseEnv(SETTINGS)).filter(([name]) => !(name in existing));
  if (missing.length > 0) {
    appendFileSync('.dev.vars', `\n# Neu dazugekommen\n${missing.map(([name, value]) => `${name}=${value}\n`).join('')}`);
    console.log(`✓ .dev.vars ergänzt: ${missing.map(([name]) => name).join(', ')}`);
  }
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
