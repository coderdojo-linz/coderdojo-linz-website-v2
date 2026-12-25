export default function SignOut() {
  async function signOut() {
    await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(
      () => undefined,
    );
    location.assign('/anmelden');
  }
  return (
    <button type="button" className="min-h-11 px-2 text-brand-strong underline" onClick={signOut}>
      Abmelden
    </button>
  );
}
