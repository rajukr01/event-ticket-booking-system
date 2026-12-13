# Architecture and workflows

## Runtime architecture

```mermaid
flowchart LR
  Browser[React SPA] -->|HTTPS / JSON + JWT| API[Express REST API]
  API --> Auth[Authentication and authorization]
  API --> EventSvc[Event service]
  API --> BookingSvc[Booking service]
  Auth --> DB[(Prisma database)]
  EventSvc --> DB
  BookingSvc --> DB
```

## Booking workflow

```mermaid
sequenceDiagram
  actor Customer
  participant UI as React SPA
  participant API as Express API
  participant DB as Prisma / Database

  Customer->>UI: Select event and ticket quantity
  UI->>API: POST /api/events/:id/book + JWT
  API->>API: Authenticate user and validate whole-number quantity
  API->>DB: Begin transaction
  API->>DB: Read event and verify event date
  API->>DB: Conditional atomic decrement (available seats >= requested)
  alt Seat reservation succeeds
    API->>DB: Create confirmed booking with price snapshot
    API->>DB: Commit transaction
    API-->>UI: 201 booking response
  else Event missing, past, or sold out
    API->>DB: Roll back transaction
    API-->>UI: Clear error; inventory unchanged
  end
```

## Cancellation workflow

```mermaid
sequenceDiagram
  actor Customer
  participant API as Express API
  participant DB as Prisma / Database

  Customer->>API: POST /api/bookings/:id/cancel + JWT
  API->>DB: Begin transaction and load booking/event
  API->>API: Verify owner, confirmed status, and event not started
  API->>DB: Conditional status transition confirmed -> cancelled
  API->>DB: Increment event available seats
  API->>DB: Commit transaction
  API-->>Customer: Cancelled booking
```

## TDD cycle

```mermaid
flowchart TD
  Red[RED: Write a failing test] --> Green[GREEN: Implement minimum behavior]
  Green --> Refactor[REFACTOR: Improve design safely]
  Refactor --> Tests[Run full regression suite]
  Tests -->|Pass| Commit[Commit with descriptive message]
  Tests -->|Fail| Green
```

## Design notes

- Routes handle HTTP concerns; services contain business rules.
- Prisma is the persistence boundary.
- JWT authentication resolves the current user from the database; admin authorization is checked server-side.
- Booking reserves inventory with a conditional database update inside a transaction.
- Cancellation uses a conditional status transition and restores inventory in the same transaction.
- Events with booking history cannot be deleted, preserving the booking audit trail.
- Ticket price is copied into `Booking.totalPrice` at booking time; later event price changes do not rewrite past booking totals.
