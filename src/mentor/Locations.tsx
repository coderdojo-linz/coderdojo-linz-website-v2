import { send } from './api';
import { Checkbox, Status, TextField, useRequest, useValues } from './parts';

export interface LocationValues {
  id?: string;
  name: string;
  detail: string | null;
  address: string;
  websiteUrl: string | null;
  mapsUrl: string | null;
  defaultStart: string | null;
  defaultEnd: string | null;
  active: boolean;
}
const EMPTY: LocationValues = {
  name: '',
  detail: null,
  address: '',
  websiteUrl: null,
  mapsUrl: null,
  defaultStart: '16:00',
  defaultEnd: '18:00',
  active: true,
};

function LocationForm({ location: { id, ...initial } }: { location: LocationValues }) {
  const { values, change, bind } = useValues(initial);
  const { busy, message, fields, run } = useRequest();
  const search = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${values.name}, ${values.address}`)}`;
  return (
    <form
      className="space-y-4 py-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const input = { ...values, mapsUrl: values.mapsUrl || search };
        if (await run(() => (id ? send('PUT', `/api/locations/${id}`, input) : send('POST', '/api/locations', input)))) location.reload();
      }}
    >
      <TextField label="Name" required maxLength={80} {...bind('name')} error={fields['name']} />
      <TextField label="Zusatz" placeholder="2. Stock" maxLength={80} {...bind('detail')} error={fields['detail']} />
      <TextField
        label="Adresse"
        required
        maxLength={200}
        placeholder="Straße Nr., PLZ Ort"
        {...bind('address')}
        error={fields['address']}
      />
      <TextField label="Website" type="url" placeholder="https://" {...bind('websiteUrl')} error={fields['websiteUrl']} />
      <TextField
        label="Link zur Karte"
        type="url"
        placeholder="https://"
        hint="Leer lassen: Dann wird nach der Adresse gesucht."
        {...bind('mapsUrl')}
        error={fields['mapsUrl']}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Üblicher Beginn" type="time" {...bind('defaultStart')} error={fields['defaultStart']} />
        <TextField label="Übliches Ende" type="time" {...bind('defaultEnd')} error={fields['defaultEnd']} />
      </div>
      <p className="text-sm text-ink-soft">Die Zeiten sind nur ein Vorschlag für neue Termine. Bestehende Termine ändern sich nicht.</p>
      <Checkbox label="Kann für neue Termine gewählt werden" checked={values.active} onValue={(active) => change({ active })} />
      <button type="submit" className="knopf" disabled={busy}>
        Speichern
      </button>
      <Status message={message} />
    </form>
  );
}

export default function Locations({ locations }: { locations: LocationValues[] }) {
  return (
    <div className="space-y-3">
      {locations.map((location) => (
        <details key={location.id} className="karte px-4 py-1">
          <summary className="min-h-11 py-2">
            <strong>{location.name}</strong>
            {!location.active && ' (nicht mehr in Verwendung)'}
            <span className="block text-sm text-ink-soft">{location.address}</span>
          </summary>
          <LocationForm location={location} />
        </details>
      ))}
      <details className="karte px-4 py-1">
        <summary className="min-h-11 py-2.5 font-medium">+ Ort hinzufügen</summary>
        <LocationForm location={EMPTY} />
      </details>
    </div>
  );
}
