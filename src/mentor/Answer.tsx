import { useId, useState } from 'react';
import { send } from './api';
import { FIRST_ANSWER } from './OpenAnswers';
import { Status, TextField, useRequest } from './parts';

export type AnswerStatus = 'yes' | 'maybe' | 'no';
/** `tiny` is for the buttons on phones, where all three have to fit beside date and place. */
export const ANSWERS: { status: AnswerStatus; label: string; short: string; tiny: string; pressed: string }[] = [
  {
    status: 'yes',
    label: 'Ich komme',
    short: 'Kommt',
    tiny: 'Ja',
    pressed: 'aria-pressed:bg-brand-strong aria-pressed:text-white',
  },
  {
    status: 'maybe',
    label: 'Vielleicht',
    short: 'Vielleicht',
    tiny: '?',
    pressed: 'aria-pressed:bg-brand-pale aria-pressed:text-brand-dark',
  },
  {
    status: 'no',
    label: 'Kann nicht',
    short: 'Kann nicht',
    tiny: 'Nein',
    pressed: 'aria-pressed:bg-ink-soft aria-pressed:text-white',
  },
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
  /** Cancelled events have no button for the details, everything is visible. */
  foldable: boolean;
}

const coming = (n: number) => (n === 0 ? 'Noch niemand' : n === 1 ? '1 kommt' : `${n} kommen`);

/**
 * Three buttons, one tap saves. A second button shows who else comes. The parts are cells in the grid of
 * MentorEvent.astro, which also shows its own details while this button has aria-expanded="true".
 */
export default function Answer({ eventId, me, answers, open, foldable }: Props) {
  const saved = answers.find((a) => a.personId === me.id);
  const [mine, setMine] = useState(saved?.status);
  const [comment, setComment] = useState(saved?.comment ?? '');
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(!foldable);
  const { busy, message, fields, run } = useRequest();
  const id = useId();

  async function save(status: AnswerStatus) {
    const done = await run(() => send('PUT', `/api/events/${eventId}/registration`, { status, comment }), 'Gespeichert.');
    if (!done) return;
    if (!mine) document.dispatchEvent(new Event(FIRST_ANSWER));
    setMine(status);
    setEditing(false);
  }

  const others = answers.filter((a) => a.personId !== me.id);
  const all = mine ? [{ personId: me.id, name: 'Du', status: mine, comment: comment || null }, ...others] : others;
  const yes = all.filter((a) => a.status === 'yes').length;
  return (
    <>
      {open && (
        <fieldset className="col-start-3 row-start-1 lg:col-start-5">
          <legend className="sr-only">Kommst du?</legend>
          <div className="grid grid-cols-[repeat(3,2.75rem)] sm:grid-cols-[repeat(3,6.75rem)]">
            {ANSWERS.map(({ status, label, tiny, pressed }) => (
              <button
                key={status}
                type="button"
                aria-pressed={mine === status}
                disabled={busy}
                onClick={() => save(status)}
                className={`-ml-px min-h-12 border border-brand-strong text-[0.95rem] leading-tight font-semibold tracking-normal text-brand-strong first:ml-0 hover:bg-surface-muted ${pressed}`}
              >
                <span aria-hidden="true" className="sm:hidden">
                  {mine === status && status === 'yes' ? '✓' : tiny}
                </span>
                <span className="sr-only sm:not-sr-only">
                  {mine === status && <span aria-hidden="true">✓ </span>}
                  {label}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {foldable && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
          className="col-start-2 row-start-2 flex min-h-11 items-center gap-1.5 justify-self-start text-left text-[0.95rem] text-brand-strong lg:col-start-3 lg:row-start-1"
        >
          {coming(yes)}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className={`size-4 fill-none stroke-current stroke-[2.5] ${expanded ? 'rotate-180' : ''}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}
      {/* The buttons already show what was saved. A line for it would move the rows below while somebody answers one after the other. */}
      <div className={message?.kind === 'error' ? 'col-span-2 col-start-2 lg:col-span-4 lg:col-start-2' : 'sr-only'}>
        <Status message={message} />
      </div>
      <div id={id} hidden={!expanded} className="col-span-2 col-start-2 lg:col-span-4 lg:col-start-2">
        <dl className="space-y-1">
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
        {foldable && all.length === 0 && <p className="mb-0 text-ink-soft">Noch keine Antworten.</p>}
        {open && mine && !editing && (
          <button type="button" className="min-h-11 text-left text-brand-strong underline" onClick={() => setEditing(true)}>
            {comment ? `Kommentar ändern: „${comment}“` : 'Kommentar hinzufügen'}
          </button>
        )}
        {open && mine && editing && (
          <form
            className="my-3 max-w-xl space-y-3"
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
      </div>
    </>
  );
}
