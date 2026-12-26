import { expect, it } from 'vitest';
import { toCalendar } from '../../src/lib/calendar';
import { getEvent } from '../../src/lib/events';
import { addEvent, addLocation, addWorkshop } from './helpers';

const NOW = new Date('2027-01-02T10:20:30.456Z');
const file = async (id: string) => toCalendar(await getEvent(id), 'https://intern.example.org/mentoren-bereich', NOW);
/** Undoes the folding of long lines. */
const lines = (text: string) => text.replaceAll('\r\n ', '').split('\r\n');

it('an event keeps its Vienna wall time, in winter and summer', async () => {
  await addLocation();
  const row = { isOnline: false, locationId: 'garage', startTime: '16:00', endTime: '18:00' };
  await addEvent('winter', { ...row, eventDate: '2027-01-08' });
  await addEvent('summer', { ...row, eventDate: '2027-07-09' });
  expect(lines(await file('winter'))).toEqual(
    expect.arrayContaining([
      'TZID:Europe/Vienna',
      'UID:winter@linz.coderdojo.net',
      'DTSTAMP:20270102T102030Z',
      'DTSTART;TZID=Europe/Vienna:20270108T160000',
      'DTEND;TZID=Europe/Vienna:20270108T180000',
      'SUMMARY:CoderDojo Linz',
      'LOCATION:garage\\, Weg 1\\, 4020 Linz',
    ]),
  );
  expect(lines(await file('summer'))).toContain('DTSTART;TZID=Europe/Vienna:20270709T160000');
});

it('an event without a time fills the whole day', async () => {
  await addEvent('e1', { eventDate: '2027-01-31' });
  const text = lines(await file('e1'));
  expect(text).toEqual(expect.arrayContaining(['DTSTART;VALUE=DATE:20270131', 'DTEND;VALUE=DATE:20270201', 'LOCATION:Online']));
});

it('join links and internal notes stay out, because people share their calendars', async () => {
  await addEvent('e1', { internalNote: 'GEHEIM' });
  await addWorkshop('w1', 'e1', { title: 'Scratch; für alle', joinUrl: 'https://example.org/GEHEIM' });
  await addWorkshop('w2', 'e1', { title: 'Entfällt', cancelled: true });
  const text = await file('e1');
  expect(text).not.toContain('GEHEIM');
  expect(lines(text)).toContain('DESCRIPTION:16:00 – 17:00: Scratch\\; für alle\\nhttps://intern.example.org/mentoren-bereich');
});

it('long lines are folded after 75 bytes without breaking a character', async () => {
  const title = 'Löten für Größere 🤖 '.repeat(8).trim();
  await addEvent('e1', { title });
  const text = await file('e1');
  for (const line of text.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  expect(lines(text)).toContain(`SUMMARY:CoderDojo Linz: ${title}`);
});
