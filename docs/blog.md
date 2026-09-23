# The blog, and server measured reading time

A blog sits alongside the timer. Every post shows a reading clock, and the time on it is measured
by the server, never by the browser. It works the same way as the pomodoro sessions. The blog also
shows the three ways of querying through Hibernate: HQL, the Criteria API and native SQL. Each one
handles the query it suits best.

## How reading time is measured

```
page visible ──▶ POST /reading {postId}                 open or resume; time away is never credited
every 10s    ──▶ POST /reading/{id}/heartbeat {scroll%} server credits now - lastHeartbeatAt,
                                                        capped at interval + grace (15s)
after 45s    ◀── response carries engagementCheck {token, secondsRemaining}
button       ──▶ POST /reading/{id}/engagement {token}  in time: passed, clock keeps running
no answer    ──  deadline passes                        clock stops at the deadline, check missed,
                                                        timerPaused = true until the button is pressed
tab hidden   ──▶ one last heartbeat, then silence       re-opened (not credited) when shown again
```

- **No heartbeat carries a duration.** The server credits the wall clock time between two
  heartbeats. Sending them faster earns nothing. A gap longer than one interval plus grace (a
  sleeping laptop, a throttled tab) counts as one interval plus grace at most.
- **The engagement check is what makes this more than "the tab was open".** A random token is
  issued after a set amount of credited reading. The reader hands it back by pressing *I'm still
  reading*. If nobody answers, crediting stops at the deadline. A token can be answered once, so a
  second tab gets a 409 rather than a second pass.
- **A post counts as read** once the reader has spent a set share of its estimated reading time on
  it *and* scrolled to the end. Time alone would credit a tab left open on the first paragraph.
  Scrolling alone would credit someone who flicked straight to the bottom.
- **One row per reader per post** (`reading_session`, unique on reader and post). Every visit
  resumes it, so two tabs share one clock. Heartbeats take a `SELECT ... FOR UPDATE` row lock, so
  two tabs reporting at the same moment cannot credit the same seconds twice.

The rules live in `ReadingTimeTrackerImpl` and take `now` as an argument, so
`ReadingTimeTrackerTest` drives every path with exact instants. Every number comes from
`blog.reading` in `application.yml` and is bound to the `ReadingRules` record. The integration
test profile shrinks them so `BlogIT` can see a post read and a check issued in about a second.

## HQL, Criteria and native SQL: which query uses which

| Query | Style | Why this style | Where |
| --- | --- | --- | --- |
| Blog search: keyword, max reading time, *my* progress | **Criteria API** | Every filter is optional, which gives 16 possible WHERE clauses. Criteria builds only the predicates that are set, with every value bound as a parameter. "Finished by me" is a correlated `EXISTS` subquery on `reading_session`, not a join, so rows are never multiplied. | `BlogPostSearchRepositoryImpl` |
| Lock a session for a heartbeat | **HQL** + `@Lock(PESSIMISTIC_WRITE)` | Fixed shape. The lock mode is declared, not written into SQL. | `ReadingSessionRepository#findByIdForUpdate` |
| My totals in one pass | **HQL**, with `count(s) FILTER (WHERE …)` | `FILTER` on an aggregate is HQL 6 syntax, not JPQL. It counts finished posts alongside started ones without a second query. | `ReadingSessionRepository#findTotals` |
| My recent reading | **HQL** constructor expression | `SELECT new …ReadingHistoryRow(…)` returns DTOs directly, nothing is added to the persistence context, and the post body is never selected. | `ReadingSessionRepository#findRecentReading` |
| Progress for a page of posts | **HQL** `IN :postIds` | One query per page, not one per post. | `ReadingSessionRepository#findByReaderAndPostIds` |
| Posts that hold readers longest | **Native SQL**: `@NamedNativeQuery` + `@SqlResultSetMapping` / `@ConstructorResult` | Needs `PERCENTILE_CONT(0.5) WITHIN GROUP` (the median), which HQL does not have. It is a report, so what runs should be exactly what is written. The result set mapping reads each row into a record through its constructor. | `BlogPost` (declaration), `PostEngagementRepositoryImpl` (execution) |
| Open a post idempotently | **Native SQL** `INSERT … ON CONFLICT DO NOTHING` | HQL has no upsert. Check-then-insert races (two tabs, or React StrictMode), and a failed insert aborts the whole PostgreSQL transaction. | `ReadingSessionRepository#insertIfAbsent` |

The median, rather than the average, is deliberate. One reader who left a tab open would drag an
average up for every post they touched.

## API

| Method | Path | |
| --- | --- | --- |
| GET | `/api/v1/blog/posts?keyword=&maxReadingMinutes=&progress=&page=&size=` | Criteria search, newest first, with the caller's progress on each post |
| GET | `/api/v1/blog/posts/{slug}` | One post with its body |
| POST | `/api/v1/reading` `{postId}` | Open or resume reading |
| POST | `/api/v1/reading/{id}/heartbeat` `{scrollPercent}` | Still on screen |
| POST | `/api/v1/reading/{id}/engagement` `{token}` | Answer a check; 409 if already answered or replaced |
| GET | `/api/v1/reading/summary` | Totals and recent reading (HQL), most read (native) |

Somebody else's reading session is a 404, not a 403, as everywhere else in the API. Posts are
editorial content seeded by `V4__seed_blog_posts.sql`; there is no endpoint that writes one.

## Tests

- `ReadingTimeTrackerTest`: every reading rule, with exact instants.
- `ReadingServiceTest`: ownership, missing rows, stale checks, the fixed clock.
- `BlogIT`: the Criteria filters, both HQL aggregates, the native report and the upsert, run
  against PostgreSQL over HTTP.
- `Blog.test.tsx`, `BlogPost.test.tsx`: the list and its filters; heartbeats carry no duration;
  the engagement prompt answers with the server's token.
- `e2e/blog.spec.ts`: open a post, answer the check, see it finished, and see the list agree.
