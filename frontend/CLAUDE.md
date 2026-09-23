# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The React frontend of a two-module monorepo (`../backend` is Java 21 / Spring Boot / Postgres,
`../docs` is currently empty). It is a portfolio reference project; the brief it is built against
lives in `../../.claude/commands/001_setup.md` (`/001_setup`) and is worth reading before adding
scope — "fully working and demoable in under 10 minutes, not a sprawling half-finished app".

Vite + React 18 + TypeScript, Tailwind CSS v4, React Query for server state, axios,
react-router 7, Recharts, lucide-react icons. No state library beyond React Query and local
`useState`.

## Commands

```bash
npm run dev            # vite --mode dev on :3000, proxies /api to localhost:8080
npm run build          # type-check, then vite build --mode prod
npm run type-check     # tsc over all three tsconfigs (app, node, e2e)
npm run lint           # eslint .   (lint:fix, format for prettier)

npm test               # vitest run (src/**/*.{test,spec}.{ts,tsx} only)
npm run test:watch
npx vitest run src/app/components/pages/timer/Timer.test.tsx   # one file
npx vitest run -t 'derives the remaining time'                 # one test by name

npm run test:e2e       # playwright; starts its own vite dev server
npx playwright test e2e/pomodoro.spec.ts -g 'refused'          # one e2e test
npm run test:e2e:ui
```

Neither test suite needs the backend running: Vitest mocks the service modules, Playwright stubs
the network. `npm run dev` does need Spring Boot on :8080 (or `VITE_PROXY_TARGET` pointing
elsewhere).

Machine-specific config goes in `.env.dev.local` (git-ignored), **not** `.env.local` — vite loads
`.env.local` in every mode, including the production build. Every `VITE_` variable is inlined into
the bundle and is public.

## The decision everything else follows from

The server owns the clock. `POST /sessions` carries no timestamp; the backend sets `startedAt` and
`endedAt`, and the browser only ever derives from them.

- `useCountdown` (`src/app/components/pages/timer/useCountdown.ts`) recomputes
  `remaining = plannedDurationSeconds - (now - startedAt)` on every tick. The interval exists only
  to force a re-render — it never decrements a counter, so a throttled background tab or a sleeping
  laptop costs a frame, not seconds.
- The running session is a React Query query (`useActiveSession`), not component state, so a reload
  reconstructs the timer exactly.

Do not "fix" this by holding remaining seconds in state or by sending client timestamps to the API;
tests in `Timer.test.tsx` and `e2e/pomodoro.spec.ts` assert against both.

## Layering

`urls → services → queries → components`, and imports only ever go left to right.

- `app/urls/urls.ts` — the `Url` enum is the only place an endpoint path is written. `urlService`
  prefixes `VITE_API_VERSION` and fills `:name` path parameters.
- `app/services/**` — axios calls plus the request/response types. Each `*Types.ts` interface
  mirrors a specific backend class and names it in a doc comment; when a DTO changes on the Java
  side, change it here. `apiError.ts` mirrors the backend's single error shape and `messageOf()`
  turns any thrown value into a sentence (joining `fieldErrors` rather than dropping them).
- `app/queries/**` — React Query hooks. Cache keys live only in `queryKeys.ts`. Every session
  mutation invalidates both the `sessions` and `analytics` trees, because finishing a session
  changes both.
- `app/components/**` — `pages/<name>/` for routed screens, `reusable/` for shared bits, `layout/`
  for the header, `ui/` for the shadcn-style primitives (`Button`, `Card`, `Input`, `Badge`,
  `Table`, `Progress`). Components call query hooks, never services or axios directly.

`app/helpers/**` is cross-cutting and sits outside that chain:

- `axiosHelper` builds a secured (Bearer header read per request) or unsecured instance; its 401
  response interceptor clears the token and calls a listener that `AuthProvider` registers on
  mount, which keeps the module free of React and the router.
- `jwtHelper` decodes without verifying — the token decides only what to render; the server decides
  every permission. Every `localStorage` access is wrapped in try/catch (private windows throw).
- `envHelper.isEnabled` exists because vite inlines `VITE_` values as strings, so `"false"` is
  truthy. Read every boolean flag through it.
- `AuthProvider` reads the stored token synchronously in the `useState` initialiser, not in an
  effect — doing it in an effect bounces a hard load of a protected route to `/login`.

## Testing strategy

Two suites, stubbing at two deliberately different boundaries:

- **Vitest + RTL** (`src/**/*.test.tsx`) render through `src/test/renderWithProviders.tsx`, which
  wraps the *real* QueryClient, MemoryRouter and AuthProvider — only the service module is
  `vi.mock`ed. `vitest.setup.ts` stubs `ResizeObserver`, `matchMedia` and `Notification`, which
  jsdom lacks and Recharts/the timer need; keep those stubs there rather than branching in
  components.
- **Playwright** (`e2e/`) runs the whole app against `e2e/fixtures/api.ts`, a small *stateful* fake
  installed with `page.route`. It is stateful on purpose: the flow under test is start → complete →
  appears in history and analytics, which canned responses cannot assert. The fake also sets
  `startedAt`/`endedAt` itself and ignores the client, mirroring the real rule; its
  `startedSecondsAgo` option is how a spec puts a session at any point in its life without waiting.
  Backend behaviour (409s, ownership, the analytics SQL) belongs to the REST Assured suite in
  `../backend`, not here.

Selectors: `data-testid` is used only for containers a test needs to scope into
(`running-timer`, `timer-clock`, `stat-row`, `history-row`, `daily-chart`); everything else is
queried by role or text.

## Conventions

- Modules export a frozen-object namespace of small functions (`export const timeHelper = { ... }`)
  and components are named exports. No default exports anywhere.
- `strict` TypeScript with `noUnusedLocals`/`noUnusedParameters` across three project files — the
  e2e directory is checked by `tsconfig.e2e.json` (node types), not the app config, so run the full
  `type-check` script rather than a single `tsc`.
- Prettier: single quotes, semicolons, 100 columns, trailing commas.
- Styling is Tailwind v4 utility classes, wired in through `@tailwindcss/vite` (there is no
  `tailwind.config`). `src/index.css` declares the colour tokens once on `:root`, swaps them under
  `prefers-color-scheme: dark`, and maps them to role names in `@theme inline` (`bg-card`,
  `text-muted-foreground`, `bg-primary`, ...). Use those role names, never raw palette classes
  like `bg-blue-500`, or dark mode breaks. Recharts takes colours as SVG attributes, so charts
  read the raw tokens (`var(--series-1)`, `var(--grid)`).
- Primitives in `ui/` follow the shadcn pattern: variants via `class-variance-authority`, and a
  trailing `className` merged through `cn()` (`helpers/styles/cn.ts`, clsx + tailwind-merge) so
  a caller can override a default. Toggle buttons use `variant="chip"` and are styled off
  `aria-pressed`, so what is shown and what is announced cannot disagree.
- Comments in this codebase explain *why* a choice was made, not what the line does. Match that.
