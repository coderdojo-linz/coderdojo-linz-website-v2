import { useState } from 'react';
import { send } from './api';
import { Checkbox, Confirm, MarkdownHint, Select, Status, TextArea, TextField, useRequest, useValues } from './parts';

export interface MentorValue {
  personId: string | null;
  guestName: string | null;
}
export interface WorkshopValues {
  id?: string;
  rev?: string;
  shortCode: string;
  title: string;
  startTime: string;
  endTime: string;
  mode: 'in_person' | 'online';
  joinUrl: string | null;
  targetAudience: string | null;
  description: string | null;
  prerequisites: string | null;
  cancelled: boolean;
  mentors: MentorValue[];
}
interface PersonOption {
  id: string;
  name: string;
}
interface Props {
  eventId: string;
  isOnline: boolean;
  /** Start and end of the event, as a suggestion. */
  times: { start: string; end: string } | null;
  workshops: WorkshopValues[];
  people: PersonOption[];
}

/** "Löten & Elektronik" becomes "Loeten-Elektronik". Used in links such as /termine/#Loeten-Elektronik. */
export const suggestCode = (title: string) =>
  title
    .replace(/[äöüÄÖÜß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' })[c] ?? '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-|-$/g, '');

function Mentors({
  mentors,
  people,
  onChange,
  error,
}: {
  mentors: MentorValue[];
  people: PersonOption[];
  onChange: (mentors: MentorValue[]) => void;
  error?: string | undefined;
}) {
  return (
    <fieldset>
      <legend className="mb-1 font-medium">Wer leitet den Workshop?</legend>
      <ul className="space-y-2">
        {mentors.map((mentor, i) => (
          <li key={i} className="flex gap-2">
            {mentor.personId === null ? (
              <input
                className="feld"
                aria-label={`Name von Gast ${i + 1}`}
                placeholder="Name des Gasts"
                maxLength={80}
                value={mentor.guestName ?? ''}
                onChange={(e) => onChange(mentors.with(i, { personId: null, guestName: e.target.value }))}
              />
            ) : (
              <select
                className="feld"
                aria-label={`Person ${i + 1}`}
                value={mentor.personId}
                onChange={(e) => onChange(mentors.with(i, { personId: e.target.value, guestName: null }))}
              >
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              className="knopf knopf-hell shrink-0 px-4"
              aria-label={`Eintrag ${i + 1} entfernen`}
              onClick={() => onChange(mentors.toSpliced(i, 1))}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="mt-1 mb-0 font-medium text-danger">{error}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <select
          className="feld w-auto! grow"
          aria-label="Person hinzufügen"
          value=""
          onChange={(e) => onChange([...mentors, { personId: e.target.value, guestName: null }])}
        >
          <option value="" disabled>
            + Person hinzufügen
          </option>
          {people
            .filter((p) => !mentors.some((m) => m.personId === p.id))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
        <button type="button" className="knopf knopf-hell" onClick={() => onChange([...mentors, { personId: null, guestName: '' }])}>
          + Gast
        </button>
      </div>
    </fieldset>
  );
}

function WorkshopForm({
  eventId,
  isOnline,
  people,
  workshop,
  onSaved,
  onDeleted,
}: Pick<Props, 'eventId' | 'isOnline' | 'people'> & {
  workshop: WorkshopValues;
  onSaved: (w: WorkshopValues) => void;
  onDeleted: () => void;
}) {
  const { values, change, bind } = useValues(workshop);
  const [deleting, setDeleting] = useState(false);
  const { busy, message, fields, run } = useRequest();
  const code = values.shortCode || suggestCode(values.title);
  const isNew = !workshop.id;

  return (
    <form
      className="space-y-4 pt-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const { id, ...rest } = values;
        const input = { ...rest, shortCode: code, joinUrl: values.mode === 'online' ? values.joinUrl : null };
        const saved = await run(
          () =>
            isNew
              ? send<{ id: string; rev: string }>('POST', `/api/events/${eventId}/workshops`, input)
              : send<{ rev: string }>('PUT', `/api/workshops/${id}`, input),
          'Gespeichert.',
        );
        if (!saved) return;
        change({ rev: saved.rev, shortCode: code });
        onSaved({ ...input, ...(id && { id }), ...saved });
      }}
    >
      <TextField label="Titel" required maxLength={120} {...bind('title')} error={fields['title']} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Beginn" type="time" required {...bind('startTime')} error={fields['startTime']} />
        <TextField label="Ende" type="time" required {...bind('endTime')} error={fields['endTime']} />
      </div>
      {(!isOnline || fields['mode']) && (
        <Select label="Art" value={values.mode} onValue={(mode) => change({ mode: mode as WorkshopValues['mode'] })} error={fields['mode']}>
          <option value="in_person">Vor Ort</option>
          <option value="online">Online</option>
        </Select>
      )}
      {values.mode === 'online' && (
        <TextField
          label="Teilnahmelink"
          type="url"
          placeholder="https://"
          hint="Bei öffentlichen Terminen steht der Link ab 24 Stunden vor dem Workshop auf der Website. Schalte in Zoom den Warteraum ein."
          {...bind('joinUrl')}
          error={fields['joinUrl']}
        />
      )}
      <Mentors
        mentors={values.mentors}
        people={people}
        onChange={(mentors) => change({ mentors })}
        error={fields['mentors'] ?? Object.entries(fields).find(([key]) => key.startsWith('mentors.'))?.[1]}
      />
      <TextField
        label="Für wen?"
        placeholder="ab 8 Jahren, Anfänger"
        maxLength={300}
        {...bind('targetAudience')}
        error={fields['targetAudience']}
      />
      <TextArea label="Beschreibung" hint={MarkdownHint} maxLength={4000} {...bind('description')} error={fields['description']} />
      <TextArea label="Was braucht man dafür?" rows={2} maxLength={2000} {...bind('prerequisites')} error={fields['prerequisites']} />
      <TextField
        label="Kürzel für Links"
        hint={`Der Workshop ist unter /termine/#${code || '…'} zu finden.`}
        maxLength={40}
        {...bind('shortCode')}
        value={code}
        error={fields['shortCode']}
      />
      {!isNew && <Checkbox label="Dieser Workshop entfällt" checked={values.cancelled} onValue={(cancelled) => change({ cancelled })} />}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="knopf" disabled={busy}>
          {isNew ? 'Workshop hinzufügen' : 'Workshop speichern'}
        </button>
        {!isNew && (
          <button type="button" className="knopf knopf-hell" onClick={() => setDeleting(true)}>
            Löschen …
          </button>
        )}
      </div>
      <Status message={message} />
      {deleting && (
        <Confirm
          title="Workshop löschen?"
          action="Löschen"
          onClose={() => setDeleting(false)}
          onConfirm={() => send('DELETE', `/api/workshops/${workshop.id}`, { rev: values.rev }).then(onDeleted)}
        >
          <p>
            „{workshop.title}“ verschwindet von der Website. Wenn der Workshop nur entfällt, setze stattdessen das Häkchen „Dieser Workshop
            entfällt“.
          </p>
        </Confirm>
      )}
    </form>
  );
}

export default function Workshops({ eventId, isOnline, times, workshops, people }: Props) {
  const [list, setList] = useState(workshops);
  const [adding, setAdding] = useState(false);
  const blank: WorkshopValues = {
    shortCode: '',
    title: '',
    startTime: times?.start ?? '',
    endTime: times?.end ?? '',
    mode: isOnline ? 'online' : 'in_person',
    joinUrl: null,
    targetAudience: null,
    description: null,
    prerequisites: null,
    cancelled: false,
    mentors: [],
  };
  const common = { eventId, isOnline, people };
  return (
    <div className="space-y-4">
      {list.length === 0 && !adding && <p>Dieser Termin hat keine eigenen Workshops. Das ist bei den normalen Treffen so üblich.</p>}
      {list.map((workshop) => (
        <details key={workshop.id} className="karte px-4 py-1">
          <summary className="min-h-11 py-2.5 font-medium">
            {workshop.startTime} – {workshop.endTime} {workshop.title}
            {workshop.cancelled && ' (entfällt)'}
            {workshop.mode === 'online' && !workshop.joinUrl && !workshop.cancelled && <strong className="text-danger"> Link fehlt</strong>}
          </summary>
          <WorkshopForm
            {...common}
            workshop={workshop}
            onSaved={(saved) => setList(list.map((w) => (w.id === saved.id ? saved : w)))}
            onDeleted={() => setList(list.filter((w) => w.id !== workshop.id))}
          />
        </details>
      ))}
      {adding ? (
        <div className="karte px-4 py-3">
          <h3 className="m-0 text-lg">Neuer Workshop</h3>
          <WorkshopForm
            {...common}
            workshop={blank}
            onSaved={(saved) => {
              setList([...list, saved].toSorted((a, b) => a.startTime.localeCompare(b.startTime)));
              setAdding(false);
            }}
            onDeleted={() => undefined}
          />
        </div>
      ) : (
        <button type="button" className="knopf knopf-hell" onClick={() => setAdding(true)}>
          + Workshop hinzufügen
        </button>
      )}
    </div>
  );
}
