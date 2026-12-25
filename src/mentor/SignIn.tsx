import { useState } from 'react';

export interface Provider {
  id: string;
  label: string;
}

/** Starts the sign-in. Better Auth answers with the provider's address, and the browser continues there. */
export default function SignIn({ providers, invite }: { providers: Provider[]; invite?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function start(provider: string) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          provider,
          callbackURL: '/mentoren-bereich',
          errorCallbackURL: '/anmelden',
          ...(invite && { additionalData: { invite } }),
        }),
      });
      const { url } = (await response.json()) as { url?: string };
      if (!url) throw new Error(String(response.status));
      location.assign(url);
    } catch {
      setError('Die Anmeldung konnte nicht gestartet werden. Bitte warte eine Minute und versuche es noch einmal.');
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      {providers.map((provider) => (
        <button key={provider.id} type="button" className="knopf w-full" disabled={busy} onClick={() => start(provider.id)}>
          {provider.label}
        </button>
      ))}
      <p role="status" className="m-0 font-medium text-danger">
        {error}
      </p>
    </div>
  );
}
