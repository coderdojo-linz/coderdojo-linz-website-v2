# Betrieb

Die neue Website läuft lokal und als [Prototyp](#prototyp-auf-cloudflare) auf Cloudflare. Veröffentlichung, Umstellung der Adresse und Sicherungen stehen in den Abschnitten 10 und 11 der [Spezifikation](../specs/2026-12-25-tech-redesign.md) und kommen hierher, sobald sie ausprobiert sind.

## Einstellungen

Lokal stehen alle Einstellungen in `.dev.vars`. Die Datei entsteht mit `npm run setup` und kommt nie ins Repository.

| Einstellung                                  | Bedeutung                                                                                 |
| -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `SITE_URL`                                   | Adresse der öffentlichen Website                                                          |
| `BETTER_AUTH_URL`                            | Adresse des Mentorenbereichs. Steht hier `localhost`, dient eine Adresse für beides       |
| `BETTER_AUTH_SECRET`                         | Zufälliger Text, mit dem Anmeldungen unterschrieben werden. Ein neuer Wert meldet alle ab |
| `CLUB_TENANT_ID`, `MENTOR_GROUP_ID`          | Microsoft-Tenant und Gruppe der Mentoren                                                  |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Schlüssel für den Spamschutz im Kontaktformular                                           |
| `…_CLIENT_ID`, `…_CLIENT_SECRET`             | Zugangsdaten je Anbieter. Ist die `ID` leer, erscheint der Anbieter nicht                 |

## Prototyp auf Cloudflare

Der Prototyp steht unter https://coderdojo-linz-test.coderdojo-net.workers.dev. Wer den Link hat, kann ihn öffnen. Suchmaschinen sollen ihn nicht aufnehmen. Die echte Website und das DNS von `coderdojo.net` sind davon nicht berührt.

- Er hat einen eigenen Worker und eine eigene Datenbank in der EU, beide mit dem Namen `coderdojo-linz-test`. Beides kann man später löschen.
- Website und Mentorenbereich teilen sich hier eine Adresse. Alte Skripte in den Übungsanleitungen könnten deshalb im Namen angemeldeter Personen handeln. **Bitte keine echten Mentorendaten eintragen**, außer den Konten der Testpersonen.
- Anmelden kann man sich nur mit dem Vereinskonto. Dafür gibt es die App-Registrierung **CoderDojo Linz Website (Prototyp)**. Ihr Geheimnis läuft am 25. Dezember 2027 ab.
- Das Kontaktformular ist ausgeschaltet, weil der Versand Einträge im DNS braucht.

Eine neue Fassung veröffentlicht man von Hand:

```
npm run deploy:prototype
```

Davor braucht es einmal je Rechner:

1. `npx cf auth create prototype --no-browser --scopes user:read account:read workers_scripts:write workers:write d1:write workers_tail:read workers_observability:read workers_observability_telemetry:write` und die Bestätigung mit dem angezeigten Code
2. die Datei `.dev.vars.prototype` mit denselben Einträgen wie `.dev.vars` und den Werten des Prototyps. Sie kommt nie ins Repository.

Gibt es neue Migrationen, kommen sie zuerst: `npx cf d1 migrations apply <Datenbank-ID> --profile prototype`. Die ID steht in `cloudflare.config.ts`.

## Echte Anmeldung einrichten

Jeder Anbieter braucht eine Registrierung mit einer Rücksprungadresse. Lokal beginnt sie mit `http://localhost:4321`, später mit der Adresse des Mentorenbereichs.

| Anbieter                | Wo                                                      | Rücksprungadresse              |
| ----------------------- | ------------------------------------------------------- | ------------------------------ |
| Vereinskonto (`ENTRA_`) | Entra, App-Registrierung **nur für den eigenen Tenant** | `/api/auth/callback/microsoft` |
| Google (`GOOGLE_`)      | Google Cloud Console, OAuth-Client „Webanwendung“       | `/api/auth/callback/google`    |
| GitHub (`GITHUB_`)      | GitHub, OAuth App                                       | `/api/auth/callback/github`    |

Beim Vereinskonto muss das Token die Gruppen enthalten: in der App-Registrierung unter „Tokenkonfiguration“ den Gruppenanspruch für Sicherheitsgruppen hinzufügen.

Für das Vereinskonto gibt es im Tenant des Vereins:

- die Sicherheitsgruppe **CoderDojo Linz Mentors**. Wer Mitglied ist, kann sich anmelden. Andere Dojos teilen sich den Tenant, deshalb gehören nur Linzer Mentorinnen und Mentoren hinein.
- die App-Registrierung **CoderDojo Linz Website (lokal)**. Sie erlaubt nur `http://localhost:4321`, deshalb klappt die Anmeldung nicht über die Netzwerkadresse des Entwicklungsrechners. Das Geheimnis läuft am 25. Dezember 2027 ab.

Die echte Website bekommt bei der Veröffentlichung eine eigene Registrierung mit eigenem Geheimnis und derselben Gruppe.

Wer das mit der Azure CLI verwaltet, braucht für den Vereins-Tenant ein eigenes Profil. Ohne die Variable arbeitet `az` mit der sonstigen Anmeldung des Rechners:

```
export AZURE_CONFIG_DIR=~/.azure-coderdojo
az login --tenant codingclublinz.onmicrosoft.com --allow-no-subscriptions
```

Ein neues Geheimnis erzeugt `az ad app credential reset --id <ENTRA_CLIENT_ID> --append --years 1`. Es gehört nur in `.dev.vars`.

Für Google gibt es das Projekt **CoderDojo Linz Mentors Local** (`coderdojo-linz-mentors-local`). Der Client darin erlaubt nur `http://localhost:4321`. Die Einstellungen stehen in der Google Cloud Console unter „Google Auth Platform“:

- Zielgruppe **Extern**. „Intern“ ließe nur Konten der eigenen Google-Organisation zu.
- Status **Testing** genügt lokal. Eine Liste von Testpersonen braucht es nicht, weil die Website nur Name, E-Mail-Adresse und Profil abfragt ([Hilfe von Google](https://support.google.com/cloud/answer/15549945)).
- Google zeigt das Geheimnis nur beim Anlegen. Ist es verloren, erzeugt man beim Client ein neues. Es gehört nur in `.dev.vars`.
- Google löscht Clients, die sechs Monate lang niemand benutzt ([Hilfe von Google](https://support.google.com/cloud/answer/15549257)).

Für GitHub gibt es in der Organisation **coderdojo-linz** die OAuth App **CoderDojo Linz Website (lokal)** ([OAuth Apps der Organisation](https://github.com/organizations/coderdojo-linz/settings/applications)). Verwalten können sie die Owner der Organisation:

- Als Rücksprungadresse ist nur `http://localhost:4321/api/auth/callback/github` eingetragen. „Device Flow“ bleibt aus.
- „Expire user access tokens“ darf an sein. Die Website verwendet das Token nur im Moment der Anmeldung und speichert es nicht.
- GitHub zeigt das Geheimnis nur beim Anlegen. Ist es verloren, erzeugt man ein neues und löscht das alte. Es gehört nur in `.dev.vars`.

Mit dem Vereinskonto, mit Google und mit GitHub (beide samt Einladung) ist die Anmeldung lokal ausprobiert. Offen ist ein Vereinskonto außerhalb der Gruppe, das abgelehnt werden muss. Die Tests spielen die Antworten der Anbieter nach.

## Die erste Person mit der Rolle Organisation

Melde dich einmal mit dem Vereinskonto an. Danach bist du Mentor. Für die lokale Datenbank macht dich dieser Befehl zur Organisation:

```
node scripts/make-organizer.ts "Vorname Nachname"
```

Für die echte Datenbank ist es diese Anweisung, auszuführen mit `npx cf d1 query <Datenbank-ID> --sql "…"` oder im Cloudflare-Dashboard:

```sql
UPDATE people SET role = 'organizer' WHERE full_name = 'Vorname Nachname'
```

Dieselbe Anweisung hilft, wenn sich niemand von der Organisation mehr anmelden kann.

## Termine aus dem alten System übernehmen

```
curl 'https://cdw-planner.azurewebsites.net/api/events?past=false' > termine.json
node scripts/import-events.ts termine.json > import.sql
```

Das Skript ändert keine Datenbank. Lies `import.sql` durch, bevor du es ausführst. Bereits übernommene Termine werden übersprungen. Bei einem unbekannten Ort bricht das Skript ab.

## Kontaktformular

Lokal wird keine Nachricht verschickt. Die Simulation legt sie als Datei ab und schreibt den Pfad in die Ausgabe von `npm run dev`. Für den Betrieb muss die Empfängeradresse einmal bei Cloudflare bestätigt und die Absender-Domain `web.linz.coderdojo.net` eingerichtet werden. Bitte nie `coderdojo.net` oder `linz.coderdojo.net` dafür registrieren, siehe Spezifikation, Abschnitt 10.

Cloudflare Turnstile schützt das Formular vor Spam. Lokal sind öffentliche Testschlüssel eingetragen, die immer zustimmen. Zum Ausprobieren gibt es [weitere Testschlüssel](https://developers.cloudflare.com/turnstile/troubleshooting/testing/), zum Beispiel `3x00000000000000000000FF` als `TURNSTILE_SITE_KEY` für das Kästchen zum Anklicken. Fehlen die beiden Einträge in `.dev.vars`, ergänzt sie `npm run setup`.

Für den Betrieb braucht es ein eigenes Widget im Cloudflare-Konto, mit dem Modus „Managed“ und nur dem Hostnamen `linz.coderdojo.net`. Dieser Befehl legt es an und gibt beide Schlüssel aus:

```
npx cf turnstile widgets create --name "Kontaktformular" --domains linz.coderdojo.net --widget-mode managed
```

## Aufräumen

Jeden Tag um 3 Uhr (UTC) löscht die Website Antworten, die älter als 12 Monate sind, und abgelaufene Anmeldungen, Einladungen und Zähler (`src/lib/clean-up.ts`).
