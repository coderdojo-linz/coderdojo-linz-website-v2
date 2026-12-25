import { useState } from 'react';
import { ANSWERS, type AnswerStatus, type AnswerView } from './Answer';
import { send } from './api';
import { Status, useRequest } from './parts';

interface Props {
  eventId: string;
  people: { id: string; name: string }[];
  answers: AnswerView[];
}

function Row({ eventId, person, answer }: { eventId: string; person: Props['people'][number]; answer: AnswerView | undefined }) {
  const [status, setStatus] = useState<AnswerStatus | ''>(answer?.status ?? '');
  const { busy, message, run } = useRequest();
  async function save(next: AnswerStatus) {
    const done = await run(
      () => send('PUT', `/api/events/${eventId}/registrations/${person.id}`, { status: next, comment: answer?.comment ?? null }),
      'Gespeichert.',
    );
    if (done) setStatus(next);
  }
  return (
    <li className="border-b border-line py-2">
      <label className="flex flex-wrap items-center justify-between gap-x-4">
        <span>
          {person.name}
          {answer?.comment && <span className="block text-sm text-ink-soft">„{answer.comment}“</span>}
        </span>
        <select className="feld w-44!" value={status} disabled={busy} onChange={(e) => save(e.target.value as AnswerStatus)}>
          <option value="" disabled>
            Keine Antwort
          </option>
          {ANSWERS.map((a) => (
            <option key={a.status} value={a.status}>
              {a.short}
            </option>
          ))}
        </select>
      </label>
      <Status message={message} />
    </li>
  );
}

/** Organizers enter answers they got by phone or chat, also after the event. */
export default function AnswersForOthers({ eventId, people, answers }: Props) {
  return (
    <ul className="border-t border-line">
      {people.map((person) => (
        <Row key={person.id} eventId={eventId} person={person} answer={answers.find((a) => a.personId === person.id)} />
      ))}
    </ul>
  );
}
