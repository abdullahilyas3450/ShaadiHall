# ShaadiHall project handoff

Updated 2026-12-25. **Phase 6 deployment preparation passed locally. Remote launch and verification pending.**

ShaadiHall is a Lahore wedding and event venue marketplace with manual booking, an AI assistant and an admin dashboard. The owner wants a polished live demo that customers and contractors can try. Work through the phases in order and keep deployment at **$0/month**. The owner approved publishing a new branch and a $0 public demo. No paid resources.

## Phase 6 handoff

- Phase 1–4 checkpoint `92b208e` is on origin/dev. Phase 5 and hosting changes are on `phase6-demo`. The interactive local demo was stopped and its database discarded.
- Follow [DEPLOYMENT.md](DEPLOYMENT.md) for Render Free and Neon Free. The exported Next site and FastAPI share an origin. The WebSocket authenticates with the first message and closes at token expiry. Deploy client and API together.
- Local lint, both builds, all four smoke tests, PostgreSQL checks and Chrome QA against both server layouts passed. No hosted service or database has been verified yet. No live Supabase changes. Keep `.phase1-backup/` private and out of Git. Only use fresh demo data.
- Existing databases require backups and phase2.sql then phase3.sql before use. The demo uses a fresh isolated database. No default admin.

## Phase 4 handoff

- Public visitors can browse active listings at `/`. Login and registration preserve a selected hall UUID. Session restoration calls `/auth/me`, with the existing refresh endpoint for expired access tokens. The customer and admin layouts still guard their routes.
- Ivory, burgundy, gold, system serif headings and a floral mark are design choices for review. Local illustrative WebP photos are in [frontend/public/venues](frontend/public/venues). Hall cards, details and chat label fallback images. Replace with verified photos before presenting any venue as real. No external font or paid asset dependency.
- The shared catalogue replaces HallGrid. Responsive navigation replaces the duplicate admin sidebar. The widget uses a mobile header launcher and hides on full chat. Reservations use native dialogs, PKT input and hourly totals. Admin search and filters run locally across all API pages for this demo. Revisit this strategy before scaling. Dashboard booking value represents confirmed reservations, not payments.
- Frontend lint, TypeScript and production build passed with Node 22. Temporary Playwright checks in headless Chrome with mocked HTTP responses passed at 1366 and 375 px widths. Covered landing and search, selected venue through login, Escape dismissal, booking submission with PKT conversion, history, session restoration, role redirects, Urdu input, widget response, dashboard, booking filters, edit dialog, logout and venue error retry. WebSocket offline state was visible. The temporary script and screenshots are outside the repository.

## Phase 5 handoff

- Rechecked all local suites successfully. [Interactive demo instructions](README.md#run-the-interactive-local-demo) use `backend/local_demo.py` and a disposable cluster. Verified all three logins in Chrome, matching Royal Garden Hall reservation times in both views and the connected admin feed. Each run creates fresh credentials.

- Fresh seeds remove customer and venue contact fields, use demo event identifiers, and include past, upcoming and cancelled reservations at 18:00–23:00 PKT relative to initialization. Existing databases and Git history are unchanged. Use a new demo database.
- Contractor access is an extra permission on ordinary users. The backend environment maps a verified account UUID to one venue UUID via `CONTRACTOR_HALLS`. No schema change. The Schedule link opens a read-only view of current and upcoming active slots. See [README.md](README.md#contractor-demo-and-browser-qa) for assignment, revocation, walkthrough and test commands.
- Production build, lint, four smoke tests including mocked SMTP, and disposable PostgreSQL integration passed. The new Chrome suite runs against Next, FastAPI and PostgreSQL on loopback with random credentials. It checks mobile registration, expired JWT refresh, PKT price and time, 409 conflict, admin WebSocket delivery and edits, contractor scope and redaction, cancellation review expiry, confirmation, replay and offline fallback in all three languages. No live database was accessed.
- Next verify live English, Urdu and Roman Urdu model turns with an OpenRouter key and optional SMTP delivery with a controlled test mailbox and authorization. Credentials were unavailable. Phase 6 covers hosting research, deployment and live verification within the zero-cost constraint.

### Venue image source

Built-in imagegen prompt for the four local WebP tiles, numbered 0–3 in reading order.

> A full bleed photographic contact sheet of FOUR separate wedding venue photographs, equal 2 by 2 grid, precisely edge to edge without gutters or borders, landscape 3:2 overall. Luxury Lahore Pakistani wedding venue editorial photography, no people or text. Top left: spectacular wide symmetrical frontal view inside a twilight ivory draped marquee, warm luminous crystal chandeliers hanging amidst lush overhead greenery, glowing strings of lights, pink and ivory roses massed along a reflective center aisle leading to a Pakistani wedding sofa stage. Top right: sunlit outdoor lush garden lawn with pale pink rose pergola and rows of white chairs under trees. Bottom left: regal classic gold ballroom with ornate high ceilings, amber chandelier, round tables and deep red roses. Bottom right: blue hour outdoor historic Mughal arched sandstone haveli courtyard, fairy lights and vibrant marigold mehndi decor. Cinematic, real estate magazine quality with natural rich shadows, exquisite fine detail.

## Existing behavior to preserve

- Phase 1 cleaned dependencies and configuration. Next.js 16 App Router, TypeScript, Tailwind 4, React context and Axios connect to Python 3.12 FastAPI, async SQLAlchemy and PostgreSQL. Use Node 22. Public API origin is `NEXT_PUBLIC_API_URL`. Backend secrets stay server-side. `/health` checks liveness only.
- Phase 2 unified chat and form bookings. Prices are hourly in PKR, shown as totals for the selected interval. Display Pakistan time and submit offset-aware timestamps. PostgreSQL blocks overlapping active reservations, allows adjacent slots and releases cancelled ones. Conflicts return HTTP 409. Both paths support admin notifications and optional email.
- Phase 3 uses LangGraph and OpenRouter free models with English, Urdu and Roman Urdu prompting. PostgreSQL retains ten exchanges per account. Chat history commands such as “My bookings” and “meri bookings” show ten recent reservations without a model. The My Bookings page shows full reservation history.
- Chat creation and cancellation require an explicit review button. Only the latest review is valid for ten minutes. `POST /chat/decision` takes `review_id` and boolean `confirm`. Typed “yes” or “review” retrieves the review without approving it. Never bypass ownership, price and availability checks.

## Verification baseline

Before Phase 4 the project passed three backend smoke tests and isolated PostgreSQL integration checks with 50 halls and 21 sample bookings. Checks covered racing requests, overlapping and adjacent reservations, cancellation, account isolation, expired/replayed/repriced reviews and simulated model failure. The integration suite uses mocked AI, disables email and bypasses the chat rate limit for scripted turns. Live multilingual responses, SMTP delivery, hosted deployment and browser flows against the real API remain unverified.

Run from the repository root after setup. PostgreSQL server tools must be on PATH for the disposable cluster. This machine has them under `/usr/lib/postgresql/16/bin`.

```sh
(cd frontend && npm run lint && npm run build)
(cd backend && .venv/bin/python -m unittest test_smoke)
(cd backend && PATH="/usr/lib/postgresql/16/bin:$PATH" .venv/bin/python check_postgres.py)
```
