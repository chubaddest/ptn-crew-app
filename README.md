# PTN Crew Ops — Movers Database PWA

Protect The Nest LLC — Internal crew operations tool for managing movers, assembling job crews, and scheduling jobs.

## Stack
- **Next.js 14** — App router, API routes
- **Drizzle ORM** — Type-safe database queries
- **Turso (libSQL)** — SQLite at the edge, syncs across devices
- **Tailwind CSS** — PTN branded (navy #070d18, gold #d4a843)
- **PWA** — Installable on any device via Add to Home Screen

## Setup

### 1. Clone & Install
```bash
git clone https://github.com/chubaddest/ptn-crew-app.git
cd ptn-crew-app
npm install
```

### 2. Create Turso Database
```bash
# Install Turso CLI if needed
curl -sSfL https://get.tur.so/install.sh | bash

# Create database
turso db create ptn-crew
turso db show ptn-crew --url    # Copy the URL
turso db tokens create ptn-crew  # Copy the token
```

### 3. Configure Environment
```bash
cp .env.example .env.local
# Edit .env.local with your Turso URL and token
# Set your OWNER_PIN and CREW_LEAD_PIN
```

### 4. Push Database Schema
```bash
npm run db:push
```

### 5. Run Locally
```bash
npm run dev
# Open http://localhost:3000
```

### 6. Deploy to Vercel
```bash
# Connect repo to Vercel via dashboard or CLI
npx vercel
# Add environment variables in Vercel project settings
```

## Project Structure
```
src/
├── app/
│   ├── api/
│   │   ├── auth/route.ts        # PIN authentication
│   │   ├── movers/route.ts      # GET all, POST new
│   │   ├── movers/[id]/route.ts # GET, PUT, DELETE single
│   │   ├── jobs/route.ts        # GET all, POST with crew
│   │   └── jobs/[id]/route.ts   # GET, PUT, DELETE single
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── db/
│   ├── index.ts      # Turso client
│   └── schema.ts     # Drizzle schema (movers, jobs, job_crew)
└── lib/
    └── constants.ts   # Zones, regions, job types, orientation steps
```

## Database Tables
- **movers** — Full contractor roster (name, phone, email, zone, tier, status, pay rate, specialties, etc.)
- **jobs** — Scheduled jobs (type, date, arrival window, duration, address, status)
- **job_crew** — Junction table linking movers to jobs with snapshot data

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/movers | List all movers (with search/filter params) |
| POST | /api/movers | Create new mover |
| GET | /api/movers/:id | Get single mover |
| PUT | /api/movers/:id | Update mover |
| DELETE | /api/movers/:id | Delete mover |
| GET | /api/jobs | List jobs (with date filter) |
| POST | /api/jobs | Create job with crew assignment |
| GET | /api/jobs/:id | Get job with crew |
| PUT | /api/jobs/:id | Update job and/or crew |
| DELETE | /api/jobs/:id | Delete job |
| POST | /api/auth | PIN authentication |

## Phase 2 Features (Planned)
- Google Places address autocomplete
- Gmail API direct email to crew
- Twilio SMS notifications
- Google Calendar sync
- Contractor self-service portal
- Pay calculator per job
- Revenue reporting dashboard
- World Cup surge pricing toggle

---
Protect The Nest LLC | Atlanta, GA | 404-281-4842 | ptnmovers.com
