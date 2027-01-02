// Rules for everything the mentor area sends. Forms and endpoints use the same ones, so this file must not import
// anything that exists only on the server.
import { z } from 'zod';

const trimmed = (max: number, name: string) => z.string().trim().max(max, `${name}: höchstens ${max} Zeichen.`);
const required = (max: number, name: string) => trimmed(max, name).min(1, `${name} fehlt.`);
/** Empty inputs of a form arrive as '' and are stored as NULL. */
const optional = (max: number, name: string) =>
  trimmed(max, name)
    .nullish()
    .transform((v) => v || null);

const isDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
const date = z.string('Das Datum fehlt.').refine((v) => isDate(v) && v >= '2015-01-01' && v < '2100-01-01', 'Das ist kein gültiges Datum.');
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const time = z.string('Die Uhrzeit fehlt.').regex(TIME, 'Das ist keine gültige Uhrzeit.');
const optionalTime = z
  .string()
  .nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || TIME.test(v), 'Das ist keine gültige Uhrzeit.');
const optionalUrl = optional(1000, 'Der Link').refine(
  (v) => v === null || (v.startsWith('https://') && URL.canParse(v)),
  'Der Link muss mit https:// beginnen.',
);

const dates = z
  .array(date)
  .min(1, 'Gib mindestens ein Datum an.')
  .max(30, 'Höchstens 30 Termine auf einmal.')
  .refine((all) => new Set(all).size === all.length, 'Ein Datum kommt doppelt vor.');

const eventFields = z.object({
  startTime: optionalTime,
  endTime: optionalTime,
  title: optional(120, 'Titel'),
  locationId: optional(60, 'Ort'),
  /** NULL: not used. Empty: somebody chose "Anderer Ort" and forgot to write it down. */
  otherLocation: trimmed(200, 'Ort')
    .nullish()
    .transform((v) => v ?? null)
    .refine((v) => v !== '', 'Schreib den Ort hierher oder wähle „Noch offen“.'),
  isOnline: z.boolean(),
  status: z.enum(['draft', 'published', 'cancelled']),
  // No default: a form that forgets it must fail and not make a meeting of the mentors public.
  mentorsOnly: z.boolean(),
  signupUrl: optionalUrl,
  publicNote: optional(4000, 'Öffentlicher Hinweis'),
  cancelReason: optional(500, 'Grund der Absage'),
  internalNote: optional(4000, 'Interne Notiz'),
});

type EventFields = z.infer<typeof eventFields>;
function checkEvent(event: EventFields, ctx: z.RefinementCtx<EventFields>) {
  const problem = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
  if ((event.startTime === null) !== (event.endTime === null))
    problem(event.startTime ? 'endTime' : 'startTime', 'Gib Beginn und Ende an oder keines von beiden.');
  else if (event.startTime && event.endTime && event.startTime >= event.endTime)
    problem('endTime', 'Das Ende muss nach dem Beginn liegen.');
  const hasPlace = !!event.locationId || !!event.otherLocation;
  if (event.isOnline && hasPlace) problem('locationId', 'Ein Online-Termin hat keinen Ort.');
  if (event.locationId && event.otherLocation)
    problem('locationId', 'Wähle einen Ort aus der Liste oder gib einen anderen an, nicht beides.');
  // Families have to know where to go. The mentors can agree on a place later.
  if (event.status !== 'draft' && !event.mentorsOnly && !event.isOnline && !hasPlace)
    problem('locationId', 'Wähle einen Ort, bevor du den Termin veröffentlichst.');
  if (event.status === 'cancelled' && !event.cancelReason)
    problem('cancelReason', event.mentorsOnly ? 'Gib einen Grund an.' : 'Gib einen Grund an. Er ist öffentlich zu sehen.');
}

export const createEventsSchema = eventFields
  .extend({ dates, status: z.enum(['draft', 'published']) })
  .superRefine((event, ctx) => checkEvent(event, ctx as unknown as z.RefinementCtx<EventFields>));
export const updateEventSchema = eventFields
  .extend({ eventDate: date, rev: z.string().min(1) })
  .superRefine((event, ctx) => checkEvent(event, ctx as unknown as z.RefinementCtx<EventFields>));
export const revSchema = z.object({ rev: z.string().min(1) });
export const duplicateSchema = z.object({ dates, publish: z.boolean() });

const mentor = z
  .object({ personId: z.string().max(60).nullish(), guestName: optional(80, 'Name') })
  .transform((m) => (m.personId ? { personId: m.personId, guestName: null } : { personId: null, guestName: m.guestName }))
  .refine((m) => m.personId || m.guestName, 'Wähle eine Person oder gib einen Namen ein.');

const workshopFields = z.object({
  shortCode: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9_-]{2,40}$/,
      'Das Kürzel braucht 2 bis 40 Zeichen und darf nur Buchstaben ohne Umlaute, Ziffern, - und _ enthalten.',
    ),
  title: required(120, 'Titel'),
  startTime: time,
  endTime: time,
  mode: z.enum(['in_person', 'online']),
  joinUrl: optionalUrl,
  targetAudience: optional(300, 'Zielgruppe'),
  description: optional(4000, 'Beschreibung'),
  prerequisites: optional(2000, 'Voraussetzungen'),
  cancelled: z.boolean(),
  mentors: z
    .array(mentor)
    .max(20)
    .refine((all) => new Set(all.map((m) => m.personId ?? m.guestName)).size === all.length, 'Eine Person kommt doppelt vor.'),
});
type WorkshopFields = z.infer<typeof workshopFields>;
function checkWorkshop(workshop: WorkshopFields, ctx: z.RefinementCtx<WorkshopFields>) {
  if (workshop.startTime >= workshop.endTime)
    ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'Das Ende muss nach dem Beginn liegen.' });
  if (workshop.mode === 'in_person' && workshop.joinUrl)
    ctx.addIssue({ code: 'custom', path: ['joinUrl'], message: 'Nur Online-Workshops haben einen Teilnahmelink.' });
}
export const createWorkshopSchema = workshopFields.superRefine(checkWorkshop);
export const updateWorkshopSchema = workshopFields
  .extend({ rev: z.string().min(1) })
  .superRefine((w, ctx) => checkWorkshop(w, ctx as unknown as z.RefinementCtx<WorkshopFields>));

export const registrationSchema = z.object({ status: z.enum(['yes', 'maybe', 'no']), comment: optional(300, 'Kommentar') });

export const locationSchema = z
  .object({
    name: required(80, 'Name'),
    detail: optional(80, 'Zusatz'),
    address: required(200, 'Adresse'),
    websiteUrl: optionalUrl,
    mapsUrl: optionalUrl,
    defaultStart: optionalTime,
    defaultEnd: optionalTime,
    active: z.boolean(),
  })
  .refine((l) => !l.defaultStart || !l.defaultEnd || l.defaultStart < l.defaultEnd, {
    path: ['defaultEnd'],
    message: 'Das Ende muss nach dem Beginn liegen.',
  });

const displayName = required(60, 'Öffentlicher Name');
const role = z.enum(['mentor', 'organizer']);
export const createPersonSchema = z.object({ displayName, fullName: optional(120, 'Voller Name'), role });
export const updatePersonSchema = z.object({ displayName, fullName: optional(120, 'Voller Name'), role, active: z.boolean() }).partial();
/** Workshops either keep the plain name of a deleted person or lose the mention. */
export const deletePersonSchema = z.object({ keepName: z.boolean() });
export const updateMeSchema = z.object({ displayName });

export const contactSchema = z.object({
  email: z.email('Gib bitte eine gültige E-Mail-Adresse an, damit wir dir antworten können.').max(200),
  nachricht: required(5000, 'Nachricht'),
  thema: z.string().max(40).optional(),
  website: z.string().optional(),
  'cf-turnstile-response': z.string().max(2048).optional(),
});

export type CreateEvents = z.output<typeof createEventsSchema>;
export type UpdateEvent = z.output<typeof updateEventSchema>;
export type CreateWorkshop = z.output<typeof createWorkshopSchema>;
export type UpdateWorkshop = z.output<typeof updateWorkshopSchema>;
export type LocationInput = z.output<typeof locationSchema>;
export type RegistrationInput = z.output<typeof registrationSchema>;

/** First message per field, in the form the forms expect. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join('.') || 'form'] ??= issue.message;
  return fields;
}
