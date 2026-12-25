import type { PublicEvent } from './events';
import { formatDotted } from './time';

/**
 * Anchors for links such as /termine/#08.01.2027 and /termine/#Elektronikbasteln, which are used in old messages.
 * The next workshop with a short code gets the plain code, later ones also the date.
 */
export function assignAnchors(events: Pick<PublicEvent, 'eventDate' | 'workshops'>[]) {
  const used = new Set(['events', 'virtualCoderDojos', 'inhalt', 'hauptmenue']);
  const claim = (wanted: string, later = wanted) => {
    let id = used.has(wanted) ? later : wanted;
    for (let n = 2; used.has(id); n++) id = `${later}-${n}`;
    used.add(id);
    return id;
  };
  return events.map((event) => ({
    id: claim(formatDotted(event.eventDate)),
    workshops: event.workshops.map((w) => claim(w.shortCode, `${w.shortCode}-${event.eventDate}`)),
  }));
}
