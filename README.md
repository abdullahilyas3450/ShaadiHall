# 🏛️ ShaadiHall.com

An AI-powered event hall booking marketplace where customers interact with a sophisticated AI agent to find, verify, and book the perfect venue for their special occasions.

![ShaadiHall Preview](https://img.shields.io/badge/AI-Powered-purple?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green?style=for-the-badge&logo=fastapi)
![LangGraph](https://img.shields.io/badge/LangGraph-Agent-blue?style=for-the-badge)

See [Deployment](DEPLOYMENT.md) for the free hosted demo and local deployment checks.

## 💡 Overview

ShaadiHall simplifies the complex process of venue booking in Pakistan (starting with Lahore). Instead of browsing endless static lists, users can simply chat with our "Shaadi Agent" who understands natural language, filters halls based on real-time availability, budget, and capacity, and handles the booking process from start to finish.

## ✨ Key Features

### 👤 For Customers
- Browse venues at `/` without an account. Filter by area and guest count, sort by hourly rate, then sign in to reserve a selected hall. Sample photos are illustrative.
- **AI Chat Agent**: Natural language conversation (English/Urdu/Roman Urdu) to find halls.
- **Real-time Availability**: The agent cross-references booking schedules before recommending.
- **Smart Filtering**: Filter by location (DHA, Gulberg, etc.), guest count, and budget.
- **Booking review**: Check hall, guests, time and price before confirming in chat.
- **Booking History**: Track your current and past hall bookings.
- **Email Confirmations**: Automated receipts and booking details via optional Gmail SMTP for both booking paths.

### 🛠️ For Admins
- **Dashboard**: Overview of total bookings, revenue, and active halls.
- **Hall Management**: Add, edit, or deactivate halls in the marketplace.
- **Live Booking Feed**: Real-time updates on new bookings via WebSockets.
- Search reservations by venue, customer or event and filter by status or start date.

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **Styling**: Tailwind CSS 4 + Framer Motion (for animations)
- **Icons**: Lucide React
- **State Management**: React context and hooks
- **Client**: Axios with Interceptors for JWT management

### Backend
- **Framework**: FastAPI (Python 3.12)
- **AI Engine**: LangGraph + LangChain (Stateful Agent)
- **LLM**: OpenRouter free model router (`openrouter/free`)
- **Database**: Supabase (PostgreSQL)
- **ORM**: SQLAlchemy (Async)
- **Real-time**: WebSockets for admin live feeds
- **Auth**: JWT (Access + Refresh tokens) with BCrypt hashing

## 📁 Project Structure

```text
ShaadiHall/
├── frontend/                # Next.js Application
│   ├── src/
│   │   ├── app/            # App Router (Auth, Admin, User routes)
│   │   ├── components/     # UI Components (Admin, Chat, Halls)
│   │   ├── hooks/          # Custom React hooks (useChat, useAuth, etc.)
│   │   ├── lib/            # API client & Utility functions
│   │   └── store/          # Authentication context
├── backend/                 # FastAPI Application
│   ├── app/
│   │   ├── agent/          # LangGraph Agent logic (Nodes, Tools, Graph)
│   │   ├── models/         # SQLAlchemy DB Models
│   │   ├── routers/        # API Endpoints (Auth, Halls, Bookings, Chat)
│   │   ├── services/       # Business logic layer
│   │   ├── schemas/        # Pydantic validation models
│   │   └── ws_manager.py   # WebSocket connection management
└── supabase/                # Row-level security policy SQL
```

## 🚀 Getting Started

Use Python 3.12, Node.js 22 and a dedicated PostgreSQL database. Run commands from the repository root in separate terminals.

### Backend

```sh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m unittest test_smoke
cp -n .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Set `JWT_SECRET_KEY` in `backend/.env` to the generated value. Set `DATABASE_URL` to a PostgreSQL asyncpg URL. The API connects directly to Postgres and does not require Supabase SDK keys. Set `CORS_ORIGINS` to a JSON array of allowed frontend origins without trailing slashes.

For a **new, isolated demo database only**, create the tables and load sample data with the following commands. These scripts do not migrate existing schemas or configure Supabase policies.

```sh
python init_db.py
python seed_csv.py
uvicorn app.main:app --reload
```

Register through the UI. Initialization creates an inactive placeholder for historical bookings with a random password. It creates no default administrator. Review existing accounts created by older versions before using an existing database.

`GET /health` checks process liveness. Use `GET /halls/` to check database connectivity. Chat requires `OPENROUTER_API_KEY`. Booking email requires both `EMAIL_SENDER` and `EMAIL_PASSWORD`. The API stores the last ten exchanges per account in PostgreSQL. Older local SQLite checkpoints are not imported. The chat table uses row-level security with no public policies. Use the table owner for the API or configure a dedicated backend role with appropriate access.

### Phase 2 database upgrade

For an existing PostgreSQL database, back it up and apply [backend/phase2.sql](backend/phase2.sql) as the schema owner before deploying the API. New demo databases get this automatically through `init_db.py`. The migration requires `btree_gist` and takes a table lock. If it reports invalid or overlapping bookings, review those reservations before retrying. No existing rows are automatically cancelled.

Bookings use timezone-aware start and end timestamps. The UI uses Pakistan time and PKR. The database blocks overlapping pending and confirmed bookings for the same hall, allowing adjacent intervals. Conflicts return HTTP 409. Each API process uses up to five database connections.

Run `python check_postgres.py` in the backend virtual environment with PostgreSQL tools (`initdb`, `pg_ctl`) on PATH. It creates a temporary local cluster, uses simulated model responses, and disables email. It never reads or modifies your configured database.

After changing `requirements.in`, regenerate the Python 3.12 lock with `uv pip compile requirements.in -o requirements.txt` from the backend directory.

### Frontend

```sh
cd frontend
npm ci
cp -n .env.example .env.local
npm run dev
```

Open http://localhost:3000. Set `NEXT_PUBLIC_API_URL` to the API origin before building. Use `npm run build` and `npm start` for a production preview. Never put secrets in public frontend variables.

## Chat and the Phase 3 database upgrade

On existing databases apply [backend/phase3.sql](backend/phase3.sql) after Phase 2 using the schema owner. New demo databases apply both migrations through `init_db.py`. The API needs access to the private `chat_reviews` table under the same RLS conditions as `chat_memory`.

- The assistant is prompted to follow English, Roman Urdu and Urdu script. Search uses a total PKR budget and Lahore time. It requests missing details one at a time.
- Each model turn has a 25-second timeout and can call at most one tool. The server renders tool results directly. Recent context is limited to 6,500 characters from the last ten turns, plus the new message. Chat text may be sent to the OpenRouter model. Use fictional contact details for the demo.
- Type **My bookings** or **meri bookings** to see the ten most recent reservations. Use **Review cancellation** to select one. These actions work without an AI key. The My Bookings page shows the complete history.
- A booking review is a quote, not a hold. Only the latest review for an account is valid. It expires after ten minutes and is consumed on confirmation or dismissal. An expired review is unusable but may remain in the private table until replaced or the user is deleted.
- The model cannot commit a booking or a cancellation. The chat buttons submit the review ID and a boolean decision to `POST /chat/decision`. The API checks the signed-in owner and revalidates the price and slot. Typed messages alone never finalize a change. Type **review** to retrieve an active review after reloading.

## Contractor demo and browser QA

Use a fresh demo database. The seed contains 50 sample venues and 21 reservations dated relative to initialization in Pakistan time. Existing databases retain their old rows. Treat listings, ratings and photos as illustrative.

1. Register separate customer and contractor accounts with fictional details. Keep admin credentials private.
2. Verify the contractor's account UUID with the account holder and the demo database owner. Registration does not verify email ownership. Find the venue UUID in `GET /halls/`.
3. Set `CONTRACTOR_HALLS` in the backend environment to a JSON object mapping user UUIDs to venue UUIDs, for example `{"<user-uuid>":"<hall-uuid>"}` with both placeholders replaced. Restart the API and reload the browser. Remove the entry and restart to revoke access.
4. Book the assigned venue as the customer. Open **Schedule** as the contractor. The account keeps ordinary customer features and gains read-only access to that venue's current and future active time slots and statuses. Customer names, notes, titles, contacts and amounts are excluded. Cancel via **My bookings** or chat, then refresh **Schedule** to see the slot disappear.

### Run the interactive local demo

With dependencies installed, use the following commands from the project root. Stop other servers on ports 3000 and 18000 first. The build must use the API URL shown here.

```sh
(cd frontend && NEXT_PUBLIC_API_URL=http://127.0.0.1:18000 npm run build)
(cd backend && PATH="/usr/lib/postgresql/16/bin:$PATH" .venv/bin/python local_demo.py)
```

Open http://127.0.0.1:3000/login with the temporary credentials printed in the terminal. Use separate browser profiles for simultaneous sessions. The customer and contractor share a Royal Garden Hall reservation. Keep the admin login private. Ctrl+C stops the demo and discards the temporary database. AI provider requests and outgoing email are disabled.

### Automated browser QA

For automated QA, install dependencies as above and have Google Chrome and PostgreSQL server and client tools installed. Run from the project root with ports 13000 and 18000 free.

```sh
(cd frontend && NEXT_PUBLIC_API_URL=http://127.0.0.1:18000 npm run build)
(cd backend && PATH="/usr/lib/postgresql/16/bin:$PATH" .venv/bin/python check_browser.py)
```

The suite starts loopback servers and a disposable database, generates temporary passwords, and disables email and model calls. Rebuild with your intended API URL before using the production build elsewhere.

## 📄 License
This project is for demonstration purposes. All rights reserved.