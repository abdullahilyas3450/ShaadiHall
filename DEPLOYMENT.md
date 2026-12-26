# ShaadiHall demo deployment

Use the `phase6-demo` branch. The [Render Blueprint](render.yaml) builds the Next.js export and serves it from one Python process with the API mounted at `/api`. Keep one worker because WebSocket subscriptions live in memory. Dynamic venue IDs use `/venue?id=…`. Existing `/halls/{uuid}` links redirect. Only `frontend/out` is served as static content.

## Cost and access

- Use [Render Free](https://render.com/docs/free) in a Hobby workspace with no payment method or billable add-ons. Verify shared usage and billing before creating the service. A workspace gets 750 free instance hours per month. Build minutes and bandwidth also have limits. Stop if a card, paid plan or automatic overage billing is required. Expect around a minute to wake after 15 idle minutes. [WebSockets](https://render.com/docs/websocket) use WSS on HTTPS. Gmail SMTP is disabled because free services block port 587.
- Use a fresh [Neon Free](https://neon.com/docs/introduction/plans) project near Singapore. Check the dashboard limits first. Free compute suspends after five idle minutes and the project has 100 CU-hours per month. Health checks deliberately avoid querying the database.
- This is a public, simulated demo. Use fictional data and separate accounts. Leave AI and email credentials unset. Booking history and reviewed cancellations still work. Never publish admin credentials, database URLs or login tokens.

## Database and launch

1. Select the new project's direct Postgres connection as schema owner. Format the secret for SQLAlchemy as `postgresql+asyncpg://USER:PASSWORD@HOST/DB?ssl=verify-full`, with URL-encoded credentials. Replace the provider's query string. Keep this value in private environment settings.
2. Initialize only the empty demo database from `backend` with the virtual environment active. Set `DATABASE_URL` privately for this shell and generate a temporary `JWT_SECRET_KEY` using `export JWT_SECRET_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"`. Run `python init_db.py && python seed_csv.py` once. Confirm 50 halls and 21 sample bookings. Clear the shell variables afterwards. Application startup never runs migrations or seeds.
3. Create the Blueprint from `phase6-demo` at the repository root. Verify the preview lists one free web service. Supply only the prepared database secret. Render generates a separate persistent signing key. Disable automatic Blueprint sync and keep automatic deploys off. Do not add a paid database or disk.
4. Check `/api/health`, `/api/halls/`, landing page, registration, venue deep links and session refresh over HTTPS. Verify a contractor UUID privately and set the mapping per [README](README.md#contractor-demo-and-browser-qa). Test a reservation, a conflict, its appearance on the assigned schedule, and cancellation. For the admin feed use a privately provisioned admin account and confirm a WSS event arrives. Never promote an account by unverified email alone.
5. For rollback, redeploy the previous verified commit or suspend the demo. Do not delete the database or rerun seed scripts to roll back application code. Check usage before each demo.

## Rehearse locally

After installing dependencies, run from the repository root with local Chrome and PostgreSQL tools. The browser suite starts temporary services, uses a disposable database and stops both when done.

```sh
(cd frontend && SHAADI_EXPORT=1 NEXT_PUBLIC_API_URL=/api npm run build)
(cd backend && QA_EXPORT=1 PATH="/usr/lib/postgresql/16/bin:$PATH" .venv/bin/python check_browser.py)
```

Rebuild without `SHAADI_EXPORT` before using `next start`.
