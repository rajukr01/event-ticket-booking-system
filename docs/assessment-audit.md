# Incubyte assessment compliance audit

This audit is based on the four-page `TDD Kata: Event Ticket Booking System` assessment.

## Application requirements implemented in this codebase

- REST API using Node.js, TypeScript, and Express (an explicitly permitted backend choice).
- Persistent Prisma database configuration using SQLite for local development.
- User registration and login with password hashing and JWT.
- Authenticated event and booking endpoints; admin-only event mutations.
- Event creation, upcoming listing, search by name/venue/category/date/price, update, deletion, and seat additions.
- Booking creation with whole-number quantity validation, past-event rejection, atomic conditional seat reservation, and stored price snapshot.
- User booking history and owner-only cancellation before event start.
- React SPA with registration, login, event discovery, search/filter, ticket quantity selection, booking history, cancellation, and admin event create/update/delete/add-seats UI.
- Responsive Tailwind styling.
- Backend service unit tests for authentication, event rules, booking and cancellation rules.
- CI workflow for backend tests/build and frontend build.

## Assessment evidence still requires action from the developer

These cannot honestly be generated from source code alone:

1. **TDD commit history:** The assessment expects a visible Red-Green-Refactor pattern in Git history. Start a fresh repository and commit tests before each new implementation change. Do not fabricate historical commits.
2. **Complete AI chat history:** Export every assessment-related AI session exactly as the tool exports it and put it in `prompts/`. This ZIP includes instructions only, not fabricated transcripts.
3. **Real screenshots:** Run the completed app and capture genuine screenshots in `screenshots/`.
4. **Test report:** Run the test suite and save the actual output/coverage report. Do not submit a report claiming tests passed until they have run.
5. **README verification:** Update setup instructions for the exact environment and database configuration used in your submission.
6. **Fresh repository:** Create a new Git repository for this kata. Its first commit must be after you received the assessment.

## Security / deployment notes

- SQLite is persistent local storage and satisfies the assessment's requirement that an in-memory database is not sufficient.
- A PostgreSQL production example is provided separately, but the checked-in Prisma schema currently uses SQLite. Switching to PostgreSQL requires changing the Prisma datasource and regenerating/migrating the database.
- Replace all sample secrets and bootstrap admin credentials before deployment.
- Never commit `.env`, local database files, or credentials.
