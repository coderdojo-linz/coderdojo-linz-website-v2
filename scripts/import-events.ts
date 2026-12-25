// Turns a saved answer of the old events API into SQL and prints it for review. It never changes a database itself.
//   curl 'https://cdw-planner.azurewebsites.net/api/events?past=false' > termine.json
//   node scripts/import-events.ts termine.json > import.sql
// Known events are skipped (legacy_id), so the import can be repeated.
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { importEvents, type LegacyEvent } from './lib/legacy-events.ts';

const [file] = process.argv.slice(2);
if (!file) {
  console.error('Aufruf: node scripts/import-events.ts <gespeicherte API-Antwort.json>');
  process.exit(1);
}
console.log(
  importEvents(JSON.parse(readFileSync(file, 'utf8')) as LegacyEvent[], { now: new Date().toISOString(), id: randomUUID }).join('\n'),
);
