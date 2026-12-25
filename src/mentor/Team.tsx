import { useState } from 'react';
import { send } from './api';
import { Checkbox, Confirm, Select, ShareText, Status, TextField, useRequest, useValues } from './parts';

export interface TeamMember {
  id: string;
  displayName: string;
  fullName: string | null;
  role: 'mentor' | 'organizer';
  active: boolean;
  hasLogin: boolean;
  providers: string[];
  invitation: { id: string; until: string; expired: boolean } | null;
  /** Deactivated more than twelve months ago. */
  stale: boolean;
}

const ROLE = { mentor: 'Mentor', organizer: 'Organisation' };
const PROVIDER: Record<string, string> = {
  microsoft: 'Vereinskonto',
  'microsoft-personal': 'Microsoft privat',
  google: 'Google',
  github: 'GitHub',
};
const reload = () => location.reload();

function access(member: TeamMember) {
  if (!member.active) return 'Deaktiviert, kann sich nicht anmelden';
  if (member.hasLogin) return `Login: ${member.providers.map((p) => PROVIDER[p] ?? p).join(', ') || 'vorhanden'}`;
  if (member.invitation) return member.invitation.expired ? 'Einladung abgelaufen' : `Eingeladen, Link gilt bis ${member.invitation.until}`;
  return 'Noch kein Login';
}

const RoleSelect = (props: { value: string; onValue: (role: string) => void }) => (
  <Select label="Rolle" hint="Organisation darf Termine, Orte und das Team bearbeiten." {...props}>
    <option value="mentor">{ROLE.mentor}</option>
    <option value="organizer">{ROLE.organizer}</option>
  </Select>
);

function Member({ member }: { member: TeamMember }) {
  const { values, change, bind } = useValues({
    displayName: member.displayName,
    fullName: member.fullName,
    role: member.role,
    active: member.active,
  });
  const [link, setLink] = useState<string>();
  const [question, setQuestion] = useState<'reset' | 'delete'>();
  const [keepName, setKeepName] = useState(true);
  const { busy, message, fields, run } = useRequest();
  const name = member.fullName ?? member.displayName;

  return (
    <li className="karte px-4 py-1">
      <details>
        <summary className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
          <span>
            <strong>{name}</strong>
            <span className="block text-sm text-ink-soft">{access(member)}</span>
            {member.stale && (
              <span className="block text-sm font-medium text-danger">Seit über 12 Monaten deaktiviert. Bitte löschen.</span>
            )}
          </span>
          {member.role === 'organizer' && <span className="marke bg-brand-strong">{ROLE.organizer}</span>}
        </summary>
        <form
          className="space-y-4 py-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => send('PATCH', `/api/people/${member.id}`, values))) reload();
          }}
        >
          <TextField
            label="Öffentlicher Name"
            hint="Steht auf der Website, wenn die Person einen Workshop leitet."
            required
            maxLength={60}
            {...bind('displayName')}
            error={fields['displayName']}
          />
          <TextField
            label="Voller Name"
            hint="Nur im Mentorenbereich zu sehen."
            maxLength={120}
            {...bind('fullName')}
            error={fields['fullName']}
          />
          <RoleSelect {...bind('role')} />
          <Checkbox
            label="Aktiv"
            hint="Wer nicht aktiv ist, verliert sofort den Zugang."
            checked={values.active}
            onValue={(active) => change({ active })}
          />
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="knopf" disabled={busy}>
              Speichern
            </button>
            {member.active && !member.hasLogin && (
              <button
                type="button"
                className="knopf knopf-hell"
                disabled={busy}
                onClick={async () => {
                  const invitation = await run(() => send<{ url: string }>('POST', `/api/people/${member.id}/invitations`));
                  if (invitation) setLink(invitation.url);
                }}
              >
                {member.invitation ? 'Neuen Einladungslink erstellen' : 'Einladungslink erstellen'}
              </button>
            )}
            {member.invitation && !link && (
              <button
                type="button"
                className="knopf knopf-hell"
                disabled={busy}
                onClick={async () => {
                  if (await run(() => send('DELETE', `/api/invitations/${member.invitation?.id}`))) reload();
                }}
              >
                Einladung zurückziehen
              </button>
            )}
            {member.hasLogin && (
              <button type="button" className="knopf knopf-hell" onClick={() => setQuestion('reset')}>
                Login zurücksetzen …
              </button>
            )}
            <button type="button" className="knopf knopf-gefahr" onClick={() => setQuestion('delete')}>
              Löschen …
            </button>
          </div>
          <Status message={message} />
        </form>
        {link && (
          <div className="mb-4 border-l-8 border-[#f8b732] bg-surface-muted px-4 py-3">
            <p>
              Schick diesen Link nur an <strong>{name}</strong>. Er funktioniert einmal und 14 Tage lang. Er wird nur jetzt angezeigt.
            </p>
            <ShareText label="Einladungslink" title="Einladung zum Mentorenbereich" text={link} />
          </div>
        )}
      </details>
      {question === 'reset' && (
        <Confirm
          title="Login zurücksetzen?"
          action="Zurücksetzen"
          onClose={() => setQuestion(undefined)}
          onConfirm={() => send('DELETE', `/api/people/${member.id}/login`).then(reload)}
        >
          <p>
            {name} kann sich mit dem bisherigen Konto nicht mehr anmelden und braucht einen neuen Einladungslink. Name, Rolle und Antworten
            bleiben.
          </p>
        </Confirm>
      )}
      {question === 'delete' && (
        <Confirm
          title={`${name} löschen?`}
          action="Endgültig löschen"
          onClose={() => setQuestion(undefined)}
          onConfirm={() => send('DELETE', `/api/people/${member.id}`, { keepName }).then(reload)}
        >
          <p>Name, Login und alle Antworten werden gelöscht. Das lässt sich nicht rückgängig machen.</p>
          <Checkbox label={`„${member.displayName}“ bei Workshops als Text stehen lassen`} checked={keepName} onValue={setKeepName} />
          {member.providers.includes('microsoft') && (
            <p className="mt-3 font-medium">
              Nimm die Person vorher aus der Mentorengruppe in Microsoft. Sonst wird sie bei der nächsten Anmeldung neu angelegt.
            </p>
          )}
        </Confirm>
      )}
    </li>
  );
}

function NewMember() {
  const { values, bind } = useValues({ displayName: '', fullName: '', role: 'mentor' });
  const { busy, message, fields, run } = useRequest();
  return (
    <details className="karte px-4 py-1">
      <summary className="min-h-11 py-2.5 font-medium">+ Person hinzufügen</summary>
      <form
        className="space-y-4 py-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => send('POST', '/api/people', values))) reload();
        }}
      >
        <TextField
          label="Öffentlicher Name"
          hint="Meist der Vorname. Steht auf der Website, wenn die Person einen Workshop leitet."
          required
          maxLength={60}
          {...bind('displayName')}
          error={fields['displayName']}
        />
        <TextField
          label="Voller Name"
          hint="Nur im Mentorenbereich zu sehen."
          maxLength={120}
          {...bind('fullName')}
          error={fields['fullName']}
        />
        <RoleSelect {...bind('role')} />
        <button type="submit" className="knopf" disabled={busy}>
          Hinzufügen
        </button>
        <Status message={message} />
      </form>
    </details>
  );
}

export default function Team({ people }: { people: TeamMember[] }) {
  return (
    <div className="space-y-4">
      <NewMember />
      <ul className="space-y-3">
        {people.map((member) => (
          <Member key={member.id} member={member} />
        ))}
      </ul>
    </div>
  );
}
