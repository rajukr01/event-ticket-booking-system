# Event Ticket Booking System

Full-stack Event Ticket Booking System for the Incubyte TDD Kata assessment.

## 1. Technology stack

| Layer | Technology |
|---|---|
| Backend | Node.js 22 LTS, TypeScript, Express |
| Persistence | Prisma ORM + SQLite locally |
| Authentication | bcryptjs password hashing + JWT |
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS |
| Client state / API cache | TanStack React Query |
| HTTP client | Axios |
| Backend tests | Jest + ts-jest |
| API testing dependency | Supertest |
| CI | GitHub Actions |

Express and SQLite are both choices explicitly permitted by the assessment. SQLite stores data in a persistent local database file; it is not an in-memory database. A PostgreSQL production environment sample is provided in `backend/.env.production.example`, but the Prisma schema currently targets SQLite.

## 2. Architecture

```text
React SPA (Vite)
   |
   | REST / JSON + JWT
   v
Express API
   |-- Auth routes / Auth service
   |-- Event routes / Event service
   |-- Booking routes / Booking service
   |-- JWT authentication middleware
   |-- Admin authorization middleware
   |
   v
Prisma ORM
   |
   v
Persistent SQLite database
```

See `docs/architecture.md` for booking, cancellation, and TDD sequence diagrams.

## 3. Prerequisites

- Node.js 22 LTS (Node.js 20+ is suitable)
- npm
- VS Code (recommended)

Check:
```bash
node -v
npm -v
```

No Docker installation is required for the default SQLite setup.

## 4. Run locally on Windows

### Backend

Open PowerShell in the project root:

```powershell
cd backend
Copy-Item .env.example .env
npm ci
npx prisma generate
npx prisma db push
npm run dev
```

The API runs at `http://localhost:8000`.

Health endpoint:
`http://localhost:8000/health`

The SQLite file is created at `backend/prisma/dev.db` because the datasource URL is relative to `backend/prisma/schema.prisma`.

### Frontend

Open a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`.

Vite proxies `/api` requests to `http://localhost:8000`, and the Axios client also uses the local API URL by default.

### Bootstrap administrator

On first backend startup, the application creates the administrator if the configured email does not already exist.

Local defaults in `.env.example`:
- Email: `admin@example.com`
- Password: `Admin@12345`

Change these credentials in `.env` before using the application beyond local development. If the account already exists, changing the environment password does not reset the existing account password.

### Useful commands

Backend:
```bash
npm run dev
npm test
npm run test:coverage
npm run build
npx prisma studio
```

Frontend:
```bash
npm run dev
npm run build
```

## 5. REST API

All event and booking routes require a valid bearer token. Event mutations and seat additions require an administrator.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register customer |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET | `/api/events` | Authenticated | List upcoming events |
| GET | `/api/events/search` | Authenticated | Filter by name, venue, category, date and price |
| GET | `/api/events/:id` | Authenticated | Get event details |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/:id` | Admin | Update event |
| DELETE | `/api/events/:id` | Admin | Delete event if no booking history exists |
| POST | `/api/events/:id/add-seats` | Admin | Add event capacity |
| POST | `/api/events/:id/book` | Authenticated | Reserve tickets |
| GET | `/api/bookings/me` | Authenticated | List current user's bookings |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel before event start |

Example booking request:
```http
POST /api/events/1/book
Authorization: Bearer <JWT>
Content-Type: application/json
```
```json
{ "tickets": 2 }
```

## 6. Business rules and integrity

- Event codes are normalized to uppercase and protected by a database unique constraint.
- Ticket quantity must be a positive whole number.
- Ticket quantity cannot exceed available seats.
- Booking is rejected if the event has started.
- The seat decrement is a conditional atomic database update inside a transaction; simultaneous requests cannot reserve more seats than remain.
- The booking stores the ticket price total at booking time. A later event price change does not alter historical booking totals.
- Only the booking owner can cancel.
- Cancellation is allowed only before the event starts and only while the booking is confirmed.
- Cancellation uses a conditional state transition and restores seats inside the same transaction.
- Events with booking history cannot be deleted, preserving the booking audit trail.
- Event capacity changes cannot reduce capacity below already-booked seats.

## 7. Tests and TDD

The backend test suites cover authentication validation, duplicate registration, event validation/search, duplicate event codes, booking quantity, past events, seat reservation, ownership, cancellation, and seat restoration.

Run:
```bash
cd backend
npx prisma generate
npx prisma db push
npm test
npm run test:coverage
npm run build
```

Follow Red → Green → Refactor for each new change:
1. Write a focused failing test (RED).
2. Implement the smallest correct behavior (GREEN).
3. Refactor while keeping tests green (REFACTOR).
4. Run the full suite before committing.

The test files in this repository provide regression coverage. They do not, by themselves, prove that earlier development commits followed TDD. The assessment expects a visible Red-Green-Refactor pattern in the commit history; maintain that history honestly for remaining work and do not fabricate past commits.

## 8. Git workflow and AI co-authorship

Start a fresh repository for this kata. The assessment says its first commit must be dated after receipt of the assessment and that repositories reused from other katas will be rejected.

Example:
```bash
git init
git add .
git commit -m "chore: initialize event ticket booking assessment"
```

For every commit where AI assistance was used, add the required co-author trailer at the end of the commit message. Use the actual AI tool identity required by your submission process. Example format from the assessment:
```text
feat: implement atomic ticket reservation

Implemented and reviewed ticket reservation behavior.

Co-authored-by: ChatGPT <AI@users.noreply.github.com>
```

Do not claim a commit was AI-assisted or human-only inaccurately.

## 9. My AI Usage

### Tools used

- **Grok (xAI):** The original project README records its use for initial architecture planning, boilerplate, business-rule design, and the first TDD structure.
- **ChatGPT (OpenAI):** Used in this development session to re-read the assessment, audit the uploaded source project, debug dependency/configuration issues, strengthen event/booking business rules, add regression tests, and improve the React UI.

### Reflection

AI accelerated requirement analysis, scaffolding, code review, and test-case discovery. It also helped identify gaps that were not obvious from the UI alone, including unsafe concurrent seat updates and inconsistent user-property naming between the API and frontend. AI output still required review and execution: the backend tests and TypeScript checks were run, while the frontend bundle and Prisma engine validation remain to be verified on the target machine.

Before submission, update this section if any additional AI tools were used, include your own reflection in your own words, and put complete unedited exports of every assessment-related AI session in `prompts/`. Do not list a tool you did not use.

## 10. Required assessment deliverables still to complete

- Add complete, unedited AI conversation exports for every session to `prompts/`. The folder contains instructions only; it does not contain fabricated chat exports.
- Capture genuine screenshots from the running application in `screenshots/`.
- Run the tests and save the actual test report. `docs/test-report-template.md` is a template, not a passing report.
- Verify the project on your machine and update documentation with any environment-specific changes.
- Push the fresh repository publicly or create and verify a Git bundle after all commits are complete.
- Optional: deploy the application and add the live URL.

See `docs/assessment-audit.md` for the requirement-by-requirement compliance review.
