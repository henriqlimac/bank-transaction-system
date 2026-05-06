# Bank Transaction System

A RESTful banking API built with **NestJS + Fastify**, featuring JWT authentication, atomic account-to-account transfers, transaction history, and a savings **Pockets** system.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup](#setup)
- [Environment Variables](#environment-variables)
- [Running the App](#running-the-app)
- [Running Tests](#running-tests)
- [API Reference](#api-reference)
  - [Auth](#auth)
  - [Users](#users)
  - [Accounts](#accounts)
  - [Transactions](#transactions)
  - [Pockets](#pockets)
- [Error Format](#error-format)

---

## Tech Stack

| Layer          | Technology                           |
|----------------|--------------------------------------|
| Language       | TypeScript (strict mode)             |
| Framework      | NestJS                               |
| HTTP Adapter   | Fastify (`@nestjs/platform-fastify`) |
| ORM            | Prisma 7                             |
| DB Driver      | `pg` via `@prisma/adapter-pg`        |
| Database       | PostgreSQL                           |
| Authentication | JWT + bcrypt                         |
| Validation     | Zod                                  |
| Events         | `@nestjs/event-emitter`              |
| Testing        | Jest + Supertest                     |

---

## Project Structure

```
bank-transaction-system/
├── prisma/
│   └── schema.prisma           # Data models (User, Account, Transaction, Pocket)
├── prisma.config.ts            # Prisma 7 config — datasource URL & schema path
├── src/
│   ├── main.ts                 # App bootstrap (Fastify + global filter)
│   ├── app.module.ts           # Root module
│   ├── config/
│   │   └── env.config.ts       # Typed env vars (port, jwt)
│   ├── prisma/
│   │   ├── prisma.module.ts    # Global Prisma module
│   │   └── prisma.service.ts   # PrismaClient with pg adapter
│   ├── common/
│   │   ├── errors/             # Custom AppError subclasses (one file each)
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts   # Global error handler
│   │   ├── pipes/
│   │   │   └── zod-validation.pipe.ts     # Per-route Zod validation
│   │   ├── guards/
│   │   │   └── jwt-auth.guard.ts          # Passport JWT guard
│   │   └── decorators/
│   │       └── current-user.decorator.ts  # @CurrentUser() param decorator
│   └── modules/
│       ├── auth/               # Register + Login (public routes)
│       ├── users/              # Profile read + update
│       ├── accounts/           # Account balance view
│       ├── transactions/       # Atomic transfers + history + events
│       └── pockets/            # Savings sub-accounts
└── test/
    └── app.e2e-spec.ts         # Full E2E test suite
```

### Key Architectural Patterns

- **Controllers** handle HTTP and input validation only; all business logic lives in **Services**.
- **Repositories** encapsulate every Prisma call; services never import `PrismaClient` directly except when running `$transaction`.
- Every balance mutation (transfers, pocket deposit/withdraw/delete) runs inside `prisma.$transaction` for atomicity.
- After a successful transfer, a `TransferCompletedEvent` is emitted via `EventEmitter2` for side-effects (logging, future webhooks).

---

## Setup

```bash
# 1. Clone and install dependencies
git clone <repo-url>
cd bank-transaction-system
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — set DATABASE_URL and JWT_SECRET

# 3. Run database migrations
npx prisma migrate dev --name init

# 4. Start development server
npm run start:dev
```

---

## Environment Variables

| Variable        | Description                         | Example                                    |
|-----------------|-------------------------------------|--------------------------------------------|
| `DATABASE_URL`  | PostgreSQL connection string        | `postgresql://user:pass@localhost:5432/bank` |
| `JWT_SECRET`    | Secret used to sign JWT tokens      | `my-secret-key`                            |
| `JWT_EXPIRES_IN`| Token expiration duration           | `1d`                                       |
| `PORT`          | HTTP server port                    | `3000`                                     |
| `NODE_ENV`      | Runtime environment                 | `development`                              |

---

## Running the App

```bash
npm run start:dev     # Development with hot reload
npm run start:prod    # Production (requires npm run build first)
npm run build         # Compile TypeScript
npm run lint          # ESLint
```

---

## Running Tests

```bash
npm run test          # Unit tests (no DB required)
npm run test:cov      # Unit tests with coverage report
npm run test:e2e      # E2E tests (requires a running PostgreSQL)
```

---

## API Reference

All routes except `POST /auth/register` and `POST /auth/login` require:

```
Authorization: Bearer <access_token>
```

All timestamps are ISO 8601. All monetary amounts are numbers (decimals allowed).

---

### Auth

#### `POST /auth/register`

Creates a new user and account. Returns a JWT.

**Request body:**

```json
{
  "fullName": "Alice Smith",
  "email": "alice@example.com",
  "number": "11999999999",
  "password": "secret123"
}
```

| Field      | Type   | Rules            |
|------------|--------|------------------|
| `fullName` | string | 2–100 chars      |
| `email`    | string | valid email      |
| `number`   | string | 10–20 chars      |
| `password` | string | min 6 chars      |

**Response `201`:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

**Errors:** `400` validation, `409` email already registered.

---

#### `POST /auth/login`

Authenticates an existing user. Returns a JWT.

**Request body:**

```json
{
  "email": "alice@example.com",
  "password": "secret123"
}
```

**Response `201`:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

**Errors:** `400` validation, `401` wrong credentials.

---

### Users

#### `GET /users/me`

Returns the authenticated user's profile (password excluded).

**Response `200`:**

```json
{
  "id": "uuid",
  "fullName": "Alice Smith",
  "email": "alice@example.com",
  "number": "11999999999",
  "createdAt": "2026-05-06T10:00:00.000Z",
  "updatedAt": "2026-05-06T10:00:00.000Z"
}
```

---

#### `PATCH /users/me`

Updates `fullName` and/or `number`. At least one field is required.

**Request body:**

```json
{
  "fullName": "Alice Johnson",
  "number": "11988888888"
}
```

**Response `200`:** Updated user object (same shape as `GET /users/me`).

**Errors:** `400` validation.

---

### Accounts

#### `GET /accounts/me`

Returns the authenticated user's account with current balance.

**Response `200`:**

```json
{
  "id": "uuid",
  "userId": "uuid",
  "accountNumber": "12345678",
  "balance": "1000.00",
  "createdAt": "2026-05-06T10:00:00.000Z",
  "updatedAt": "2026-05-06T10:00:00.000Z"
}
```

---

### Transactions

#### `POST /transactions`

Executes an atomic transfer from the authenticated user's account to another.

**Request body:**

```json
{
  "receiverAccountNumber": "87654321",
  "amount": 150.50,
  "description": "Rent payment"
}
```

| Field                   | Type   | Rules                    |
|-------------------------|--------|--------------------------|
| `receiverAccountNumber` | string | required, non-empty      |
| `amount`                | number | must be > 0              |
| `description`           | string | optional                 |

**Response `201`:**

```json
{
  "id": "uuid",
  "senderAccountId": "uuid",
  "receiverAccountId": "uuid",
  "amount": "150.50",
  "description": "Rent payment",
  "status": "COMPLETED",
  "createdAt": "2026-05-06T10:00:00.000Z",
  "updatedAt": "2026-05-06T10:00:00.000Z"
}
```

**Transfer flow:** The operation runs in a single `prisma.$transaction` — creates a `PENDING` record, debits sender, credits receiver, marks `COMPLETED`. Any failure rolls back atomically. On success, a `transaction.completed` event is emitted.

**Errors:** `400` invalid amount / insufficient funds / same account, `404` receiver not found.

---

#### `GET /transactions`

Lists all sent and received transactions for the authenticated account, newest first. Supports pagination.

**Query parameters:**

| Param   | Type   | Default | Description         |
|---------|--------|---------|---------------------|
| `page`  | number | `1`     | Page number         |
| `limit` | number | `20`    | Results per page (max 100) |

**Response `200`:** Array of transaction objects (same shape as `POST /transactions` response, with nested sender/receiver account info).

---

#### `GET /transactions/:id`

Returns a single transaction. Only accessible if the authenticated user is the sender or receiver.

**Response `200`:** Transaction object with nested account and user details.

**Errors:** `401` not a participant, `404` not found.

---

### Pockets

Pockets are savings sub-accounts. Money moves between the main `Account` balance and the `Pocket` balance atomically.

#### `POST /pockets`

Creates a new pocket.

**Request body:**

```json
{
  "name": "Vacation Fund",
  "goal": 2000
}
```

| Field  | Type   | Rules                  |
|--------|--------|------------------------|
| `name` | string | required, 1–100 chars  |
| `goal` | number | optional, must be > 0  |

**Response `201`:**

```json
{
  "id": "uuid",
  "accountId": "uuid",
  "name": "Vacation Fund",
  "balance": "0.00",
  "goal": "2000.00",
  "createdAt": "2026-05-06T10:00:00.000Z",
  "updatedAt": "2026-05-06T10:00:00.000Z"
}
```

---

#### `GET /pockets`

Lists all pockets for the authenticated account, newest first.

**Response `200`:** Array of pocket objects.

---

#### `POST /pockets/:id/deposit`

Moves money from the main account balance into the pocket.

**Request body:**

```json
{ "amount": 500 }
```

**Response `201`:** Array with updated `[account, pocket]` objects.

**Errors:** `400` insufficient account balance / invalid amount, `404` pocket not found.

---

#### `POST /pockets/:id/withdraw`

Moves money from the pocket back into the main account balance.

**Request body:**

```json
{ "amount": 200 }
```

**Response `201`:** Array with updated `[pocket, account]` objects.

**Errors:** `400` insufficient pocket balance / invalid amount, `404` pocket not found.

---

#### `DELETE /pockets/:id`

Deletes a pocket. If the pocket has a remaining balance, it is automatically withdrawn back to the main account inside the same transaction before deletion.

**Response `200`:** `null`

**Errors:** `404` pocket not found.

---

## Error Format

Every error response follows this shape:

```json
{
  "statusCode": 400,
  "error": "InsufficientFundsError",
  "message": "Insufficient balance to complete the transfer",
  "timestamp": "2026-05-06T12:34:56.000Z",
  "path": "/transactions"
}
```

| Error Class               | Status | Trigger                                        |
|---------------------------|--------|------------------------------------------------|
| `ValidationError`         | 400    | Zod schema validation failure (field details in message) |
| `InvalidAmountError`      | 400    | Transfer or pocket amount ≤ 0                  |
| `InsufficientFundsError`  | 400    | Not enough balance                             |
| `SameAccountTransferError`| 400    | Sender and receiver are the same account       |
| `PocketNotEmptyError`     | 400    | (reserved — delete currently auto-withdraws)   |
| `InvalidCredentialsError` | 401    | Wrong email or password                        |
| `UnauthorizedError`       | 401    | Missing / expired / invalid JWT                |
| `AccountNotFoundError`    | 404    | Account or transaction not found               |
| `PocketNotFoundError`     | 404    | Pocket not found or belongs to another account |
| `UserAlreadyExistsError`  | 409    | Email is already registered                    |
