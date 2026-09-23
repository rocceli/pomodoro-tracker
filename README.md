# Pomodoro Tracker

A full-stack Pomodoro timer with focus analytics and a small blog that measures reading time.
You sign up, start a focus session, pause or finish it, and a dashboard shows your daily focus
time, your streaks and your history. Everything a person would call "the time", whether it is
focus time or reading time, is measured by the server. The browser never reports it.

```
pomodoro-tracker/
├── backend/            Java 21 · Spring Boot 3.4 · PostgreSQL 16 (REST API)
├── frontend/           React 18 · TypeScript · Vite (single-page app)
├── docs/blog.md        Deep dive: server-measured reading time, HQL vs Criteria vs native SQL
├── docker-compose.yml  Database + API + web with one command
└── .env.example        The values compose needs
```

---

## Quick start

### With Docker (recommended)

```bash
cp .env.example .env
# Fill in the two required values:
#   JWT_SECRET  -> openssl rand -base64 48
#   DB_PASSWORD -> any password
docker compose up --build
```

Open **http://localhost:3000**. Only the frontend publishes a port. nginx serves the app and
forwards `/api` to the backend, and Postgres cannot be reached from the host at all.

### Local development

You need Java 21, Maven 3.9+, Node 22 and a running PostgreSQL 16.

```bash
# Backend (http://localhost:8080)
cd backend
cp .env.example .env          # set JWT_SECRET and DB_PASSWORD
mvn spring-boot:run

# Frontend (http://localhost:3000, proxies /api to :8080)
cd frontend
npm install
npm run dev
```

Swagger UI is served at **http://localhost:8080/swagger-ui.html** and the OpenAPI document at
`/v3/api-docs`.

---

## Features

- **Timer**: work sessions, short breaks and long breaks, with pause, resume, complete and
  abandon. Reloading the page or closing the laptop does not lose the timer.
- **Analytics**: focus time per day in *your* time zone, completed sessions, current and longest
  streak, and a daily chart.
- **History**: a paginated list of past sessions.
- **Blog**: posts with a server-measured reading clock, "are you still reading?" engagement
  checks, and search filters for keyword, reading time and your own progress.
- **Accounts**: registration and login with JWT. Your data is visible only to you.

---

## Technologies

### Backend

| Area | Technology | Notes |
| --- | --- | --- |
| Language / runtime | **Java 21** | |
| Framework | **Spring Boot 3.4** (Web, Data JPA, Security, Validation) | |
| Database | **PostgreSQL 16** | |
| ORM | **Hibernate 6** | Mappings are validated against the schema at startup (`ddl-auto: validate`) |
| Migrations | **Flyway** | Owns the schema: `V1` baseline, `V2` pause, `V3` blog, `V4` seed posts |
| Auth | **Spring Security** + **JJWT 0.12** (HS256) + **BCrypt** | Stateless. No server session, no cookies |
| API docs | **springdoc-openapi** (Swagger UI) | |
| Boilerplate | **Lombok** | |
| Build | **Maven** | |

### Frontend

| Area | Technology | Notes |
| --- | --- | --- |
| Language | **TypeScript 5** (strict) | |
| UI | **React 18** | |
| Build / dev server | **Vite 8** | |
| Server state | **TanStack React Query 5** | No other state library. Everything else is local `useState` |
| HTTP | **axios** | |
| Routing | **React Router 7** | |
| Styling | **Tailwind CSS v4**, class-variance-authority, clsx, tailwind-merge | shadcn-style primitives, light and dark themes |
| Charts | **Recharts** | |
| Icons | **lucide-react** | |
| Code quality | **ESLint 9**, **Prettier** | |

### Infrastructure

| Area | Technology |
| --- | --- |
| Containers | **Docker** multi-stage builds, **Docker Compose** |
| Web server / reverse proxy | **nginx 1.27** |
| Runtime images | `eclipse-temurin:21-jre-alpine`, `nginx:1.27-alpine`, `postgres:16-alpine` |

---

## How it works: the server owns the clock

This one design decision shapes most of the code.

- `POST /api/v1/sessions` carries **no timestamp**. The server records `startedAt` and `endedAt`.
- The frontend's `useCountdown` hook works out
  `remaining = plannedDuration − (now − startedAt)` on every tick. The interval only triggers a
  re-render and never counts anything down itself. A throttled background tab or a sleeping
  laptop therefore costs one frame, not several seconds.
- A **pause** does not stop a clock. The server records how long the session was paused
  (`accumulated_paused_seconds`), and focus time is `(ended_at − started_at) − paused`. A
  browser that lies about its pauses changes nothing.
- **Reading time** follows the same rule. The browser sends heartbeats while a post is on
  screen, and the server credits the time between two heartbeats, capped at one interval plus a
  grace period. See [`docs/blog.md`](docs/blog.md) for the full design.

---

## Optimizations

### Database and queries

- **Composite index** `(user_id, started_at DESC)` supports every analytics and history query.
- **Partial unique index**: at most one `ACTIVE` or `PAUSED` session per user, enforced by the
  database. A double click on *Start* can never open two timers, and no trigger is needed.
- **Aggregation happens in Postgres.** Daily focus totals are one native query that uses
  `AT TIME ZONE :zoneId`, so a year of history takes one round trip, not a year of rows. Sessions
  are grouped by the *user's* calendar day, not the server's.
- **CHECK constraints** protect data integrity: an ended session must have `ended_at`, paused
  time can never exceed the session length, and so on. A bug fails loudly instead of quietly
  saving bad numbers.
- **The right query style for each job** (details in [`docs/blog.md`](docs/blog.md)):
  - **Criteria API** for blog search. It has 16 possible filter combinations and builds only the
    predicates that are set. It uses a correlated `EXISTS` instead of a join, so rows are never
    multiplied.
  - **HQL constructor expressions** return DTOs directly. Nothing enters the persistence
    context, and the post body is never loaded.
  - **HQL `count(...) FILTER (WHERE ...)`** gets several totals in a single pass.
  - **`IN :postIds`** loads reading progress for a whole page at once (no N+1 queries).
  - **Native `INSERT ... ON CONFLICT DO NOTHING`** makes "open a post" idempotent without a
    check-then-insert race.
  - **Native `PERCENTILE_CONT`** computes median reading time. The median is used rather than the
    mean so one forgotten open tab cannot skew a post's figure.
- **Pessimistic row lock** (`SELECT ... FOR UPDATE`) on reading heartbeats, so two tabs can never
  credit the same seconds twice.
- **`word_count` is stored**, not counted on every request, so search can filter on reading time
  cheaply.
- **`open-in-view: false`** stops lazy loading from firing queries during JSON rendering.

### Backend application

- **Stateless JWT auth**: no server-side session store, so the API scales horizontally.
- **Every limit lives in `application.yml`**: session durations, page sizes and reading rules.
  They can be tuned per environment without a code change.
- **Pure, clock-free domain logic**: `StreakCalculator` and `ReadingTimeTracker` take `now` as a
  parameter. That makes them deterministic and fast to test.

### Frontend

- **React Query caching** with a `staleTime` of 30–60 s avoids refetching data the user has just
  seen. Cache keys are defined in one place (`queryKeys.ts`), and each session mutation
  invalidates exactly the `sessions` and `analytics` trees.
- **The running session is a query, not component state**, so a page reload rebuilds the timer
  exactly.
- **Page Visibility API**: reading heartbeats stop while the tab is hidden and resume when it is
  shown again.
- **The token is read synchronously** in `AuthProvider`'s initial state, so a hard reload of a
  protected route does not bounce through `/login`.
- **A single origin in both dev and prod** (Vite proxy, then nginx proxy) means no CORS
  preflight requests on every API call.

### Delivery

- **nginx caching**: hashed `/assets/*` files are served with `Cache-Control: public, immutable`
  for a year. `index.html` is `no-cache`, so a deployment reaches users immediately.
- **gzip** compression for CSS, JS, JSON and SVG.
- **SPA fallback** (`try_files ... /index.html`) lets deep links such as `/analytics` load
  directly.
- **Layered Docker builds**: `mvn dependency:go-offline` and `npm ci` each run in their own
  layer, so a source change does not download dependencies again.
- **Small runtime images**: JRE-only Alpine for the API and nginx Alpine for the web app. The
  backend runs as a **non-root** user.
- **Health-checked startup order**: db → backend → frontend, so `docker compose up` works on the
  first try.

---

## Test suite

About 160 automated tests in five layers. Each layer mocks at a deliberately different boundary,
so every behaviour is tested once, where it is cheapest to test.

| Layer | Tools | What it covers | Where |
| --- | --- | --- | --- |
| **Backend unit** | JUnit 5, Mockito, AssertJ | Business rules in isolation, no Spring context and no database | `backend/src/test/java/ut/**/*Test.java` |
| **Backend integration** | Spring Boot Test, **Testcontainers** (PostgreSQL 16), **REST Assured** | The whole stack over real HTTP against a real Postgres: security filters, controllers, validation, Flyway migrations, the analytics SQL | `backend/src/test/java/org/pomodoro/**/*IT.java` |
| **Frontend unit / component** | **Vitest**, React Testing Library, user-event, jsdom | Components rendered with the *real* QueryClient, router and AuthProvider. Only the service modules are mocked | `frontend/src/**/*.test.ts(x)` |
| **End-to-end** | **Playwright** (Chromium) | The real app in a real browser against a small *stateful* fake API | `frontend/e2e/*.spec.ts` |
| **Static checks** | TypeScript `tsc` (3 projects), ESLint, Prettier | Types, lint and formatting | `npm run type-check`, `npm run lint` |

### What is tested

**Backend unit tests (~68)**

| Test class | Focus |
| --- | --- |
| `SessionServiceTest` | Start, pause, resume, complete, abandon; ownership; state transitions |
| `ReadingTimeTrackerTest` | Every reading-time rule, driven with exact instants |
| `StreakCalculatorTest` | Current and longest streaks, including the "yesterday still counts" edge case |
| `AnalyticsServiceTest` | Dashboard totals and date ranges |
| `ReadingServiceTest` | Ownership, missing rows, stale engagement checks |
| `StartSessionRequestValidatorTest`, `RegisterRequestValidatorTest` | Input validation bounds |

**Backend integration tests (~48)**

| Test class | Focus |
| --- | --- |
| `SessionIT` | The full session lifecycle over HTTP, 409 for a second active session, someone else's session is a 404 |
| `BlogIT` | Criteria filters, HQL aggregates, the native median report, the upsert |
| `AuthIT` | Register, login, bad credentials, protected endpoints |
| `AnalyticsIT` | Time-zone-aware day bucketing, run as real SQL in Postgres |

All integration tests share **one Spring context and one Postgres container**, so the suite pays
the start-up cost only once. The test profile shrinks the reading rules so `BlogIT` can watch a
post get read within about a second.

**Frontend (~35 Vitest + ~9 Playwright)**

- `Timer.test.tsx`: remaining time is *derived* from `startedAt`, and requests never carry client
  timestamps.
- `Analytics.test.tsx`, `Blog.test.tsx`, `BlogPost.test.tsx`, `timeHelper.test.ts`.
- `e2e/pomodoro.spec.ts`: start → complete → the session appears in history and analytics.
- `e2e/blog.spec.ts`: open a post, answer the engagement check, see the post marked as finished.

### Running the tests

```bash
# Backend (Docker must be running for the integration tests)
cd backend
mvn clean test                       # unit tests only
mvn clean verify                     # unit + integration tests
mvn clean verify -Dskip.ut=true      # integration tests only

# Frontend (the backend does not need to be running)
cd frontend
npm test                             # Vitest
npm run test:e2e                     # Playwright (starts its own dev server)
npm run test:e2e:ui                  # Playwright interactive UI
npm run type-check && npm run lint
```

### Troubleshooting the integration tests

- **"client version 1.32 is too old"**: Docker 29+ rejects old API versions. The POM pins
  Testcontainers 1.21.3 and API version `1.44`. On a Docker older than 25, lower
  `testcontainers.api.version` in `pom.xml`.
- **No Docker available** (for example in CI without Docker-in-Docker), or container ports cannot
  be published to the host: point the suite at an existing Postgres instead.

  ```bash
  TEST_DB_URL=jdbc:postgresql://localhost:5432/pomodoro_test \
  TEST_DB_USERNAME=postgres TEST_DB_PASSWORD=postgres \
  mvn clean verify
  ```

---

## API overview

All endpoints are under `/api/v1` and, apart from auth, need `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/register` · `/auth/login` | Create an account and get a token, or log in |
| POST | `/sessions` | Start a session (`type`, `plannedDurationSeconds`) |
| POST | `/sessions/{id}/pause` · `/resume` · `/complete` · `/abandon` | Change a session's state |
| GET | `/sessions/active` | The running or paused session, if any |
| GET | `/sessions` | Paginated history |
| GET | `/analytics` | Daily focus, totals and streaks |
| GET | `/blog/posts` · `/blog/posts/{slug}` | Search posts, or read one |
| POST | `/reading` · `/reading/{id}/heartbeat` · `/reading/{id}/engagement` | Reading-time tracking |
| GET | `/reading/summary` | Reading totals, recent reading, most read posts |

The full, interactive reference is in Swagger UI.

---

## Configuration

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `JWT_SECRET` | **yes** | none | HS256 signing key (at least 256 bits). Generate one with `openssl rand -base64 48` |
| `DB_PASSWORD` | **yes** | none | Postgres password |
| `DB_URL` | no | `jdbc:postgresql://localhost:5432/pomodoro` | Backend datasource |
| `DB_USERNAME` / `DB_NAME` | no | `postgres` / `pomodoro` | |
| `JWT_LIFE_IN_MILLISECONDS` | no | `43200000` (12 h) | Token lifetime |
| `CORS_ALLOWED_ORIGINS` | no | `http://localhost:3000,...` | Only needed if the API runs on its own origin |
| `WEB_PORT` | no | `3000` | Host port for docker compose |

The two required secrets have **no defaults on purpose**. Compose refuses to start without them,
so a development key cannot slip into production unnoticed.

For the frontend, machine-specific values go in `frontend/.env.dev.local`, **not**
`.env.local`, because Vite loads `.env.local` into the production build too. Every `VITE_`
variable ends up in the public JavaScript bundle, so never put secrets there.

---

## Further reading

- [`docs/blog.md`](docs/blog.md): how reading time is measured, and when to use HQL, Criteria or
  native SQL.
- [`frontend/CLAUDE.md`](frontend/CLAUDE.md): frontend architecture, layering and conventions.
