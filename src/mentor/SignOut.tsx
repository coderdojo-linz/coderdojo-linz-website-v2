export default function SignOut() {
  async function signOut() {
    await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(
      () => undefined,
    );
    location.assign('/anmelden');
  }
  return (
    <button type="button" className="min-h-12 w-full px-4 text-left font-medium hover:bg-surface-muted" onClick={signOut}>
      Abmelden
    </button>
  );
}
