import { useState } from 'react';
import { ShareText } from './parts';
import SignIn, { type Provider } from './SignIn';

/** Reads the secret from the address and removes it there, so that it does not stay in the history. */
function takeToken() {
  const token = location.hash.slice(1);
  if (token) history.replaceState(null, '', location.pathname);
  return token;
}

export default function Invitation({ providers }: { providers: Provider[] }) {
  const [token] = useState(takeToken);
  if (!/^[\w-]{20,}$/.test(token)) {
    return <p>Dieser Link ist nicht vollständig. Öffne ihn bitte noch einmal aus der Nachricht, die du bekommen hast.</p>;
  }
  return (
    <div className="space-y-6">
      <p>Wähle das Konto, mit dem du dich in Zukunft anmelden möchtest. Der Link funktioniert nur einmal.</p>
      <SignIn providers={providers} invite={token} />
      <details className="karte px-4 py-1">
        <summary className="min-h-11 py-2.5 font-medium">Die Anmeldung klappt nicht?</summary>
        <div className="py-3">
          <p>
            Hast du den Link in einer Chat-App geöffnet? Google erlaubt die Anmeldung in solchen eingebauten Browsern nicht. Kopiere den
            Link und füge ihn in Chrome, Safari oder Firefox ein.
          </p>
          <ShareText label="Dein Einladungslink" title="Einladung" text={`${location.origin}/einladung#${token}`} />
        </div>
      </details>
    </div>
  );
}
