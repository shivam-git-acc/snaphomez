# SnapHomeZ

A property-listing and personalised alert platform.  
When a new house is listed, the system computes a **cosine-similarity score** between the house's feature vector and every matching user's preference vector, then fires an **SMS alert** (via Twilio) for every user whose score exceeds a threshold.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Architecture Overview](#architecture-overview)
3. [Prerequisites](#prerequisites)
4. [Project Structure](#project-structure)
5. [Backend Setup](#backend-setup)
6. [Frontend Setup](#frontend-setup)
7. [Database Setup](#database-setup)
8. [Seed Data](#seed-data)
9. [Running the App](#running-the-app)
10. [Feature Walkthrough](#feature-walkthrough)
11. [How the Matching Pipeline Works](#how-the-matching-pipeline-works)
12. [API Reference](#api-reference)
13. [Environment Variables](#environment-variables)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend API | FastAPI 0.136 + Python 3.10 |
| ORM | SQLAlchemy 2.0 |
| Database | PostgreSQL 14 + pgvector 0.4.2 |
| Vector similarity | pgvector `<=>` cosine distance operator |
| SMS | Twilio 9.10 |
| Frontend | React 19 + Vite 8 + Tailwind CSS v4 |
| Routing | React Router v7 |
| HTTP client | Axios |

---

## Architecture Overview

```
Browser (React)
    │
    │  REST / JSON
    ▼
FastAPI (port 8000)
    │
    ├── Auth          POST /api/auth/login
    ├── Houses        GET  /api/houses
    ├── Admin         GET/POST/PUT /api/admin/houses
    ├── Interactions  POST /api/interactions
    ├── Bookings      POST /api/bookings
    └── Alerts        GET  /api/alerts/me
            │
            ▼
    PostgreSQL (snapalert DB)
        ├── users
        ├── houses              ← house_vector vector(7)
        ├── interaction_logs
        ├── user_preference_stats  ← preference_vector vector(7)
        ├── bookings
        └── alerts
            │
            ▼
        Twilio SMS  (on new house listing)
```

### Key Data Flow — New House Listed

```
Admin adds house
    → house_service.create_house()
        → recompute_all_vectors()          # global min-max normalisation
        → matching_service.find_matching_users()
            → filter users by preferred_city / preferred_state
            → cosine similarity: house_vector <=> preference_vector
            → sort PREMIUM users first
            → for each user with score ≥ 0.3:
                → INSERT into alerts
                → twilio_service.send_alert_sms()   # SMS with match %
```

---

## Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Python | 3.10+ | |
| Node.js | 18+ | v24 confirmed working |
| PostgreSQL | 14+ | |
| pgvector extension | 0.4+ | See installation below |
| Twilio account | — | Trial account works; phone must be verified |

### Install pgvector (Ubuntu/Debian)

```bash
sudo apt install postgresql-14-pgvector
```

Then enable it in the database:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

---

## Project Structure

```
snaphomez/
├── backend/
│   ├── .env                  # credentials (not in git — create manually)
│   ├── requirements.txt
│   ├── seed.py               # populates DB with 50 houses + 5 users
│   └── app/
│       ├── main.py
│       ├── config.py
│       ├── api/
│       │   ├── admin.py
│       │   ├── alerts.py
│       │   ├── auth.py
│       │   ├── bookings.py
│       │   ├── houses.py
│       │   ├── interactions.py
│       │   └── health.py
│       ├── database/
│       │   └── connection.py
│       ├── models/
│       │   └── models.py
│       ├── schemas/
│       │   └── schemas.py
│       └── services/
│           ├── house_service.py
│           ├── matching_service.py
│           ├── normalization_service.py
│           ├── preference_service.py
│           ├── twilio_service.py
│           └── user_service.py
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── api/axios.js
        ├── context/UserContext.jsx
        ├── components/HouseCard.jsx
        └── pages/
            ├── Login.jsx
            ├── Home.jsx
            ├── HouseDetails.jsx
            ├── Admin.jsx
            └── MyMatches.jsx
```

---

## Backend Setup

### 1. Create and activate a virtual environment

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Create the `.env` file

```bash
# backend/.env
DATABASE_URL=postgresql://snapuser:snap123@localhost:5432/snapalert
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=+1xxxxxxxxxx
FRONTEND_URL=http://localhost:5173
```

> **Note:** `backend/.env` is excluded from git. Never commit credentials.

---

## Frontend Setup

```bash
cd frontend
npm install
```

---

## Database Setup

### 1. Create the PostgreSQL user and database

```bash
sudo -u postgres psql <<SQL
CREATE USER snapuser WITH PASSWORD 'snap123';
CREATE DATABASE snapalert OWNER snapuser;
GRANT ALL PRIVILEGES ON DATABASE snapalert TO snapuser;
SQL
```

### 2. Enable pgvector

```bash
sudo -u postgres psql -d snapalert -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

### 3. Create tables

Tables are created automatically on first backend startup via `init_db()`. Just start the backend and they appear:

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload
# [startup] Tables created. pgvector columns verified.
```

---

## Seed Data

The seed script populates the database with:

- **50 houses** across Austin TX, New York NY, Seattle WA, Miami FL, Denver CO  
- **5 users** (2 Premium, 3 Normal) with pre-built preference vectors

```bash
cd backend
source venv/bin/activate
python3 seed.py            # seed only if DB is empty
python3 seed.py --reset    # clear everything and reseed
```

### Seeded users

| Username | Type | Preferred City | Phone |
|---|---|---|---|
| `alice_premium` | PREMIUM | Austin, Texas | +919054138856 |
| `bob_premium` | PREMIUM | New York, New York | +919054138857 |
| `carol_normal` | NORMAL | Austin, Texas | +919054138858 |
| `dave_normal` | NORMAL | Seattle, Washington | +919054138859 |
| `eve_normal` | NORMAL | New York, New York | +919054138860 |

> **Login:** username + phone number (no password). If the username exists, the user is logged in; otherwise a new account is created.

---

## Running the App

Open two terminals.

**Terminal 1 — Backend**

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload
# Listening on http://localhost:8000
# API docs: http://localhost:8000/docs
```

**Terminal 2 — Frontend**

```bash
cd frontend
npm run dev
# Listening on http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Feature Walkthrough

### 1. Login

Navigate to `/login`. Enter a username and phone number.  
- Existing user → logged in  
- New user → account created  

Account type (Normal / Premium) and preferred city/state are set at login and control which alerts you receive.

### 2. Browse Listings (`/`)

- Available houses shown in a 3-column responsive grid  
- Sidebar filters: city, state, price range, min bedrooms, min sqft  
- **Save** logs a SAVE interaction and updates your preference vector  
- **Schedule Showing** creates a booking and marks the house as **Booked** — it disappears from listings immediately  
- **View Details** logs a CLICK interaction  

### 3. House Details (`/houses/:id`)

Full property details with neighbourhood score bars.  
Button states:  
- `Schedule Showing` — available  
- `Showing Scheduled ✓` — booked by you this session  
- `Already Booked` (disabled) — booked by anyone  

### 4. My Matches (`/matches`)

Houses that were matched to your preference profile when they were listed. Each card shows a **% match badge** (colour-coded: green ≥ 80%, indigo ≥ 60%, amber ≥ 40%).

### 5. Admin Dashboard (`/admin`)

- **Add House** — fills the form and submits → house is inserted, vectors recomputed, matching pipeline runs, SMS sent  
- **Edit House** — updates any field; vectors recomputed globally  
- **Mark Booked** — manually closes a listing  

---

## How the Matching Pipeline Works

### House Vector (7 dimensions)

Every house is represented as a 7-dimensional vector:

```
[price, sqft, bedrooms, bathrooms, school_score, walkability_score, crime_score]
```

All features are **globally min-max normalised** to `[0, 1]` across the entire dataset. Whenever a house is added or edited, all house vectors are recomputed.

### Preference Vector

Each user's preference vector is derived from their interactions:

```
saved_avg    = saved_vector_sum    / saved_count
clicked_avg  = clicked_vector_sum  / clicked_count
dismissed_avg= dismissed_vector_sum/ dismissed_count

preference_vector = clip(
    0.6 * saved_avg + 0.3 * clicked_avg - 0.1 * dismissed_avg,
    min=0, max=1
)
```

Updated after every SAVE, CLICK, or DISMISS action.

### Matching (on every new listing)

```
1. Filter users: preferred_city == house.city AND preferred_state == house.state
2. Cosine similarity via pgvector:
       score = 1 - (preference_vector <=> house_vector)
3. Sort: PREMIUM users first, then by score DESC
4. For each user with score >= 0.3:
       - Insert Alert row (sms_status = PENDING)
       - Send SMS via Twilio (sms_status → SENT or FAILED)
```

### SMS Format

```
🏠 SnapAlert
New property matches your preferences.

Property: Tarrytown Estate
Price: $3,800,000
Location: Austin, Texas
Match Score: 95%
Why: Matched on: school district, price range

Schedule Showing:
http://localhost:5173/houses/54
```

---

## API Reference

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check + DB ping |
| `POST` | `/api/auth/login` | Login or create user |
| `GET` | `/api/houses` | List available houses (filters: city, state, min_price, max_price, min_bedrooms, min_sqft) |
| `GET` | `/api/houses/{id}` | Single house detail |
| `POST` | `/api/interactions` | Log SAVE / CLICK / DISMISS (updates preference vector) |
| `POST` | `/api/bookings` | Book a house (marks it BOOKED, 409 if already taken) |
| `GET` | `/api/alerts/me?user_id=N` | Alerts for user, sorted by similarity score |
| `GET` | `/api/admin/houses` | All houses (admin) |
| `POST` | `/api/admin/houses` | Add house → triggers matching + SMS |
| `PUT` | `/api/admin/houses/{id}` | Edit house |
| `PATCH` | `/api/admin/houses/{id}/book` | Manually mark booked |

Interactive docs available at **http://localhost:8000/docs** when the backend is running.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `TWILIO_ACCOUNT_SID` | ✅ | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | ✅ | Twilio Auth Token |
| `TWILIO_PHONE_NUMBER` | ✅ | Twilio sender number (E.164 format) |
| `FRONTEND_URL` | — | Base URL used in SMS links (default: `http://localhost:5173`) |

> **Twilio Trial Accounts:** SMS can only be sent to verified numbers. Verify recipient numbers at [twilio.com/user/account/phone-numbers/verified](https://www.twilio.com/user/account/phone-numbers/verified) or upgrade to a paid account.
