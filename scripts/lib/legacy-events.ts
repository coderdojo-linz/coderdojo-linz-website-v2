export interface LegacyEvent {
  _id: string;
  date: string;
  type: string;
  location: string;
  workshops: unknown[];
}

/** Places of the old system, recognized by the link in the location text. */
export const LOCATIONS = [
  {
    match: /grandgarage\.eu/i,
    id: 'grand-garage',
    name: 'Grand Garage',
    detail: '2. Stock',
    address: 'Peter-Behrens-Platz 6, 4020 Linz',
    website: 'https://grandgarage.eu/',
    start: '16:00',
    end: '18:00',
  },
  {
    match: /wissensturm/i,
    id: 'wissensturm',
    name: 'Wissensturm Linz',
    detail: '9.+12. Stock',
    address: 'Kärntnerstraße 26, 4020 Linz',
    website: 'https://wissensturm.linz.at/',
    start: '16:00',
    end: '18:00',
  },
];

const quote = (value: string | null) => (value === null ? 'NULL' : `'${value.replaceAll("'", "''")}'`);
const maps = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

export const locationSql = () =>
  LOCATIONS.map(
    (l) =>
      `INSERT OR IGNORE INTO locations (id, name, detail, address, website_url, maps_url, default_start, default_end) VALUES (${[l.id, l.name, l.detail, l.address, l.website, maps(`${l.name}, ${l.address}`), l.start, l.end].map(quote).join(', ')});`,
  );

export function importEvents(legacy: LegacyEvent[], { now, id }: { now: string; id: () => string }): string[] {
  const statements = legacy.map((event) => {
    if (event.type !== 'CoderDojo') throw new Error(`Termin ${event._id}: unbekannte Art "${event.type}".`);
    if (event.workshops.length > 0) throw new Error(`Termin ${event._id} hat Workshops. Trage ihn im Mentorenbereich von Hand ein.`);
    const location = LOCATIONS.find((l) => l.match.test(event.location));
    if (!location)
      throw new Error(`Termin ${event._id}: unbekannter Ort "${event.location}". Ergänze ihn in scripts/lib/legacy-events.ts.`);
    // The old API writes the Vienna date as midnight UTC. It is cut off, never converted.
    const date = event.date.slice(0, 10);
    const values = [id(), date, location.start, location.end, location.id, 'published', event._id, id(), now, now].map(quote).join(', ');
    return `INSERT INTO events (id, event_date, start_time, end_time, location_id, status, legacy_id, rev, created_at, updated_at) VALUES (${values}) ON CONFLICT (legacy_id) DO NOTHING;`;
  });
  return [...locationSql(), ...statements];
}
