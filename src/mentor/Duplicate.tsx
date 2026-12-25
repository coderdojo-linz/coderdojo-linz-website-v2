import { useState } from 'react';
import { send } from './api';
import { Checkbox, Dates, Status, useRequest } from './parts';

/** Copies an event with all its workshops to other dates. */
export default function Duplicate({ eventId, hasJoinLinks }: { eventId: string; hasJoinLinks: boolean }) {
  const [dates, setDates] = useState(['']);
  const [publish, setPublish] = useState(false);
  const { busy, message, fields, run } = useRequest();
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const result = await run(() => send<{ ids: string[] }>('POST', `/api/events/${eventId}/duplicate`, { dates, publish }));
        if (result) location.assign(result.ids.length === 1 ? `/mentoren-bereich/termine/${result.ids[0]}` : '/mentoren-bereich');
      }}
    >
      <p>Der Termin wird mit allen Workshops kopiert, aber ohne Antworten.</p>
      {hasJoinLinks && (
        <p className="border-l-8 border-[#f8b732] bg-surface-muted px-4 py-3">
          Auch die Teilnahmelinks werden kopiert. Prüfe danach, ob sie für das neue Datum noch stimmen.
        </p>
      )}
      <Dates
        dates={dates}
        onChange={setDates}
        error={fields['dates'] ?? Object.entries(fields).find(([key]) => key.startsWith('dates.'))?.[1]}
      />
      <Checkbox label="Sofort veröffentlichen" hint="Sonst wird ein Entwurf angelegt." checked={publish} onValue={setPublish} />
      <button type="submit" className="knopf" disabled={busy}>
        Termin kopieren
      </button>
      <Status message={message} />
    </form>
  );
}
