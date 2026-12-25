# Sign-in

## Principles

- **Who you are and what you may do are separate.** Better Auth answers the first question, the table `people` the second, on every request. Do not put roles into the session or use Better Auth's role plugins: they add endpoints we do not want (acting as somebody else, setting passwords).
- **Email addresses never decide about access.** Providers deliver unverified ones. The keys are the provider's account id, the club group, and the invitation token.
- Being in the Microsoft tenant is not enough, because other dojos share it. Only the mentor group counts.
- One person, one login. Linking accounts is off on purpose: a second link could take over an account.
- An organizer who can sign in must always remain. New ways to remove power need `isDispensable` in the statement itself.
- We store no provider tokens, profile pictures, IP addresses or browsers. Better Auth would store them by default, and some only at the second sign-in. Look at the tables after an update or a new option, not only at the documentation.

## Better Auth gotchas

- Only 1.7 behavior is tested here. Hooks and options of older versions in examples often no longer exist.
- Providers from `genericOAuth` also start at `/sign-in/social`, not at an address of their own.
- Better Auth loads together with the Worker, when no network request is allowed. Options that fetch something at start (discovery addresses) fail silently, so the provider's addresses are written out.
- Personal Microsoft accounts identify people by `sub`, and this value depends on the app registration. **Replacing the registration locks out everybody who uses it.** Its secret can be changed.
- Errors come back as `/anmelden?error=<code>`. A new code needs a German explanation on that page, otherwise people see a general message.
- Members of more than 200 Entra groups arrive without the group list and are refused.
- Removing somebody from the Entra group works only at the next sign-in, up to 30 days later. For immediate effect, an organizer deactivates the person. A deleted person who is still in the group comes back as a new mentor.

## Invitations

- The secret is in the part after `#`, which browsers do not send to servers. Keep it out of paths, queries, logs and the database, which has only a hash.
- Links from chat apps open in built-in browsers where Google refuses to sign in. The invitation page therefore offers to copy the full link. Do not remove this as unnecessary.

## Endpoints

Our own endpoints go through `endpoint()` in `src/lib/api.ts`, and a test fails for each one that is missing in the permission table. Better Auth protects only its own endpoints, so the `Origin` check there is ours.

Only the club account (with a group member), Google and GitHub (both with an invitation) have been tried for real. `test/worker/sign-in.test.ts` answers in their format. If a real provider behaves differently, correct the simulation first and then the code.
