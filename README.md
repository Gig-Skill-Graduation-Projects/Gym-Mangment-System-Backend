# Forma — Gym Management System (Backend)

REST API for a single-branch gym management system.

**Stack:** Node.js 20+, Express, TypeScript, PostgreSQL 15+, Prisma 6, Zod, JWT, bcrypt, Vitest + Supertest.

## Current status

| Module                                                    | Status      |
| --------------------------------------------------------- | ----------- |
| Middlewares (auth, roles, validation, errors, rate limit) | Implemented |
| `auth`                                                    | Implemented |
| `users`, `members`                                        | Planned     |
| `plans`, `subscriptions`, `payments`                      | Planned     |
| `attendance`, `classes`, `bookings`, `me`                 | Planned     |
| `dashboard`                                               | Planned     |

The database schema for all modules is already in `server/prisma/schema.prisma`.

## Getting started

You need Node.js 20 or newer and a running PostgreSQL 15+ server.

### 1. Install

```bash
git clone <repository-url>
cd <repository-folder>
npm install
```

### 2. Configure the environment

Copy `server/.env.example` to `server/.env` and fill in the values. Never commit `.env`.

```bash
cp server/.env.example server/.env
```

| Variable                 | What to put                                                               |
| ------------------------ | ------------------------------------------------------------------------- |
| `NODE_ENV`               | `development`                                                             |
| `PORT`                   | `4000`                                                                    |
| `CLIENT_ORIGIN`          | Frontend URL, `http://localhost:5173` (comma-separated for more than one) |
| `DATABASE_URL`           | `postgresql://USER:PASSWORD@localhost:5432/forma_dev?schema=public`       |
| `JWT_ACCESS_SECRET`      | Random string, 32 characters or more                                      |
| `JWT_REFRESH_SECRET`     | A different random string, 32 characters or more                          |
| `JWT_ACCESS_EXPIRES_IN`  | `15m`                                                                     |
| `JWT_REFRESH_EXPIRES_IN` | `7d` (the refresh cookie itself is fixed at 7 days)                       |
| `BCRYPT_ROUNDS`          | `10` (minimum)                                                            |

Fill in every variable: an empty value does not fall back to the default.

To generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Special characters in the database password must be URL-encoded (`@` becomes `%40`, `#` becomes `%23`).

### 3. Set up the database

```bash
cd server
npx prisma migrate dev
npm run db:seed
```

`npm run db:seed` (also available via `npx prisma db seed` or from the repo root) is **idempotent** and safe to re-run without creating duplicates.

#### Demo Credentials

| Role           | Email                        | Password        | Notes / Scenario                                  |
| -------------- | ---------------------------- | --------------- | ------------------------------------------------- |
| `ADMIN`        | `admin@forma.local`          | `Admin@123`     | Full system access                                |
| `RECEPTIONIST` | `reception@forma.local`      | `Reception@123` | Front-desk operations (revenue masked)            |
| `TRAINER`      | `trainer.sara@forma.local`   | `Trainer@123`   | HIIT & Cardio                                     |
| `TRAINER`      | `trainer.karim@forma.local`  | `Trainer@123`   | Strength & Conditioning                           |
| `MEMBER`       | `member.active@forma.local`  | `Member@123`    | Active `Quarterly Pro` + check-ins                |
| `MEMBER`       | `member.expiring@forma.local`| `Member@123`    | Active `Monthly Plus` expiring in 4 days          |
| `MEMBER`       | `member.basic@forma.local`   | `Member@123`    | Active `Monthly Basic` (no classes)               |
| `MEMBER`       | `member.frozen@forma.local`  | `Member@123`    | Currently `FROZEN` `Quarterly Pro`                |
| `MEMBER`       | `member.expired@forma.local` | `Member@123`    | `EXPIRED` 5 days ago                              |
| `MEMBER`       | `member.new@forma.local`     | `Temp@1234`     | New member (`mustChangePassword: true`)           |

### 4. Run

```bash
npm run dev
```

Health check: <http://localhost:4000/api/v1/health>

## Scripts (run inside `server/`)

| Command              | Purpose                           |
| -------------------- | --------------------------------- |
| `npm run dev`        | Start the API in watch mode       |
| `npm run build`      | Type-check and compile to `dist/` |
| `npm test`           | Run tests                         |
| `npm run db:migrate` | Create and apply migrations       |
| `npm run db:seed`    | Run idempotent database seed      |
| `npm run db:studio`  | Browse the database               |

## Project structure

```text
server/
├── prisma/          # schema, migrations, idempotent seed script
├── src/
│   ├── config/      # environment and Prisma client
│   ├── middlewares/
│   ├── modules/     # one folder per feature
│   ├── types/
│   ├── utils/
│   ├── app.ts       # Express app
│   └── server.ts    # entry point
└── tests/
```

Each module follows `routes → controller → service → Prisma`, with Zod schemas for input.

## API

Base URL: `http://localhost:4000/api/v1`

| Method | Path                    | Auth           | Description                                         |
| ------ | ----------------------- | -------------- | --------------------------------------------------- |
| GET    | `/health`               | Public         | Health check                                        |
| POST   | `/auth/login`           | Public         | Returns an access token and sets the refresh cookie |
| POST   | `/auth/refresh`         | Refresh cookie | Issues a new session                                |
| POST   | `/auth/logout`          | Bearer token   | Revokes refresh tokens                              |
| POST   | `/auth/change-password` | Bearer token   | Changes the password                                |
| GET    | `/auth/me`              | Bearer token   | Current user                                        |

Send the access token as `Authorization: Bearer <token>`. Browser clients must send requests with credentials so the refresh cookie is included.

Responses use one format:

```json
{ "success": true, "data": {} }
{ "success": false, "error": { "code": "INVALID_CREDENTIALS", "message": "..." } }
```

New passwords need at least 8 characters with an uppercase letter, a lowercase letter and a number, and must differ from the current one. A user with a temporary password can only call `change-password`, `me` and `logout` until it is changed.

## Contributing

- Branch from `develop`: `feature/<scope>-<desc>` or `fix/<scope>-<desc>`.
- Open a pull request into `develop`; at least one approval is required.
- Use Conventional Commits, for example `feat(auth): add login endpoint`.
- Run `npm run build` and `npm test` before opening a pull request.
- Commit `prisma/migrations/`. Schema changes need the team lead's approval.
