# Betrieb

Es gibt genau eine Umgebung auf Cloudflare, die Produktion: https://coderdojo-linz.coderdojo-net.workers.dev. Entwickelt und getestet wird lokal. Das Konto hat seit 25. Dezember 2026 den bezahlten Workers-Plan (5 Dollar im Monat), weil eine Anmeldung mehr Rechenzeit braucht, als der kostenlose Plan erlaubt. Bis zur [Umstellung der Adresse](#umstellung-auf-linzcoderdojonet) bleibt die alte Website unter https://linz.coderdojo.net, und die neue bittet Suchmaschinen, sie nicht aufzunehmen.

## Von der Änderung zur Produktion

1. Jede Änderung kommt als Pull Request. GitHub prüft Texte, Code, den fertigen Build und die Website im Browser.
2. Nach dem Merge laufen dieselben Prüfungen noch einmal auf `main`.
3. Sind sie grün, bringt GitHub neue Migrationen in die Datenbank, veröffentlicht den geprüften Build und ruft drei Seiten zur Kontrolle auf. Sind sie rot, bleibt die Produktion, wie sie war. Dann hilft ein weiterer Pull Request.

Keine Prüfung berührt die echte Datenbank:

| Wo                | Datenbank                                                                      |
| ----------------- | ------------------------------------------------------------------------------ |
| Lokal entwickeln  | Simulation in einer Datei unter `.cloudflare/state`, gefüllt mit Beispieldaten |
| Tests, lokal      | eigene Simulationen, bei jedem Test neu gefüllt                                |
| Prüfung in GitHub | dieselben Simulationen auf dem Rechner von GitHub. Sie verschwinden mit ihm    |
| Produktion        | die echte Datenbank `coderdojo-linz` in der EU. Tests haben keinen Zugang      |

**Etwas ist kaputt?** Den Pull Request auf GitHub mit „Revert“ zurücknehmen und mergen. Eilt es, geht es sofort im Cloudflare-Dashboard: Worker `coderdojo-linz`, „Deployments“, ältere Version, „Rollback“. Beides nimmt keine Änderung an der Datenbank zurück.

**Daten sind weg?** D1 kann [jede Minute der letzten 30 Tage](https://developers.cloudflare.com/d1/reference/time-travel/) wiederherstellen. Das ersetzt die ganze Datenbank, auch alles, was seither eingetragen wurde: `npx cf d1 time-travel --help`.

### Zugang von GitHub zu Cloudflare

Nur der Schritt nach dem Merge hat Zugang. Er steht auf GitHub unter Settings, Environments, `production`, und gilt nur für `main`:

- Geheimnis `CLOUDFLARE_API_TOKEN`: ein Token des Kontos, das Worker bearbeiten und D1 ändern darf. Kein Recht für DNS.
- Variable `CLOUDFLARE_ACCOUNT_ID`: die Nummer des Cloudflare-Kontos.

## Einstellungen

Lokal stehen alle Einstellungen in `.dev.vars`. Die Datei entsteht mit `npm run setup` und kommt nie ins Repository.

Die Werte der Produktion liegen als Geheimnisse beim Worker. Eine Veröffentlichung ändert sie nicht. Einen einzelnen Wert ändert man im Cloudflare-Dashboard: Worker `coderdojo-linz`, „Settings“, „Variables and Secrets“. Eine Änderung wirkt sofort.

| Einstellung                                  | Bedeutung                                                                                 |
| -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `SITE_URL`                                   | Adresse der öffentlichen Website                                                          |
| `BETTER_AUTH_URL`                            | Adresse des Mentorenbereichs. Steht hier `localhost`, dient eine Adresse für beides       |
| `BETTER_AUTH_SECRET`                         | Zufälliger Text, mit dem Anmeldungen unterschrieben werden. Ein neuer Wert meldet alle ab |
| `CLUB_TENANT_ID`, `MENTOR_GROUP_ID`          | Microsoft-Tenant und Gruppe der Mentoren                                                  |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Schlüssel für den Spamschutz im Kontaktformular                                           |
| `…_CLIENT_ID`, `…_CLIENT_SECRET`             | Zugangsdaten je Anbieter. Ist die `ID` leer, erscheint der Anbieter nicht                 |

## Vor der Umstellung

- Website und Mentorenbereich teilen sich noch eine Adresse. Alte Skripte in den Übungsanleitungen könnten deshalb im Namen angemeldeter Personen handeln. **Bitte noch keine echten Mentorendaten eintragen**, außer den Konten der Personen, die testen.

## Umstellung auf linz.coderdojo.net

Der Ablauf steht in Abschnitt 11 der [Spezifikation](../specs/2026-12-25-tech-redesign.md). Dazu kommt:

1. Bei Entra, Google und GitHub die Rücksprungadresse des Mentorenbereichs **zusätzlich** eintragen. Alle drei erlauben mehrere, neue Registrierungen braucht es nicht. Personen und Rollen bleiben erhalten.
2. `SITE_URL` und `BETTER_AUTH_URL` beim Worker ändern. Danach müssen sich alle neu anmelden.
3. `BEFORE_LAUNCH` an beiden Stellen und `PRODUCTION_URL` in `scripts/lib/production.ts` ändern.

## Echte Anmeldung einrichten

Jeder Anbieter braucht eine Registrierung mit einer Rücksprungadresse. Lokal beginnt sie mit `http://localhost:4321`, in der Produktion mit `https://coderdojo-linz.coderdojo-net.workers.dev`.

| Anbieter                | Wo                                                      | Rücksprungadresse              |
| ----------------------- | ------------------------------------------------------- | ------------------------------ |
| Vereinskonto (`ENTRA_`) | Entra, App-Registrierung **nur für den eigenen Tenant** | `/api/auth/callback/microsoft` |
| Google (`GOOGLE_`)      | Google Cloud Console, OAuth-Client „Webanwendung“       | `/api/auth/callback/google`    |
| GitHub (`GITHUB_`)      | GitHub, OAuth App                                       | `/api/auth/callback/github`    |

Beim Vereinskonto muss das Token die Gruppen enthalten: in der App-Registrierung unter „Tokenkonfiguration“ den Gruppenanspruch für Sicherheitsgruppen hinzufügen.

Für das Vereinskonto gibt es im Tenant des Vereins:

- die Sicherheitsgruppe **CoderDojo Linz Mentors**. Wer Mitglied ist, kann sich anmelden. Andere Dojos teilen sich den Tenant, deshalb gehören nur Linzer Mentorinnen und Mentoren hinein.
- die App-Registrierung **CoderDojo Linz Website (lokal)**. Sie erlaubt nur `http://localhost:4321`, deshalb klappt die Anmeldung nicht über die Netzwerkadresse des Entwicklungsrechners. Das Geheimnis läuft am 25. Dezember 2027 ab.

- die App-Registrierung **CoderDojo Linz Website** für die Produktion, mit derselben Gruppe. Ihr Geheimnis läuft am 25. Dezember 2027 ab.

Wer das mit der Azure CLI verwaltet, braucht für den Vereins-Tenant ein eigenes Profil. Ohne die Variable arbeitet `az` mit der sonstigen Anmeldung des Rechners:

```
export AZURE_CONFIG_DIR=~/.azure-coderdojo
az login --tenant codingclublinz.onmicrosoft.com --allow-no-subscriptions
```

Ein neues Geheimnis erzeugt `az ad app credential reset --id <ENTRA_CLIENT_ID> --append --years 1`. Es gehört nur in `.dev.vars` oder zu den Geheimnissen des Workers.

Für Google gibt es das Projekt **CoderDojo Linz Mentors Local** (`coderdojo-linz-mentors-local`). Es enthält zwei Clients: einen für `http://localhost:4321` und einen für die Produktion. Die Einstellungen stehen in der Google Cloud Console unter „Google Auth Platform“:

- Zielgruppe **Extern**. „Intern“ ließe nur Konten der eigenen Google-Organisation zu.
- Status **Testing** genügt, auch für die Produktion. Eine Liste von Testpersonen braucht es nicht, weil die Website nur Name, E-Mail-Adresse und Profil abfragt ([Hilfe von Google](https://support.google.com/cloud/answer/15549945)).
- Google zeigt das Geheimnis nur beim Anlegen. Ist es verloren, erzeugt man beim Client ein neues. Es gehört nur in `.dev.vars` oder zu den Geheimnissen des Workers.
- Google löscht Clients, die sechs Monate lang niemand benutzt ([Hilfe von Google](https://support.google.com/cloud/answer/15549257)).

Für GitHub gibt es in der Organisation **coderdojo-linz** zwei OAuth Apps, eine lokale mit dem Namen **CoderDojo Linz Website (lokal)** und eine für die Produktion ([OAuth Apps der Organisation](https://github.com/organizations/coderdojo-linz/settings/applications)). Verwalten können sie die Owner der Organisation:

- Jede hat nur ihre eigene Rücksprungadresse, lokal `http://localhost:4321/api/auth/callback/github`. „Device Flow“ bleibt aus.
- „Expire user access tokens“ darf an sein. Die Website verwendet das Token nur im Moment der Anmeldung und speichert es nicht.
- GitHub zeigt das Geheimnis nur beim Anlegen. Ist es verloren, erzeugt man ein neues und löscht das alte. Es gehört nur in `.dev.vars` oder zu den Geheimnissen des Workers.

Mit dem Vereinskonto, mit Google und mit GitHub (beide samt Einladung) ist die Anmeldung lokal und in der Produktion ausprobiert. Offen ist ein Vereinskonto außerhalb der Gruppe, das abgelehnt werden muss. Die Tests spielen die Antworten der Anbieter nach.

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

Lokal wird keine Nachricht verschickt. Die Simulation legt sie als Datei ab und schreibt den Pfad in die Ausgabe von `npm run dev`. In der Produktion verschickt Cloudflare die Mail, von `formular@web.linz.coderdojo.net` an info@linz.coderdojo.net. Wer antwortet, schreibt direkt an die Person aus dem Formular. Dafür ist bei Cloudflare unter „Email Service“ eingerichtet:

- `web.linz.coderdojo.net` als Domain zum Senden. Alle DNS-Einträge dafür liegen unterhalb dieses Namens. Bitte nie `coderdojo.net` oder `linz.coderdojo.net` dafür registrieren: Der DMARC-Eintrag, der dabei entsteht, könnte die Mails anderer Dojos treffen.
- info@linz.coderdojo.net als bestätigte Zieladresse. Nur dorthin darf die Website schreiben.

Cloudflare Turnstile schützt das Formular vor Spam. Lokal sind öffentliche Testschlüssel eingetragen, die immer zustimmen. Zum Ausprobieren gibt es [weitere Testschlüssel](https://developers.cloudflare.com/turnstile/troubleshooting/testing/), zum Beispiel `3x00000000000000000000FF` als `TURNSTILE_SITE_KEY` für das Kästchen zum Anklicken. Fehlen die beiden Einträge in `.dev.vars`, ergänzt sie `npm run setup`.

Für die Produktion gibt es im Cloudflare-Konto unter „Turnstile“ das Widget **Kontaktformular** im Modus „Managed“. Es gilt für `linz.coderdojo.net` und `coderdojo-linz.coderdojo-net.workers.dev`. Seine beiden Schlüssel liegen als Geheimnisse beim Worker.

## Aufräumen

Jeden Tag um 3 Uhr (UTC) löscht die Website Antworten, die älter als 12 Monate sind, und abgelaufene Anmeldungen, Einladungen und Zähler (`src/lib/clean-up.ts`).
