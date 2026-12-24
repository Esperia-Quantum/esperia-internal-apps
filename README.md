# Esperia internal apps

Internal tools for Esperia Quantum employees. The monorepo is built with **Turborepo** and **npm workspaces**.

| Workspace                                        | What it is                                                                                                                                      |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [`apps/esperia-hub`](apps/esperia-hub)           | Esperia Hub: a client-side React SPA (Vite, TypeScript, Tailwind CSS, shadcn/ui, SCSS). Modules: **Employees**, **HR**, **Finance**, **Admins** |
| [`apps/firebase-backend`](apps/firebase-backend) | Cloud Functions, Firestore and Storage security rules, emulator config, seed and admin scripts, rules tests                                     |
| [`packages/shared`](packages/shared)             | Plain TypeScript: types, roles and permissions, business logic. No React                                                                        |
| [`packages/shared-ux`](packages/shared-ux)       | Shared React components: shadcn/ui primitives, Esperia custom components and the theme                                                          |

Firebase project: **`esperia-internal-apps`**. Hosting site: **`esperia-hub`** (https://esperia-hub.web.app).

---

## Prerequisites

| Tool       | Version                         | Notes                               |
| ---------- | ------------------------------- | ----------------------------------- |
| Git        | Any recent version              |                                     |
| nvm        | Any recent version              | Installs and switches Node versions |
| Node.js    | **24** (see [`.nvmrc`](.nvmrc)) | Install it with nvm                 |
| npm        | 11+                             | Comes with Node 24                  |
| Java (JDK) | **25+**                         | Needed by the Firebase emulators    |

Optional, for debugging: [VS Code](https://code.visualstudio.com/) with the extensions it suggests when you open the repo (ESLint, Prettier, Tailwind CSS, Firebase rules), and Google Chrome (see [Debugging in VS Code](#debugging-in-vs-code)).

The Firebase CLI is a dev dependency, so you don't need a global install. To run it from the repo, use `npx firebase …` inside `apps/firebase-backend`.

### macOS

```bash
xcode-select --install          # Git (or: brew install git)
brew install nvm                # then follow the setup steps it prints
nvm install                     # Node 24, from .nvmrc
brew install openjdk@25
```

Add `/opt/homebrew/opt/openjdk@25/bin` to your `PATH`. To switch Node automatically when you `cd` into the repo, add the [zsh auto-switch hook](https://github.com/nvm-sh/nvm#zsh).

### Windows

In PowerShell:

```powershell
winget install Git.Git
winget install CoreyButler.NVMforWindows    # nvm for Windows
winget install Microsoft.OpenJDK.25         # adds Java to PATH
```

Open a new terminal, then install Node:

```powershell
nvm install 24
nvm use 24
```

nvm for Windows is a separate tool from nvm. It doesn't read `.nvmrc`, so always give the version: `nvm use 24`, not `nvm use`.

If **Smart App Control** is on (Windows Security → App & browser control), it blocks unsigned build tools such as Turborepo and Rolldown, and it has no per-app exceptions. Leave it on and use WSL instead.

### Windows with WSL

WSL runs the project in Linux, where Smart App Control doesn't block the build tools. In PowerShell:

```powershell
wsl --install -d Ubuntu      # restart if asked
wsl -d Ubuntu                # the first start asks for a Linux username and password
```

Then, in the Ubuntu terminal, install Java and [nvm](https://github.com/nvm-sh/nvm#installing-and-updating):

```bash
sudo apt update && sudo apt install -y git curl openjdk-25-jdk-headless
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | bash
```

Open a new Ubuntu terminal and run `nvm install 24`, then follow [Getting started](#getting-started) there, with these differences:

- Use the Linux commands (`nvm use`, not `nvm use 24`).
- Clone into your Linux home folder (`cd ~`), not under `/mnt/c`, where file access is much slower.
- If the browser doesn't open by itself, go to http://localhost:5173 in Windows.

To edit the code, install the [WSL extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-wsl) in VS Code, then run `code .` in the repo folder. To push with the GitHub sign-in from Git for Windows, run this once in Ubuntu:

```bash
git config --global credential.helper "/mnt/c/Program\ Files/Git/mingw64/bin/git-credential-manager.exe"
```

## Getting started

```bash
git clone https://github.com/Esperia-Quantum/esperia-internal-apps.git
cd esperia-internal-apps
nvm use              # Node 24 (Windows: nvm use 24)
npm install
npm run dev
```

`npm run dev` runs these steps in order:

1. Starts the Firebase emulators (Auth, Functions, Firestore, Storage). Functions rebuild automatically when you change them.
2. Waits until **every** emulator is ready.
3. Starts the Esperia Hub in emulator mode.
4. Prints the URLs and opens both pages in your browser:
   - Esperia Hub: http://localhost:5173
   - Emulator UI: http://127.0.0.1:4000

Pass `-- --no-open` (or set `NO_OPEN=1`) to skip opening the browser.

**First run:** in a second terminal, add the test users and sample data:

```bash
npm run seed
```

Then sign in as one of the test users: **Continue with Google** lists them (the emulator's stand-in for Google).

**Stopping:** press Ctrl+C **once**. The portal stops first, then the emulators save their data to `apps/firebase-backend/emulator-data/` (git-ignored), so it's there next time. A second Ctrl+C force-quits without saving.

> The emulators always use the `demo-esperia` project, which is never connected to real Firebase resources. Local development can't touch production data.

Log lines are labelled by source: `launcher` (the dev script), `emulators` (Firebase) and `esperia-hub` (Vite).

## Scripts

Run these from the repo root.

| Command                              | What it does                                                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                        | Full local setup: emulators, then the portal, then the browser (see above)                                                 |
| `npm run emulators`                  | Emulators only (for working on functions or rules)                                                                         |
| `npm run seed`                       | Test users and sample employees in the running emulators                                                                   |
| `npm run dev:prod`                   | Portal against **production**. Blocked unless `VITE_ALLOW_PROD=true` (see [Production safeguards](#production-safeguards)) |
| `npm run build`                      | Production build of every app                                                                                              |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint across all workspaces                                                                                |
| `npm run test:rules`                 | Security rules tests (in their own emulators, safe to run alongside `npm run dev`)                                         |
| `npm run format` / `format:check`    | Prettier                                                                                                                   |
| `npm run grant-role -- …`            | Give a user roles directly (see [First org admin](#first-org-admin))                                                       |
| `npm run deploy`                     | Guarded production deploy: checks, confirmation, build, deploy (see [Deploy](#deploy))                                     |
| `npm run clean`                      | Delete build output                                                                                                        |

## Access control

**Sign-in:** Google single sign-on with **`esperiaquantum.com`** accounts only; there is no email and password sign-in. Any other account, and any account whose email is not verified, is disabled on its first sign-in and refused by the security rules. After sign-in, the app launcher (`/`) lists the internal apps; Esperia People is at `/people`, and the admin area (users, roles, finance) at `/admin`.

**Roles** are stored in the Firebase Auth custom claim `roles`, as a list, so a user can hold several:

```json
{ "roles": ["ceo", "org-admin"] }
```

| Role         | Purpose                                                                        |
| ------------ | ------------------------------------------------------------------------------ |
| _Employee_   | **Implied for every company user.** Never stored in claims. Employee directory |
| `ceo`        | Read-only view of every module, including compensation and the audit log       |
| `org-admin`  | Manages user accounts and roles. **No** HR, finance or salary data             |
| `hr`         | Employee records, HR module, compensation                                      |
| `accountant` | Finance module; can view payroll                                               |

Everyone is an Employee, so a user with an empty `roles` list still has the employee directory. The other roles add to that.

### Emulator test users

These are **fictional** people. `npm run seed` creates these accounts; pick them under **Continue with Google**. Everyone is also an Employee.

| Name   | Email                       | Roles                          | Country | Salary currency |
| ------ | --------------------------- | ------------------------------ | ------- | --------------- |
| Ethan  | `ethan@esperiaquantum.com`  | CEO                            | USA     | USD             |
| Nathan | `nathan@esperiaquantum.com` | CEO, Org Admin, HR, Accountant | USA     | USD             |
| Arjun  | `arjun@esperiaquantum.com`  | Org Admin                      | India   | INR             |
| Kavya  | `kavya@esperiaquantum.com`  | Employee only                  | India   | INR             |
| Divya  | `divya@esperiaquantum.com`  | Employee only                  | India   | INR             |
| Rahul  | `rahul@esperiaquantum.com`  | Employee only                  | India   | INR             |
| Vikram | `vikram@esperiaquantum.com` | Employee only                  | India   | INR             |

The accounts are listed in [`packages/shared/src/config/emulators.ts`](packages/shared/src/config/emulators.ts). Their directory and salary data is in [`apps/firebase-backend/scripts/seed.ts`](apps/firebase-backend/scripts/seed.ts), which keeps salaries out of the portal bundle. Finance shows payroll totals **per currency**, without converting between them.

**Permissions:** roles map to permissions in [`packages/shared/src/config/permissions.ts`](packages/shared/src/config/permissions.ts), and a user gets the combined permissions of all their roles. **App code checks permissions, never role names:**

```tsx
const { can } = useAuth();
if (can('compensation:read')) { … }
```

**Enforcement:**

- [`firestore.rules`](apps/firebase-backend/firestore.rules) and [`storage.rules`](apps/firebase-backend/storage.rules) enforce access. Rules can't import code, so they mirror `permissions.ts`. `npm run test:rules` builds its test cases from `permissions.ts` and fails if the two drift apart.
- Only the `setUserRoles` Cloud Function changes roles. It's for org admins only. You can't remove your own org-admin role or the last org admin, and every change is written to `auditLogs`.
- **Role changes apply within seconds**, with no sign-out: the function updates `users/{uid}.claimsUpdatedAt`, and the portal refreshes its token when that changes.
- Salaries live in the separate `compensation` collection, never in the directory-visible `employees` records.

To change what a role can do:

1. Edit `ROLE_PERMISSIONS` in `permissions.ts`.
2. Update the matching rules.
3. Run `npm run test:rules`.

The company domain is set in [`packages/shared/src/config/company.ts`](packages/shared/src/config/company.ts), and also directly in both rules files.

## Project structure

```
apps/esperia-hub/src/
  app/              App, router, themed toaster
  apps/<name>/      One folder per launcher app, under its own URL (/people, ...): routes.tsx,
                    nav.ts, pages/, components/, api.ts
    people/         Esperia People (dashboard, employees)
    admin/          Hub admin area at /admin: users and roles, finance (until Invoice replaces it)
  features/app-shell/  Layout every app shares: brand sidebar, top bar, light/dark theme
  features/auth/    AuthProvider (roles + permissions), route guards, sign-in form parts
  features/portal/  Brand frame of the sign-in page and app launcher (hands artwork, app cards)
  pages/            Login, Launcher, NotFound
  lib/              Firebase client (switches to emulators in emulator mode), theme, shared hooks
  styles/           Tailwind entry (index.css) + SCSS tokens/global styles
apps/firebase-backend/
  src/              Cloud Functions (bundled with esbuild into dist/)
  scripts/          build, emulators, seed, grant-role
  test/             Security rules tests
```

### Adding (or migrating) an app

Each card on the launcher is its own app, so it can be built or migrated in on its own.

1. Create `apps/esperia-hub/src/apps/<name>/` with `nav.ts` (its sidebar sections), `routes.tsx`
   (path `<name>`, element `<AppShell appName="…" sections={…} />`), `pages/`, `components/` and
   `api.ts`, copying `apps/people/`. Pages load lazily; guard them with `RequirePermission`. Apps
   don't import each other: shared code goes in `lib/`, `features/` or a package.
2. Register the routes in `src/app/router.tsx` and point the app's card in
   `features/portal/portal-apps.ts` at its URL.
3. `AppShell` gives the app the brand theme with light and dark modes, the sidebar (with "All apps")
   and the top bar, so pages only need theme tokens such as `bg-card` and `text-muted-foreground`.
4. Add Firestore rules for any new collections, plus test cases in `test/rules.test.ts`. Add a new
   permission in `permissions.ts` if it needs one.

The admin area (`apps/admin/`) lists its sections in `ERP_MODULES` in
[`packages/shared/src/config/modules.ts`](packages/shared/src/config/modules.ts).

### Styling

- **Tailwind CSS v4 and shadcn/ui** for UI. Theme tokens live in `packages/shared-ux/src/styles/globals.css`.
- **SCSS** for app styles and CSS modules (`*.module.scss`). SCSS can use the same CSS variables (`var(--border)` and so on), so dark mode stays consistent.
- The Tailwind entry file (`src/styles/index.css`) must stay plain CSS, because Tailwind v4 can't be processed by Sass.

### Adding shadcn/ui components

Run this from `packages/shared-ux`, where the component and its dependencies install:

```bash
npx shadcn@latest add dialog
```

Running it from `apps/esperia-hub` fails with "Could not load the workspace config in
packages/shared". Then run `npm run format` (the generated file uses double quotes) and import it
with `import { Dialog } from '@esperia/shared-ux/components/ui/dialog'`. If the hub also imports the
underlying library directly (for example `toast` from `sonner`), add that library to the hub's
`package.json` too.

## Environment files

| File                               | Committed | Used by                                                                                 |
| ---------------------------------- | --------- | --------------------------------------------------------------------------------------- |
| `apps/esperia-hub/.env`            | yes       | **Default.** `npm run dev`: `demo-esperia` on the local emulators                       |
| `apps/esperia-hub/.env.production` | yes       | `vite build` (deploys) and `npm run dev:prod`: the real `esperia-internal-apps` project |
| `apps/esperia-hub/.env.example`    | yes       | Template listing the variables                                                          |
| `apps/esperia-hub/.env.local`      | **no**    | Personal overrides (git-ignored)                                                        |

The Firebase **web** config is a set of public identifiers, not secrets. Access is enforced by Auth, the security rules and the domain check. **Never commit real secrets.** Any other `.env` file, such as Cloud Functions secrets, stays git-ignored.

## Production safeguards

Local development can't reach production by accident:

- **Emulators by default.** Every local command uses the `demo-esperia` project. `demo-` projects only exist in the emulators.
- **Runtime guard** (`apps/esperia-hub/src/lib/environment.ts`). Before Firebase loads, the portal refuses to start on a local machine pointed at a real project, and shows why instead. It also refuses mismatched configs, such as emulator mode with a real project ID from a stray `.env.local`.
- **Explicit opt-in.** To debug against production data locally, run `VITE_ALLOW_PROD=true npm run dev:prod`. A red **PRODUCTION DATA** banner stays on screen the whole time.
- **No default deploy target.** `.firebaserc` has only named aliases (`prod`, `emulators`), so a plain `firebase deploy` fails with "No active project". Don't run `firebase use prod`, because that sets an active project on your machine and undoes this.
- **Guarded deploy script** (see below).

Also recommended in the consoles: give developers no deploy rights on the production project (IAM), and add App Check once deploys run from CI.

## Debugging in VS Code

Open **Run and Debug** and pick a configuration (`.vscode/launch.json`):

| Configuration          | What it does                                                                                                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Debug: full stack**  | Starts `npm run dev` with the functions debugger, opens Chrome on the portal, and attaches to Cloud Functions. Breakpoints work in both `apps/esperia-hub/src` and `apps/firebase-backend/src` |
| Portal: Chrome         | Attaches Chrome to an already running dev server on port 5173                                                                                                                                  |
| Functions: attach      | Attaches to functions started with `npm run dev -- --inspect-functions` (port 9229)                                                                                                            |
| Script: seed emulators | Runs `scripts/seed.ts` under the debugger                                                                                                                                                      |

While the functions debugger is attached, function timeouts are disabled and all functions share one process.

## Deploying

### One-time Firebase console setup

- **Authentication → Sign-in method:** turn on **Google**. Leave Email/Password off.
- **Authentication → Settings → Authorized domains:** add `esperia-hub.web.app`.
- **Authentication → Settings:** upgrade to **Firebase Authentication with Identity Platform**
  (free up to 50k monthly active users on Blaze). Do this before the first deploy: it's needed for
  the `beforeUserCreatedCheck` blocking function, which rejects non-company or unverified Google
  accounts before Firebase Auth creates them. The `hd` sign-in parameter only filters Google's
  account picker; this function is what keeps those accounts out.
- Create **Firestore** and **Storage** if they don't exist yet.
- **Billing:** Cloud Functions need the **Blaze** plan.

### Deploy

```bash
npx firebase login                  # with an account that has access to esperia-internal-apps
npm run deploy                      # rules + functions + hosting (site: esperia-hub)
npm run deploy -- --only hosting    # extra args go to `firebase deploy`
```

`npm run deploy` (`apps/firebase-backend/scripts/deploy.mjs`) checks everything before building:

1. The working tree is clean, you're on `main`, and `HEAD` matches `origin/main`, so you deploy exactly what's on GitHub.
2. You type the project ID `esperia-internal-apps` to confirm. In CI, pass `--yes` with `CI=true` instead.
3. It builds every workspace and checks the portal bundle contains the production config and not the demo one.
4. It runs `firebase deploy --project prod`.

### First org admin

Nobody can assign roles until one org admin exists. After you've signed in to the portal once:

```bash
npm run grant-role -- --email you@esperiaquantum.com --role org-admin --project esperia-internal-apps
```

This needs Application Default Credentials (`gcloud auth application-default login`). Add `--emulator` instead of `--project` to run it locally. From then on, manage roles on the portal's **Admins** page.

## Troubleshooting

| Problem                                                                                                         | Fix                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `Ports already in use`                                                                                          | Another emulator instance is running. Stop it (Ctrl+C in its terminal), or find it with `lsof -i :8080` (Windows: `netstat -ano | findstr :8080`) |
| `firebase-tools no longer supports Java version before 25`                                                      | Install JDK 25 and put it on your `PATH` (see [Prerequisites](#prerequisites))                                                  |
| `Firebase CLI … incompatible with Node.js v20`                                                                  | Run `nvm use` in the repo (Node 24)                                                                                             |
| Windows: `spawn UNKNOWN`, `Cannot find native binding` or `An Application Control policy has blocked this file` | Smart App Control is probably blocking the build tools; reinstalling won't help. See [Windows with WSL](#windows-with-wsl)      |
| `npm warn install-scripts …` during install                                                                     | Expected. npm 11 skips package install scripts by default, and nothing here needs them                                          |
| Signed in but a module says "No access"                                                                         | Ask an org admin for the role. It applies within seconds, with no sign-out                                                      |

## Contributing

Anyone can clone the repo, but only members of the [Esperia-Quantum](https://github.com/Esperia-Quantum) GitHub organization can push to it. To push over HTTPS, sign in with the GitHub CLI (`gh auth login`) or a personal access token, or clone with an SSH key instead.

1. Create a branch from `main`.
2. Before opening a pull request, run `npm run typecheck`, `npm run lint`, `npm run format:check` and, if you changed rules, `npm run test:rules`.
3. Push the branch and open a pull request against `main`.
