# Operations

There is exactly one environment on Cloudflare, production: https://coderdojo-linz.coderdojo-net.workers.dev. Development and testing happen locally. Since 25 December 2026 the account has the paid Workers plan (5 dollars per month), because a sign-in needs more CPU time than the free plan allows. Until the [move to the final address](#moving-to-linzcoderdojonet), the old website stays at https://linz.coderdojo.net, and the new one asks search engines not to index it.

## From a change to production

1. Every change comes as a pull request. GitHub checks texts, code, the finished build and the website in the browser.
2. After the merge, the same checks run once more on `main`.
3. If they are green, GitHub applies new migrations to the database, publishes the build that was checked, and opens three pages as a final check. If they are red, production stays as it was. The fix is another pull request.

No check touches the real database:

| Where             | Database                                                                   |
| ----------------- | -------------------------------------------------------------------------- |
| Local development | A simulation in a file below `.cloudflare/state`, filled with example data |
| Tests, locally    | Simulations of their own, filled again for every test                      |
| Checks in GitHub  | The same simulations on GitHub's machine. They disappear together with it  |
| Production        | The real database `coderdojo-linz` in the EU. Tests have no access to it   |

**Something is broken?** Undo the pull request on GitHub with "Revert" and merge that. If it is urgent, the Cloudflare dashboard does it immediately: Worker `coderdojo-linz`, "Deployments", an older version, "Rollback". Neither of them undoes a change to the database.

**Data is gone?** D1 can restore [any minute of the last 30 days](https://developers.cloudflare.com/d1/reference/time-travel/). This replaces the whole database, including everything entered since then: `npx cf d1 time-travel --help`.

### GitHub's access to Cloudflare

Only the step after the merge has access. It is configured on GitHub under Settings, Environments, `production`, and is valid for `main` only:

- Secret `CLOUDFLARE_API_TOKEN`: a token of the account that may edit Workers and change D1. It has no rights for DNS.
- Variable `CLOUDFLARE_ACCOUNT_ID`: the id of the Cloudflare account.

## Settings

Locally, all settings are in `.dev.vars`. `npm run setup` creates this file, and it never goes into the repository.

The values for production are stored as secrets of the Worker. A deployment does not change them. To change a single value, use the Cloudflare dashboard: Worker `coderdojo-linz`, "Settings", "Variables and Secrets". A change takes effect immediately.

| Setting                                      | Meaning                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------ |
| `SITE_URL`                                   | Address of the public website                                                  |
| `BETTER_AUTH_URL`                            | Address of the mentor area. If it is `localhost`, one address serves both      |
| `BETTER_AUTH_SECRET`                         | Random text that signs the sessions. A new value signs everybody out           |
| `CLUB_TENANT_ID`, `MENTOR_GROUP_ID`          | Microsoft tenant and group of the mentors                                      |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Keys for the spam protection of the contact form                               |
| `…_CLIENT_ID`, `…_CLIENT_SECRET`             | Credentials for each provider. If the `ID` is empty, the provider is not shown |

## Before the move

- The website and the mentor area still share one address. Old scripts in the tutorials could therefore act on behalf of people who are signed in. **Please do not enter real data of mentors yet**, except for the accounts of the people who are testing.

## Moving to linz.coderdojo.net

The procedure is in section 11 of the [spec](../specs/2026-12-25-tech-redesign.md). In addition:

1. **Add** the redirect address of the mentor area at Entra, Google and GitHub, next to the existing one. All three allow several, so no new registrations are needed. People and roles are kept.
2. Change `SITE_URL` and `BETTER_AUTH_URL` of the Worker. Everybody has to sign in again afterwards.
3. Change `BEFORE_LAUNCH` in both places and `PRODUCTION_URL` in `scripts/lib/production.ts`.
4. Offer the calendar feed `/termine.ics` on the page "Termine". Until then it is only mentioned in `llms.txt`, because subscriptions to the temporary address would stop working after the move.

## Setting up the real sign-in

Every provider needs a registration with a redirect address. Locally it starts with `http://localhost:4321`, in production with `https://coderdojo-linz.coderdojo-net.workers.dev`.

| Provider                | Where                                                | Redirect address               |
| ----------------------- | ---------------------------------------------------- | ------------------------------ |
| Club account (`ENTRA_`) | Entra, app registration **for the own tenant only**  | `/api/auth/callback/microsoft` |
| Google (`GOOGLE_`)      | Google Cloud Console, OAuth client "Web application" | `/api/auth/callback/google`    |
| GitHub (`GITHUB_`)      | GitHub, OAuth app                                    | `/api/auth/callback/github`    |

For the club account, the token must contain the groups: in the app registration, under "Token configuration", add the groups claim for security groups.

### Club account

The club's tenant contains:

- the security group **CoderDojo Linz Mentors**. Its members can sign in. Other dojos share the tenant, so only mentors from Linz belong in it.
- the app registration **CoderDojo Linz Website (lokal)**. It allows only `http://localhost:4321`, so the sign-in does not work through the network address of the development machine. Its secret expires on 25 December 2027.
- the app registration **CoderDojo Linz Website** for production, with the same group. Its secret expires on 25 December 2027.

To manage this with the Azure CLI, use a separate profile for the club's tenant. Without the variable, `az` works with whatever other sign-in the machine has:

```
export AZURE_CONFIG_DIR=~/.azure-coderdojo
az login --tenant codingclublinz.onmicrosoft.com --allow-no-subscriptions
```

`az ad app credential reset --id <ENTRA_CLIENT_ID> --append --years 1` creates a new secret. It belongs only in `.dev.vars` or in the secrets of the Worker.

### Google

There is one project, **CoderDojo Linz Mentors Local** (`coderdojo-linz-mentors-local`). It contains two clients: one for `http://localhost:4321` and one for production. The settings are in the Google Cloud Console under "Google Auth Platform":

- Audience **External**. "Internal" would allow only accounts of the own Google organization.
- Status **Testing** is enough, also for production. A list of test users is not needed, because the website asks only for name, email address and profile ([Google's help](https://support.google.com/cloud/answer/15549945)).
- Google shows the secret only when it is created. If it is lost, create a new one for the client. It belongs only in `.dev.vars` or in the secrets of the Worker.
- Google deletes clients that nobody has used for six months ([Google's help](https://support.google.com/cloud/answer/15549257)).

### GitHub

The organization **coderdojo-linz** has two OAuth apps, a local one called **CoderDojo Linz Website (lokal)** and one for production ([OAuth apps of the organization](https://github.com/organizations/coderdojo-linz/settings/applications)). The owners of the organization can manage them:

- Each has only its own redirect address, locally `http://localhost:4321/api/auth/callback/github`. "Device Flow" stays off.
- "Expire user access tokens" may be on. The website uses the token only at the moment of the sign-in and does not store it.
- GitHub shows the secret only when it is created. If it is lost, create a new one and delete the old one. It belongs only in `.dev.vars` or in the secrets of the Worker.

### What has been tried

The sign-in with the club account, with Google and with GitHub (the last two including the invitation) has been tried locally and in production. Still open: a club account outside the group, which must be refused. The tests imitate the answers of the providers.

## The first organizer

Sign in once with the club account. After that you are a mentor. For the local database, this command makes you an organizer:

```
node scripts/make-organizer.ts "First Last"
```

For the real database, it is this statement, run with `npx cf d1 query <database id> --sql "…"` or in the Cloudflare dashboard:

```sql
UPDATE people SET role = 'organizer' WHERE full_name = 'First Last'
```

The same statement helps when no organizer can sign in any more.

## Importing events from the old system

```
curl 'https://cdw-planner.azurewebsites.net/api/events?past=false' > termine.json
node scripts/import-events.ts termine.json > import.sql
```

The script does not change any database. Read `import.sql` before you run it. Events that were already imported are skipped. The script stops at an unknown location.

## Contact form

Locally, no message is sent. The simulation saves it as a file and writes the path to the output of `npm run dev`. In production, Cloudflare sends the mail, from `formular@web.linz.coderdojo.net` to info@linz.coderdojo.net. A reply goes directly to the person who filled in the form. For this, Cloudflare has under "Email Service":

- `web.linz.coderdojo.net` as a domain for sending. All DNS records for it are below this name. Please never register `coderdojo.net` or `linz.coderdojo.net` for this: the DMARC record that this creates could affect the mails of other dojos.
- info@linz.coderdojo.net as a verified destination address. The website may write to this address only.

Cloudflare Turnstile protects the form against spam. Locally, public test keys are set that always agree. There are [more test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) for trying things out, for example `3x00000000000000000000FF` as `TURNSTILE_SITE_KEY` for the checkbox to click. If the two entries are missing in `.dev.vars`, `npm run setup` adds them.

For production, the Cloudflare account has the widget **Kontaktformular** under "Turnstile", in the mode "Managed". It is valid for `linz.coderdojo.net` and `coderdojo-linz.coderdojo-net.workers.dev`. Its two keys are stored as secrets of the Worker.

## Clean-up

Every day at 3:00 (UTC) the website deletes answers that are older than 12 months, and expired sessions, invitations and counters (`src/lib/clean-up.ts`).
