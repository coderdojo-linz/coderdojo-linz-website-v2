import { useState } from 'react';
import { formatLong } from '../lib/time';
import { send } from './api';
import {
  Checkbox,
  Confirm,
  Dates,
  Dialog,
  MarkdownHint,
  Select,
  ShareText,
  Status,
  TextArea,
  TextField,
  useRequest,
  useValues,
} from './parts';

export interface LocationOption {
  id: string;
  name: string;
  defaultStart: string | null;
  defaultEnd: string | null;
}
export interface EventValues {
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  title: string | null;
  locationId: string | null;
  otherLocation: string | null;
  isOnline: boolean;
  status: 'draft' | 'published' | 'cancelled';
  mentorsOnly: boolean;
  signupUrl: string | null;
  publicNote: string | null;
  cancelReason: string | null;
  internalNote: string | null;
}
interface Affected {
  name: string;
  status: 'yes' | 'maybe' | 'no';
}
interface Props {
  /** Missing for new events. */
  event?: EventValues & { id: string; rev: string };
  locations: LocationOption[];
  /** Everybody who answered yes or maybe. */
  coming?: Affected[];
  /** An online event has a workshop without a link. */
  missingLink?: boolean;
  publicUrl: string;
}

/** The usual times of the club, for new events. */
const USUAL = { startTime: '16:00', endTime: '18:00' };
const NO_TIMES = { startTime: null, endTime: null };
const EMPTY: EventValues = {
  eventDate: '',
  ...USUAL,
  title: null,
  locationId: null,
  otherLocation: null,
  isOnline: false,
  status: 'draft',
  mentorsOnly: false,
  signupUrl: null,
  publicNote: null,
  cancelReason: null,
  internalNote: null,
};

/** In the list of places. Not a possible id, see slug in locations.ts. */
const OTHER = '*';

export const names = (people: Affected[]) => people.map((p) => (p.status === 'maybe' ? `${p.name} (vielleicht)` : p.name)).join(', ');

export default function EventForm({ event, locations, coming = [], missingLink = false, publicUrl }: Props) {
  const { values, change, bind } = useValues<EventValues>(event ?? EMPTY);
  // Separate from the text, so that it is still there when somebody looks at the other places and comes back.
  const [other, setOther] = useState(!!event?.otherLocation);
  const [dates, setDates] = useState(['']);
  const [rev, setRev] = useState(event?.rev ?? '');
  // The status in the database. The buttons depend on it, not on what somebody just tried.
  const [status, setStatus] = useState(event?.status ?? 'draft');
  const [wasPublic, setWasPublic] = useState(!event?.mentorsOnly);
  const [moved, setMoved] = useState<Affected[]>();
  const [cancelling, setCancelling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<string>();
  const request = useRequest();
  const { fields } = request;

  /** Suggested times only fill in; times typed by hand stay. */
  function suggest(times: Pick<EventValues, 'startTime' | 'endTime'> | undefined) {
    const isNow = (start: string | null, end: string | null) => (values.startTime || null) === start && (values.endTime || null) === end;
    const before = locations.find((l) => l.id === values.locationId);
    const untouched =
      isNow(null, null) || (!event && isNow(USUAL.startTime, USUAL.endTime)) || (before && isNow(before.defaultStart, before.defaultEnd));
    return times && untouched ? times : {};
  }

  function selectLocation(selected: string) {
    setOther(selected === OTHER);
    const after = locations.find((l) => l.id === selected);
    const noTimes = !values.startTime && !values.endTime;
    const times = after?.defaultStart
      ? { startTime: after.defaultStart, endTime: after.defaultEnd }
      : event || noTimes // Somebody emptied the fields, because the time is open too.
        ? undefined
        : USUAL;
    change({ locationId: after?.id ?? null, ...suggest(times) });
  }

  function selectOnline(isOnline: boolean) {
    setOther(false);
    // An online event without times follows its workshops, so a suggestion would only be in the way.
    change({ isOnline, locationId: null, ...suggest(event ? undefined : isOnline ? NO_TIMES : USUAL) });
  }

  const input = (next: EventValues['status']) => ({ ...values, otherLocation: other ? (values.otherLocation ?? '') : null, status: next });

  async function create(next: 'draft' | 'published') {
    const result = await request.run(() => send<{ ids: string[] }>('POST', '/api/events', { ...input(next), dates }));
    if (result) location.assign(result.ids.length === 1 ? `/mentoren-bereich/termine/${result.ids[0]}` : '/mentoren-bereich');
  }

  async function save(next: EventValues['status'], done: string) {
    setMoved(undefined);
    const result = await request.run(
      () => send<{ rev: string; moved: boolean; affected: Affected[] }>('PUT', `/api/events/${event?.id}`, { ...input(next), rev }),
      done,
    );
    if (!result) return false;
    setRev(result.rev);
    setStatus(next);
    setWasPublic(!values.mentorsOnly);
    if (result.moved && next !== 'cancelled') setMoved(result.affected);
    return true;
  }

  async function cancel() {
    if (!(await save('cancelled', 'Der Termin ist abgesagt.'))) return;
    const place = values.isOnline
      ? 'online'
      : other
        ? values.otherLocation?.trim()
        : locations.find((l) => l.id === values.locationId)?.name;
    const details = [values.startTime && `${values.startTime} – ${values.endTime}`, place].filter(Boolean).join(', ');
    const what = values.mentorsOnly ? 'Treffen für Mentorinnen und Mentoren' : 'CoderDojo';
    const more = values.mentorsOnly
      ? `Alle Termine: ${location.origin}/mentoren-bereich`
      : `Bitte sagt es weiter. Alle Termine: ${publicUrl}/termine/`;
    setMessage(
      `Hallo! Unser ${what} am ${formatLong(values.eventDate)}${details && ` (${details})`} muss leider entfallen.\n\nGrund: ${values.cancelReason}\n\n${more}`,
    );
  }

  const locationOptions = locations.map((l) => (
    <option key={l.id} value={l.id}>
      {l.name}
    </option>
  ));

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (event) save(status, 'Gespeichert.');
        else create('published');
      }}
    >
      {event ? (
        <TextField label="Datum" type="date" required {...bind('eventDate')} error={fields['eventDate']} />
      ) : (
        <Dates
          dates={dates}
          onChange={setDates}
          error={fields['dates'] ?? Object.entries(fields).find(([key]) => key.startsWith('dates.'))?.[1]}
        />
      )}
      <Checkbox
        label="Nur für Mentorinnen und Mentoren"
        hint="Der Termin steht nur hier im Mentorenbereich und nie auf der öffentlichen Website."
        checked={values.mentorsOnly}
        onValue={(mentorsOnly) => change({ mentorsOnly })}
      />
      <Checkbox label="Findet online statt" checked={values.isOnline} onValue={selectOnline} />
      {fields['isOnline'] && <p className="font-medium text-danger">{fields['isOnline']}</p>}
      {!values.isOnline && (
        <Select label="Ort" value={other ? OTHER : (values.locationId ?? '')} onValue={selectLocation} error={fields['locationId']}>
          <option value="">Noch offen</option>
          {locationOptions}
          <option value={OTHER}>Anderer Ort …</option>
        </Select>
      )}
      {!values.isOnline && other && (
        <TextField
          label="Name und Adresse"
          hint={
            values.mentorsOnly ? 'Nur für angemeldete Mentorinnen und Mentoren zu sehen.' : 'Steht genau so auf der öffentlichen Website.'
          }
          maxLength={200}
          {...bind('otherLocation')}
          error={fields['otherLocation']}
        />
      )}
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Beginn" type="time" {...bind('startTime')} error={fields['startTime']} />
        <TextField label="Ende" type="time" {...bind('endTime')} error={fields['endTime']} />
      </div>
      {values.isOnline && <p className="text-sm text-ink-soft">Ohne eigene Zeiten gilt die Zeit vom ersten bis zum letzten Workshop.</p>}
      <TextField label="Titel (nur bei besonderen Terminen)" maxLength={120} {...bind('title')} error={fields['title']} />
      {/* Both are for families. The texts are kept, in case somebody ticked the box by mistake, and errors stay visible. */}
      {(!values.mentorsOnly || fields['publicNote']) && (
        <TextArea label="Öffentlicher Hinweis" hint={MarkdownHint} maxLength={4000} {...bind('publicNote')} error={fields['publicNote']} />
      )}
      {(!values.mentorsOnly || fields['signupUrl']) && (
        <TextField
          label="Link zur Anmeldung (nur wenn nötig)"
          type="url"
          placeholder="https://"
          {...bind('signupUrl')}
          error={fields['signupUrl']}
        />
      )}
      <TextArea
        label="Interne Notiz"
        hint="Nur für angemeldete Mentorinnen und Mentoren."
        maxLength={4000}
        {...bind('internalNote')}
        error={fields['internalNote']}
      />
      {status === 'cancelled' && (
        <TextField
          label={values.mentorsOnly ? 'Grund der Absage' : 'Grund der Absage (öffentlich)'}
          maxLength={500}
          {...bind('cancelReason')}
          error={fields['cancelReason']}
        />
      )}
      {missingLink && status !== 'cancelled' && (
        <p className="border-l-8 border-[#f8b732] bg-surface-muted px-4 py-3">
          Bei mindestens einem Online-Workshop fehlt noch der Teilnahmelink. Der Termin kann trotzdem veröffentlicht werden.
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-line pt-5">
        {!event && (
          <>
            <button type="submit" className="knopf" disabled={request.busy}>
              {dates.length > 1 ? `${dates.length} Termine veröffentlichen` : 'Veröffentlichen'}
            </button>
            <button type="button" className="knopf knopf-hell" disabled={request.busy} onClick={() => create('draft')}>
              Als Entwurf speichern
            </button>
          </>
        )}
        {event && (
          <button type="submit" className="knopf" disabled={request.busy}>
            Speichern
          </button>
        )}
        {event && status === 'draft' && (
          <button type="button" className="knopf knopf-hell" disabled={request.busy} onClick={() => save('published', 'Veröffentlicht.')}>
            Speichern und veröffentlichen
          </button>
        )}
        {event && status === 'cancelled' && (
          <button
            type="button"
            className="knopf knopf-hell"
            disabled={request.busy}
            onClick={() => save('published', 'Der Termin findet wieder statt.')}
          >
            Absage zurücknehmen
          </button>
        )}
        {event && status === 'published' && (
          <button type="button" className="knopf knopf-gefahr" onClick={() => setCancelling(true)}>
            Termin absagen …
          </button>
        )}
        {event && status === 'draft' && (
          <button type="button" className="knopf knopf-gefahr" onClick={() => setDeleting(true)}>
            Entwurf löschen …
          </button>
        )}
        {event && status === 'cancelled' && (
          <button type="button" className="knopf knopf-gefahr" onClick={() => setDeleting(true)}>
            Termin löschen …
          </button>
        )}
      </div>
      {!cancelling && <Status message={request.message} />}
      {moved && (
        <div role="status" className="border-l-8 border-[#f8b732] bg-surface-muted px-4 py-3">
          <p className="mb-1 font-semibold">
            Der Termin wurde verschoben. Die Antworten bleiben gültig, und niemand wird automatisch verständigt.
          </p>
          <p className="mb-0">{moved.length > 0 ? `Frag bitte nach bei: ${names(moved)}` : 'Bisher hat niemand zugesagt.'}</p>
        </div>
      )}

      {event && deleting && (
        <Confirm
          title={status === 'draft' ? 'Entwurf löschen?' : 'Abgesagten Termin löschen?'}
          action="Löschen"
          onClose={() => setDeleting(false)}
          onConfirm={() => send('DELETE', `/api/events/${event.id}`, { rev }).then(() => location.assign('/mentoren-bereich'))}
        >
          {status === 'draft' ? (
            <p>Der Entwurf wird mit allen Workshops gelöscht. Das lässt sich nicht rückgängig machen.</p>
          ) : (
            <>
              {wasPublic && (
                <p className="font-semibold">
                  Familien sehen auf der Website dann nicht mehr, dass der Termin abgesagt ist. Lösche ihn nur, wenn niemand mehr damit
                  rechnet, zum Beispiel nach einem Test.
                </p>
              )}
              <p>Der Termin wird mit allen Workshops und Antworten gelöscht. Das lässt sich nicht rückgängig machen.</p>
            </>
          )}
        </Confirm>
      )}
      {cancelling && (
        <Dialog title={message ? 'Termin abgesagt' : 'Termin absagen'} onClose={() => setCancelling(false)}>
          {message ? (
            <div className="space-y-4">
              <p>
                Der Termin bleibt mit dem Hinweis „Abgesagt“ {values.mentorsOnly ? 'im Mentorenbereich' : 'auf der Website'}. Verständige
                bitte jetzt die anderen:
              </p>
              <ShareText label="Nachricht für den Chat" title="CoderDojo abgesagt" text={message} />
              <button type="button" className="knopf knopf-hell" onClick={() => setCancelling(false)}>
                Fertig
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="font-semibold">
                Niemand wird automatisch verständigt. Du bekommst nach dem Absagen eine fertige Nachricht für den Chat.
              </p>
              <p>{coming.length > 0 ? `Zugesagt haben: ${names(coming)}` : 'Bisher hat niemand zugesagt.'}</p>
              <TextField
                label={values.mentorsOnly ? 'Grund' : 'Grund (öffentlich zu sehen)'}
                maxLength={500}
                {...bind('cancelReason')}
                error={fields['cancelReason']}
              />
              <div className="flex flex-wrap gap-3">
                <button type="button" className="knopf knopf-gefahr" disabled={request.busy} onClick={cancel}>
                  Termin absagen
                </button>
                <button type="button" className="knopf knopf-hell" onClick={() => setCancelling(false)}>
                  Doch nicht
                </button>
              </div>
              <Status message={request.message} />
            </div>
          )}
        </Dialog>
      )}
    </form>
  );
}
