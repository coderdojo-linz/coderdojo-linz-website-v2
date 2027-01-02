import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import type { FieldErrors } from '../lib/errors';
import { addDays, formatLong } from '../lib/time';
import { RequestError } from './api';

type Message = { kind: 'ok' | 'error'; text: string };

/** Runs one request at a time and keeps its outcome: message and field errors. */
export function useRequest() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>();
  const [fields, setFields] = useState<FieldErrors>({});
  async function run<T>(request: () => Promise<T>, done?: string): Promise<T | undefined> {
    setBusy(true);
    setMessage(undefined);
    setFields({});
    try {
      const result = await request();
      if (done) setMessage({ kind: 'ok', text: done });
      return result;
    } catch (error) {
      setMessage({
        kind: 'error',
        text: error instanceof RequestError ? error.message : 'Das hat leider nicht geklappt. Bitte versuche es noch einmal.',
      });
      if (error instanceof RequestError) setFields(error.fields);
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, fields, run };
}

export const Status = ({ message }: { message: Message | undefined }) => (
  <p role="status" className={`m-0 font-medium ${message ? 'mt-3' : ''} ${message?.kind === 'error' ? 'text-danger' : 'text-success'}`}>
    {message?.text}
  </p>
);

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
}

function Field({
  label,
  hint,
  error,
  children,
}: FieldProps & {
  children: (attributes: { id: string; className: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode;
}) {
  const id = useId();
  const describedBy = [error && `${id}-fehler`, hint && `${id}-hinweis`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      {children({ id, className: 'feld', 'aria-invalid': !!error, 'aria-describedby': describedBy })}
      {error && (
        <p id={`${id}-fehler`} className="mt-1 mb-0 font-medium text-danger">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hinweis`} className="mt-1 mb-0 text-sm text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}

type Values = Record<string, unknown>;
/** Connects form fields with one state object, without a line of code per field. */
export function useValues<T extends object>(initial: T) {
  const [values, setValues] = useState(initial);
  const change = (patch: Partial<T>) => setValues((old) => ({ ...old, ...patch }));
  const bind = (name: keyof T & string) => ({
    value: ((values as Values)[name] as string | null) ?? '',
    onValue: (value: string) => change({ [name]: value } as unknown as Partial<T>),
  });
  return { values, change, bind };
}

/**
 * What a date or time field contains, the way we write it. The field itself follows the language of the browser, for
 * example 01/04/2027 and 04:00 PM, and a website cannot change that.
 */
function inWords(type: string | undefined, value: string): string | undefined {
  // While somebody types a year, browsers also report years with six digits.
  if (type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return formatLong(value);
  return type === 'time' && value ? `${value} Uhr` : undefined;
}

type InputProps = FieldProps & { value: string; onValue: (value: string) => void } & Omit<
    ComponentProps<'input'>,
    'value' | 'onChange' | 'id'
  >;
export const TextField = ({ label, hint, error, onValue, ...input }: InputProps) => (
  <Field label={label} hint={hint ?? inWords(input.type, input.value)} error={error}>
    {(attributes) => <input {...input} {...attributes} onChange={(e) => onValue(e.target.value)} />}
  </Field>
);

type AreaProps = FieldProps & { value: string; onValue: (value: string) => void; rows?: number; maxLength?: number };
export const TextArea = ({ label, hint, error, onValue, ...area }: AreaProps) => (
  <Field label={label} hint={hint} error={error}>
    {(attributes) => <textarea rows={3} {...area} {...attributes} onChange={(e) => onValue(e.target.value)} />}
  </Field>
);

type SelectProps = FieldProps & { value: string; onValue: (value: string) => void; disabled?: boolean; children: ReactNode };
export const Select = ({ label, hint, error, onValue, children, ...select }: SelectProps) => (
  <Field label={label} hint={hint} error={error}>
    {(attributes) => (
      <select {...select} {...attributes} onChange={(e) => onValue(e.target.value)}>
        {children}
      </select>
    )}
  </Field>
);

export const Checkbox = ({
  label,
  hint,
  checked,
  onValue,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onValue: (checked: boolean) => void;
}) => (
  <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
    <input type="checkbox" className="h-6 w-6 shrink-0 accent-brand-strong" checked={checked} onChange={(e) => onValue(e.target.checked)} />
    <span>
      {label}
      {hint && <span className="block text-sm font-normal text-ink-soft">{hint}</span>}
    </span>
  </label>
);

export const MarkdownHint = 'Formatierung: **fett**, *kursiv*, - Aufzählung, [Text](https://…). Bilder sind nicht möglich.';

/** 1 to 30 dates. The next one is suggested two weeks later, because that is the usual rhythm. */
export function Dates({ dates, onChange, error }: { dates: string[]; onChange: (dates: string[]) => void; error?: string | undefined }) {
  const last = dates.at(-1);
  const id = useId();
  return (
    <fieldset>
      <legend className="mb-1 font-medium">{dates.length > 1 ? `${dates.length} Termine am` : 'Datum'}</legend>
      <ul className="space-y-2">
        {dates.map((date, i) => (
          // The position is the identity here: a date can be empty or occur twice while typing.
          <li key={i}>
            <div className="flex gap-2">
              <input
                type="date"
                required
                aria-label={`Datum ${i + 1}`}
                aria-invalid={!!error}
                aria-describedby={`${id}-${i}`}
                className="feld"
                value={date}
                onChange={(e) => onChange(dates.with(i, e.target.value))}
              />
              {dates.length > 1 && (
                <button
                  type="button"
                  className="knopf knopf-hell shrink-0 px-4"
                  aria-label={`Datum ${i + 1} entfernen`}
                  onClick={() => onChange(dates.toSpliced(i, 1))}
                >
                  ✕
                </button>
              )}
            </div>
            <p id={`${id}-${i}`} className="mt-1 mb-0 text-sm text-ink-soft">
              {inWords('date', date)}
            </p>
          </li>
        ))}
      </ul>
      {error && <p className="mt-1 mb-0 font-medium text-danger">{error}</p>}
      {dates.length < 30 && (
        <button type="button" className="knopf knopf-hell mt-2" onClick={() => onChange([...dates, last ? addDays(last, 14) : ''])}>
          + Weiteres Datum
        </button>
      )}
    </fieldset>
  );
}

/** Text for the chat: copy it, or hand it to an app through the phone's share menu. */
export function ShareText({ label, text, title }: { label: string; text: string; title: string }) {
  const [copied, setCopied] = useState<boolean>();
  const field = useRef<HTMLTextAreaElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      field.current?.select();
      setCopied(false);
    }
  }
  return (
    <div className="space-y-3">
      <Field label={label}>
        {(attributes) => <textarea ref={field} readOnly rows={Math.min(8, Math.ceil(text.length / 36))} value={text} {...attributes} />}
      </Field>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="knopf" onClick={copy}>
          Kopieren
        </button>
        {'share' in navigator && (
          <button type="button" className="knopf knopf-hell" onClick={() => navigator.share({ title, text }).catch(() => undefined)}>
            Teilen …
          </button>
        )}
      </div>
      <p role="status" className="m-0 text-sm">
        {copied === true && 'Kopiert.'}
        {copied === false && 'Kopieren ist hier nicht möglich. Der Text ist markiert, du kannst ihn selbst kopieren.'}
      </p>
    </div>
  );
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-xl overflow-y-auto p-5 shadow-card backdrop:bg-black/60 sm:p-6"
    >
      <h2 id={id} className="mt-0 mb-4 text-left text-[1.4rem] after:hidden!">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

/** A question before something that cannot be undone. */
export function Confirm({
  title,
  action,
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  action: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
  children: ReactNode;
}) {
  const { busy, message, run } = useRequest();
  return (
    <Dialog title={title} onClose={onClose}>
      {children}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="knopf knopf-gefahr" disabled={busy} onClick={() => run(onConfirm)}>
          {action}
        </button>
        <button type="button" className="knopf knopf-hell" onClick={onClose}>
          Doch nicht
        </button>
      </div>
      <Status message={message} />
    </Dialog>
  );
}
