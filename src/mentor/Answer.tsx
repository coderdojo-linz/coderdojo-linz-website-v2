import { useState } from 'react';
import { send } from './api';
import { Status, TextField, useRequest } from './parts';

export type AnswerStatus = 'yes' | 'maybe' | 'no';
export const ANSWERS: { status: AnswerStatus; label: string; short: string }[] = [
  { status: 'yes', label: 'Ich komme', short: 'Kommt' },
  { status: 'maybe', label: 'Vielleicht', short: 'Vielleicht' },
  { status: 'no', label: 'Ich kann nicht', short: 'Kann nicht' },
];
export interface AnswerView {
  personId: string;
  name: string;
  status: AnswerStatus;
  comment: string | null;
}
interface Props {
  eventId: string;
  me: { id: string; name: string };
  answers: AnswerView[];
  /** Answers are possible until the event starts. */
  open: boolean;
}

/** Three buttons, one tap saves. Below them, who else comes. */
export default function Answer({ eventId, me, answers, open }: Props) {
  const saved = answers.find((a) => a.personId === me.id);
  const [mine, setMine] = useState(saved?.status);
  const [comment, setComment] = useState(saved?.comment ?? '');
  const [editing, setEditing] = useState(false);
  const { busy, message, fields, run } = useRequest();

  async function save(status: AnswerStatus) {
    const done = await run(() => send('PUT', `/api/events/${eventId}/registration`, { status, comment }), 'Gespeichert.');
    if (!done) return;
    setMine(status);
    setEditing(false);
  }

  const others = answers.filter((a) => a.personId !== me.id);
  const all = mine ? [{ personId: me.id, name: 'Du', status: mine, comment: comment || null }, ...others] : others;
  return (
    <div>
      {open && (
        <fieldset className="mt-3">
          <legend className="sr-only">Kommst du?</legend>
          <div className="grid grid-cols-3">
            {ANSWERS.map(({ status, label }) => (
              <button
                key={status}
                type="button"
                aria-pressed={mine === status}
                disabled={busy}
                onClick={() => save(status)}
                className="-ml-px min-h-12 border border-brand-strong px-1 text-[0.95rem] leading-tight font-medium text-brand-strong first:ml-0 hover:bg-surface-muted aria-pressed:bg-brand-strong aria-pressed:text-white"
              >
                {mine === status && '✓ '}
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <Status message={message} />
      {open && mine && !editing && (
        <button type="button" className="min-h-11 text-brand-strong underline" onClick={() => setEditing(true)}>
          {comment ? `Kommentar ändern: „${comment}“` : 'Kommentar hinzufügen'}
        </button>
      )}
      {open && mine && editing && (
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            save(mine);
          }}
        >
          <TextField
            label="Kommentar für die Organisation"
            value={comment}
            onValue={setComment}
            maxLength={300}
            error={fields['comment']}
          />
          <button type="submit" className="knopf" disabled={busy}>
            Kommentar speichern
          </button>
        </form>
      )}
      <dl className="mt-2 space-y-1">
        {ANSWERS.map(({ status, short }) => {
          const people = all.filter((a) => a.status === status);
          if (people.length === 0) return null;
          return (
            <div key={status}>
              <dt className="inline font-semibold">
                {short} ({people.length}):
              </dt>{' '}
              <dd className="inline">
                {people.map((a) => (a.comment && a.personId !== me.id ? `${a.name} („${a.comment}“)` : a.name)).join(', ')}
              </dd>
            </div>
          );
        })}
      </dl>
      {all.length === 0 && <p className="mt-2 mb-0 text-ink-soft">Noch keine Antworten.</p>}
    </div>
  );
}
