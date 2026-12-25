// node scripts/make-organizer.ts "Vorname Nachname": gives somebody in the LOCAL database the organizer role.
// docs/betrieb.md has the statement for the live database.
import { findLocalDb } from './lib/local-db.ts';

const name = process.argv[2] ?? '';
const { changes } = findLocalDb().prepare("UPDATE people SET role = 'organizer' WHERE full_name = ? OR display_name = ?").run(name, name);
console.log(changes ? `✓ ${name} hat jetzt die Rolle Organisation.` : `Niemand heißt "${name}".`);
