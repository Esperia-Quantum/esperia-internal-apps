# Esperia internal apps

Turborepo + npm workspaces: the Esperia Hub (client-side React SPA) on Firebase (Auth, Firestore,
Storage, Cloud Functions). Setup, roles, environments and deploys: `README.md`.

## Where code goes

- `packages/shared/` — types, roles and permissions, collection names, business logic. Plain
  TypeScript: no React, no Firebase. It ends up in the browser bundle, so no salaries or secrets.
- `packages/shared-ux/` — `components/ui/` (shadcn, generated), `components/custom/`, theme tokens
  in `styles/globals.css`. Nothing specific to one app.
- `apps/esperia-hub/src/` — `app/` (router, providers), `features/` (auth, portal, `app-shell` = the
  layout every app shares), `lib/` (Firebase client, theme, hooks used by several apps),
  `apps/<name>/` (one per launcher app, under its own URL: `routes.tsx`, `nav.ts`, `pages/`,
  `components/`, `api.ts`). `apps/admin/` is the hub admin area. Apps don't import each other; move
  shared code to `lib/`, `features/` or a package.
- `apps/firebase-backend/` — Cloud Functions in `src/` (export them from `src/index.ts`), security
  rules, scripts, rules tests.
- New or migrated app: follow "Adding (or migrating) an app" in `README.md`.

## Access control

- Check permissions (`can('finance:read')`, `hasPermission`), never role names.
- UI checks are convenience; the security rules and functions enforce access. Rules can't import
  code, so a change to `permissions.ts` or `collections.ts` needs the matching change in
  `firestore.rules` and `storage.rules`, plus cases in `test/rules.test.ts`.
- The company domain is in `company.ts` and both rules files. Change all three together.
- `employees` is readable by every company user. Pay goes only in `compensation`; other restricted
  data also needs its own restricted collection.
- `users` and `auditLogs` are written only by functions. Privileged functions check the caller's
  current claims with `auth.getUser`, not the token, and write an audit log entry. When claims
  change, also update `claimsUpdatedAt`, or open sessions keep the old roles.

## Rules

- Keep files easy to review: aim for under 450 lines of code, never over 500. Split by
  responsibility before a file gets there; don't squeeze formatting to fit. Generated files
  (`components/ui/`, `package-lock.json`) are exempt.
- The team uses both Windows and macOS, so npm scripts must work in cmd and sh: quote with `\"…\"`,
  never single quotes, and use Node instead of shell-only commands such as `rm -rf`.
- Firestore reads: an `onSnapshot` hook returning data, `loading` and `error` (see
  `lib/use-employees.ts`). Always pass the error callback, or a denied read loads forever.
- `orderBy` drops documents that lack the field. Sort optional fields (e.g. `lastName`) in code.
- Dates are stored as ISO strings, not Firestore Timestamps. Money is totalled per currency, never
  converted.
- Style with theme tokens (`bg-primary`, `text-muted-foreground`, `var(--border)` in SCSS), not raw
  colors; only environment warnings and status badges use them. `styles/index.css` stays plain CSS.
- shadcn: run `npx shadcn@latest add <component>` from `packages/shared-ux` (from the hub it fails
  on `packages/shared`), then format the generated file.
- Relative imports in `packages/` and the backend include the extension (`./roles.ts`); the hub uses
  `@/` without one.
- `lib/environment.ts` must not import Firebase, and `main.tsx` loads `App` only after its check
  passes. This keeps local builds off production.

## Production

- Work on the emulators (`npm run dev`, then `npm run seed` the first time).
- Only when explicitly asked: `npm run deploy`, `npm run dev:prod`, `grant-role --project …`.
  Never run `firebase use prod`; it removes the no-default-project safeguard.

## Before finishing

`npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build`; also
`npm run test:rules` if permissions, collections or rules changed (needs JDK 25). The rules tests are
the only tests so far: there is no unit or component test setup yet.

## Commits (suggested)

Conventional style, one line of at most 100 characters, no AI or co-author attribution. For example:
`fix(hub): show an error when the audit log fails to load`. Earlier commits use plain sentences, and
nothing enforces a style yet.
