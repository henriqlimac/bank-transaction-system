# Bank Transaction System

A banking REST API built with NestJS and Fastify, featuring account-to-account transfers, transaction history, and a savings Pockets system.

## Tech Stack

- **NestJS** + **Fastify** — HTTP framework
- **Prisma** + **PostgreSQL** — ORM and database
- **JWT** + **bcrypt** — Authentication
- **Zod** — Input validation
- **EventEmitter2** — Event-driven transfer side-effects
- **Jest** + **Supertest** — Unit and E2E testing

## Setup

```bash
# 1. Clone and install
git clone <repo>
cd bank-transaction-system
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET

# 3. Run database migrations
npx prisma migrate dev --name init
npx prisma generate

# 4. Start the server
npm run start:dev
```

## Environment Variables

| Variable       | Description                    | Default                 |
| -------------- | ------------------------------ | ----------------------- |
| `DATABASE_URL` | PostgreSQL connection string   | —                       |
| `JWT_SECRET`   | Secret for signing JWT tokens  | `change-this-secret`    |
| `JWT_EXPIRES_IN` | Token expiration             | `1d`                    |
| `PORT`         | HTTP server port               | `3000`                  |
| `NODE_ENV`     | Environment                    | `development`           |

## Running Tests

```bash
# Unit tests
npm run test

# Unit tests with coverage
npm run test:cov

# E2E tests (requires a running database)
npm run test:e2e
```

## API Examples

### Register

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Alice","email":"alice@example.com","number":"11999999999","password":"secret123"}'
```

### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"secret123"}'
```

### Get Account Balance

```bash
curl http://localhost:3000/accounts/me \
  -H "Authorization: Bearer <token>"
```

### Transfer Funds

```bash
curl -X POST http://localhost:3000/transactions \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"receiverAccountNumber":"87654321","amount":100,"description":"Rent"}'
```

### List Transactions

```bash
curl "http://localhost:3000/transactions?page=1&limit=20" \
  -H "Authorization: Bearer <token>"
```

### Create Pocket

```bash
curl -X POST http://localhost:3000/pockets \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Vacation","goal":2000}'
```

### Deposit into Pocket

```bash
curl -X POST http://localhost:3000/pockets/<pocket-id>/deposit \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"amount":500}'
```

### Withdraw from Pocket

```bash
curl -X POST http://localhost:3000/pockets/<pocket-id>/withdraw \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"amount":200}'
```

## Error Response Format

All errors follow a consistent format:

```json
{
  "statusCode": 400,
  "error": "InsufficientFundsError",
  "message": "Insufficient balance to complete the transfer",
  "timestamp": "2026-05-06T12:34:56.000Z",
  "path": "/transactions"
}
```
