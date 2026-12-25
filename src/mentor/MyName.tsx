import { send } from './api';
import { Status, TextField, useRequest, useValues } from './parts';

export default function MyName({ displayName }: { displayName: string }) {
  const { values, bind } = useValues({ displayName });
  const { busy, message, fields, run } = useRequest();
  return (
    <form
      className="space-y-3 py-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => send('PATCH', '/api/me', values), 'Gespeichert.');
      }}
    >
      <TextField
        label="Dein öffentlicher Name"
        hint="Er steht auf der Website, wenn du einen Workshop leitest."
        required
        maxLength={60}
        {...bind('displayName')}
        error={fields['displayName']}
      />
      <button type="submit" className="knopf" disabled={busy}>
        Namen speichern
      </button>
      <Status message={message} />
    </form>
  );
}
