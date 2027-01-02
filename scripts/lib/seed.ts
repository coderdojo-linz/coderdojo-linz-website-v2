import { addDays } from '../../src/lib/time.ts';
import { importEvents, type LegacyEvent, locationSql } from './legacy-events.ts';

/** Invented people for local work. "npm run dev" offers a sign-in as each of them. */
export const PEOPLE = [
  { id: 'demo-olga', name: 'Olga', full: 'Olga Organisation', role: 'organizer', login: true },
  { id: 'demo-emil', name: 'Emil', full: 'Emil Einteiler', role: 'organizer', login: true },
  { id: 'demo-mia', name: 'Mia', full: 'Mia Mentorin', role: 'mentor', login: true },
  { id: 'demo-max', name: 'Max', full: 'Max Mentor', role: 'mentor', login: true },
  { id: 'demo-nora', name: 'Nora', full: 'Nora Neu', role: 'mentor', login: false },
];

const quote = (value: string | number | null) =>
  value === null ? 'NULL' : typeof value === 'number' ? value : `'${value.replaceAll("'", "''")}'`;
export const insert = (table: string, row: Record<string, string | number | null>) =>
  `INSERT OR IGNORE INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(quote).join(', ')});`;

/** The real upcoming dates of the club, plus one example of everything the old system could not do. */
export function seed(legacy: LegacyEvent[], today: string): string[] {
  const now = `${today}T08:00:00.000Z`;
  const stamp = { rev: 'demo', created_at: now, updated_at: now };
  const ms = Date.parse(now);
  // Fridays, like the real events. The online one is soon, so that its join link can be seen.
  const friday = addDays(today, (12 - new Date(`${today}T00:00:00Z`).getUTCDay()) % 7 || 7);
  let n = 0;
  return [
    ...PEOPLE.flatMap((p) => [
      ...(p.login
        ? [
            insert('user', {
              id: p.id,
              name: p.full,
              email: `${p.name.toLowerCase()}@example.org`,
              email_verified: 1,
              created_at: ms,
              updated_at: ms,
            }),
          ]
        : []),
      insert('people', {
        id: p.id,
        user_id: p.login ? p.id : null,
        display_name: p.name,
        full_name: p.full,
        role: p.role,
        active: 1,
        created_at: now,
        updated_at: now,
      }),
    ]),
    ...locationSql(),
    ...importEvents(legacy, { now, id: () => `import-${++n}` }),
    insert('events', {
      id: 'demo-online',
      event_date: addDays(today, 1),
      title: 'Online-CoderDojo',
      is_online: 1,
      status: 'published',
      public_note: 'Bitte lies vorher unsere [Tipps für Online-CoderDojos](https://linz.coderdojo.net/termine/online-coderdojo-tipps/).',
      ...stamp,
    }),
    insert('workshops', {
      id: 'demo-w1',
      event_id: 'demo-online',
      short_code: 'Scratch',
      title: 'Dein erstes Spiel mit Scratch',
      start_time: '15:00',
      end_time: '16:30',
      mode: 'online',
      join_url: 'https://example.org/beispiel-scratch',
      target_audience: 'ab 8 Jahren, Anfänger',
      description: 'Wir programmieren gemeinsam ein **Fangspiel**. Du brauchst keine Vorkenntnisse.',
      prerequisites: 'Ein Computer mit Webbrowser und Zoom',
      cancelled: 0,
      ...stamp,
    }),
    insert('workshops', {
      id: 'demo-w2',
      event_id: 'demo-online',
      short_code: 'Python',
      title: 'Python für Fortgeschrittene',
      start_time: '16:45',
      end_time: '18:00',
      mode: 'online',
      target_audience: 'ab 12 Jahren',
      description: 'Wir zeichnen Muster mit *Turtle*.',
      cancelled: 0,
      ...stamp,
    }),
    insert('workshop_mentors', { workshop_id: 'demo-w1', position: 0, person_id: 'demo-mia' }),
    insert('workshop_mentors', { workshop_id: 'demo-w1', position: 1, guest_name: 'Gast Gustav' }),
    insert('workshop_mentors', { workshop_id: 'demo-w2', position: 0, person_id: 'demo-max' }),
    insert('events', {
      id: 'demo-absage',
      event_date: addDays(friday, 14),
      start_time: '16:00',
      end_time: '18:00',
      location_id: 'wissensturm',
      status: 'cancelled',
      cancel_reason: 'Der Wissensturm ist an diesem Tag geschlossen.',
      ...stamp,
    }),
    insert('events', {
      id: 'demo-entwurf',
      event_date: addDays(friday, 28),
      start_time: '15:00',
      end_time: '17:00',
      title: 'CoderDojo Spezial: Löten',
      status: 'draft',
      internal_note: 'Ort noch offen, wir warten auf eine Zusage.',
      ...stamp,
    }),
    insert('events', {
      id: 'demo-intern',
      event_date: addDays(friday, 21),
      start_time: '18:00',
      end_time: '20:00',
      title: 'Planung für das nächste Halbjahr',
      other_location: 'Gasthaus Beispiel, Musterstraße 1, 4020 Linz',
      status: 'published',
      mentors_only: 1,
      internal_note: 'Bring deine Ideen für neue Workshops mit.',
      ...stamp,
    }),
    insert('registrations', { event_id: 'demo-online', person_id: 'demo-mia', status: 'yes', updated_at: now, updated_by: 'demo-mia' }),
    insert('registrations', {
      event_id: 'demo-online',
      person_id: 'demo-max',
      status: 'maybe',
      comment: 'Komme vielleicht später',
      updated_at: now,
      updated_by: 'demo-max',
    }),
  ];
}
