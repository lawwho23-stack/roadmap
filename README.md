# AC

AC is an English-language membership learning app with ordered roadmaps and a searchable library of curated external resources. It uses Next.js, Lakebase Postgres on Neon, Drizzle, Neon Auth (Managed Better Auth), and shadcn/ui. Payments are confirmed outside the app. One payment-confirmed email identifies the account for both Google and password sign-in.

## Connected backend and setup

This workspace is linked to the existing Neon organization `org-falling-truth-59558770`, project `sparkling-hill-43669582`, branch `production`. The ignored `.neon` file selects that target; `neon.ts` declares `auth: true`. The existing project has been configured and the application migrations applied. Do not create a replacement project or rerun initialization in this linked workspace.

Use Node.js 22 or newer and pnpm 10.34.9:

```sh
pnpm install --frozen-lockfile
npx neon@latest --version
npx neon@latest neon-auth status
```

The setup used Neon CLI 9.10.0. Commands below use `npx neon@latest` when a global `neon` executable is unavailable. Reuse the owner's authenticated CLI profile. If authentication is missing, the owner signs in with `npx neon@latest login`.

The existing `.env.local` already contains the pulled connection settings and a generated private cookie secret. **Do not overwrite it with `.env.example`.** On a fresh checkout, use `.env.example` as the variable inventory, link this existing Neon project, and pull the selected branch's environment through the Neon CLI. Never commit environment files or copy their values into logs or documentation.

For development changes, create/select a development branch before applying migrations:

```sh
npx neon@latest checkout ac-development --create
npx neon@latest deploy
npm run db:migrate
npm run dev
```

`checkout` changes the local branch selection and pulls that branch's environment; inspect the target before any write. Each branch has its own database and Auth URL. `deploy` applies the existing `neon.ts` configuration; do not separately enable Auth again. Preserve `NEON_AUTH_COOKIE_SECRET` when refreshing environment values.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled database connection for application traffic. |
| `DATABASE_URL_UNPOOLED` | Direct connection for migrations; the migration script prefers it over `DATABASE_URL`. |
| `NEON_AUTH_BASE_URL` | Branch-specific managed Auth URL, pulled by Neon. Selects the managed server/client integration. |
| `NEON_AUTH_COOKIE_SECRET` | Application-generated random secret of at least 32 characters, used to protect managed-session cookies. Keep it stable within an environment. |
| `NEON_AUTH_JWKS_URL` | Branch-provided JWT key metadata. Pulled by Neon; AC currently uses managed session authentication rather than implementing a custom JWT verifier. |
| `ADMIN_EMAIL` | Owner-selected email used only by the explicitly invoked administrator bootstrap command. It never grants a role at ordinary login. |

The client-side `NEXT_PUBLIC_NEON_AUTH_ENABLED` flag is derived by `next.config.ts` from `NEON_AUTH_BASE_URL` at build time. Do not set it independently, and rebuild when changing authentication mode.

### Initial administrator — privileged owner operation

The initial administrator has been provisioned for the owner's explicitly approved email. Do not run bootstrap with a temporary verification identity or as part of tests, migrations, or deployment automation.

After the owner selects the exact email and configures `ADMIN_EMAIL`, the owner can run:

```sh
npm run admin:create
```

With managed Auth enabled, this command uses the authenticated Neon owner CLI to create or find that identity, grant its managed `admin` role, and create its AC administrator profile with the same ID. It is a privileged operation against the selected branch. Bootstrap does not generate a password or send verification email. The owner can use linked Google authentication or set a password through Neon's supported recovery flow. An existing AC profile is not silently promoted by rerunning the command.

Application requests never receive a Neon management API credential. Subsequent paid-member creation and password resets use the managed SDK with the signed-in administrator's session.

## Content and membership operations

1. Configure monthly/annual prices, currency, payment instructions, and an HTTP(S) confirmation contact link in admin settings. Enter normal decimal amounts; stored prices use hundredths of the displayed currency.
2. Create real resources and roadmaps. Add ordered sections, attach required/optional resources, and publish when ready. Reusing a resource preserves its single bookmark/completion history.
3. Confirm payment outside AC, create the buyer's account with the confirmed email, and record the amount actually paid. Share the generated temporary password privately; it is displayed once.
4. The member uses that password or Google with the **same email**. First password login requires replacement of the temporary password. Both methods use the same AC profile, membership, bookmarks, and progress.
5. Record further payments to renew access. Adjust plans/dates or revoke access when needed; previous payment amounts and the audit history are preserved.
6. Verify forgotten-password requests through the existing contact channel, reset in admin, and share the new temporary password manually. Reset revokes managed sessions while preserving the Google identity.

Public email registration is disabled at the managed branch and application proxy. AC also rejects access without a matching provisioned application profile. A Google identity that already exists without an AC profile can be adopted after payment rather than duplicated; this does not grant membership before provisioning.

Managed Auth owns credentials and sessions in `neon_auth`. AC profile IDs match managed user IDs. AC does not write passwords or sessions directly into managed tables. The `ac` schema stores content, payments, memberships, password-change requirements, and login-method markers. Authorization checks the live managed-session row as well as current application access, so a signed cached cookie cannot retain access after its managed session has been revoked.

The catalogue starts empty. Payment evidence, submissions, uploads, automatic billing, and outgoing authentication emails are outside this version. **No Resend or SMTP configuration is required for AC's manual credential-sharing flow.**

## Verification

```sh
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The browser suite uses only the disposable `.local-db-e2e` PGlite fixtures. Its configuration explicitly blanks remote database and managed Auth variables; it does not exercise the live Neon branch. A compatible Chromium executable can be supplied through `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`; otherwise install the test browser with `pnpm exec playwright install chromium`. The browser server uses Webpack polling for restricted macOS environments.

An actual-Neon verification has also passed through the running app: password sign-in, temporary-password replacement, resource reads, persisted bookmarks/completion, member/admin separation, rejected email signup, membership expiry, managed sign-out, and new-password session restoration after reload. The test member had no local `ac.account` credential row. Its temporary fixture identity/data, private credential file, and temporary migration branch were removed afterward.

The owner-approved administrator bootstrap has completed. The owner's password sign-in and access to the administrator page have been verified against managed Neon Auth. Live human Google sign-in and cloud administrator content/membership mutations have **not** been verified. Local callback tests exercise provider/state/linking handling without claiming a live Google authorization.

`npm run verify:neon` is an optional **live** test, not a routine local suite. It requires a separately prepared private `.env.neon-verification` fixture for an ordinary temporary member in the linked project and a running local app server. The completed fixture has been removed, so this command is not runnable again until another isolated fixture is prepared. Never substitute an administrator or a real customer's account. Optional overrides are `NEON_VERIFICATION_FILE`, `NEON_VERIFY_APP_URL`, and `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`; do not commit the fixture or print its credentials.

For a standalone local-only playground, clear both remote database URLs and all `NEON_AUTH_*` values, set `AC_LOCAL_DB=true`, and configure the local `BETTER_AUTH_SECRET`/`BETTER_AUTH_URL` variables listed in `.env.example`. Run migrations and, if needed, the local bootstrap while the dev server is stopped. This isolated mode uses bare Better Auth with local credential tables; production must use managed Auth and never falls back to PGlite.

## Database changes and Vercel

The two committed Drizzle migrations own only the `ac` schema; Neon owns `neon_auth`. Run `npm run db:generate` after editing the application schema, inspect the generated SQL, and apply/verify it on a development branch before production. Migration connections prefer `DATABASE_URL_UNPOOLED`. Do not use schema-push against the shared project or directly mutate managed credential/session tables.

Import this directory as the Vercel project root. Configure `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, and `NEON_AUTH_COOKIE_SECRET` for the intended branch before building. Never enable `AC_LOCAL_DB` there. The Node.js `pg`/Drizzle integration uses `attachDatabasePool` on Vercel; no Cloudflare Worker or separate backend server is required.

The code repository is [lawwho23-stack/roadmap](https://github.com/lawwho23-stack/roadmap). The Vercel project is `roadmap` in `lawwho23-stacks-projects`, with the repository root as its app root, Node.js 26.x, `pnpm install --frozen-lockfile`, and `npm run build`. `.vercelignore` excludes local environment files, Neon CLI linkage, local databases, and generated artifacts from CLI uploads. Configure secrets through Vercel's environment settings; they are never part of the repository or deployment source archive.

Before enabling member access on a domain:

- Add the exact app origin to the selected branch's trusted domains, for example `npx neon@latest neon-auth domain add https://your-ac-domain.example`.
- Configure AC-owned Google OAuth credentials in **Neon's Auth provider configuration** for production. The Google authorized redirect URI is `${NEON_AUTH_BASE_URL}/callback/google`, not the application's `/api/auth/callback/google`. AC's later application callback is `/auth/complete`.
- Apply reviewed migrations separately, complete the owner-approved administrator bootstrap, configure payment instructions, and smoke-test both login methods and access expiry.

Managed Google development credentials are not a production OAuth configuration. See Neon's [trusted-domain guide](https://neon.com/docs/auth/guides/configure-domains) and [OAuth setup guide](https://neon.com/docs/auth/guides/setup-oauth). `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` in `.env.example` belong only to the optional bare local fallback; they do not configure managed production OAuth.

Only landing, membership, sign-in, and account-help are public. Protected reads and mutations enforce current authorization on the server. Configure platform-level rate limits for the public authentication endpoints as part of deployment.
