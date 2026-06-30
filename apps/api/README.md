# ISFMPh Backend API

NestJS backend API for the International Society of Freediving Medicine & Physiology website.

**Stack:** NestJS · PostgreSQL · Prisma ORM · JWT · RBAC

## Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose

### 1. Start PostgreSQL

```bash
cd apps/api
docker-compose up -d
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your values. See [`.env.example`](.env.example) for all available variables:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret key for signing JWTs |
| `JWT_EXPIRES_IN` | Access token TTL (default: `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL (default: `7d`) |
| `SUPER_ADMIN_EMAIL` | Email for the seeded super admin |
| `SUPER_ADMIN_PASSWORD` | Password for the seeded super admin |
| `PORT` | Server port (default: `3000`) |
| `NODE_ENV` | Environment (`development` / `production`) |
| `CORS_ORIGINS` | Allowed CORS origins (default: `http://localhost:5173`) |
| `THROTTLE_TTL` | Rate limit window in ms (default: `60000`) |
| `THROTTLE_LIMIT` | Max requests per window (default: `60`) |
| `THROTTLE_LOGIN_LIMIT` | Max login attempts per window (default: `5`) |
| `LOG_LEVEL` | Log level: `debug`, `log`, `warn`, `error` |

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Migrations

```bash
npm run prisma:migrate
```

### 5. Seed Database

Creates default roles (SUPER_ADMIN, ADMIN, STAFF, USER) and the super admin user from env vars.

```bash
npm run prisma:seed
```

### 6. Start Dev Server

```bash
npm run dev
```

The API runs at `http://localhost:3000` by default. Swagger UI is available at `http://localhost:3000/api/docs`.

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start with hot-reload |
| `npm run build` | Build for production |
| `npm run start:prod` | Run production build |
| `npm run prisma:migrate` | Run Prisma migrations |
| `npm run prisma:seed` | Seed database |
| `npm test` | Run unit tests |
| `npm run test:e2e` | Run E2E tests |

## API Endpoints

### Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | Health check (API + DB status) |

### Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Register a new user |
| POST | `/auth/login` | — | Login, returns token pair |
| POST | `/auth/refresh` | — | Refresh tokens |
| POST | `/auth/logout` | JWT | Logout, revokes refresh token |
| GET | `/auth/me` | JWT | Current user profile + roles |

### Admin — Users

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/admin/users` | ADMIN | List users (paginated, searchable) |
| POST | `/admin/users` | ADMIN | Create a user |
| PATCH | `/admin/users/:id` | ADMIN | Update user info |
| PATCH | `/admin/users/:id/roles` | ADMIN | Update user roles |
| PATCH | `/admin/users/:id/disable` | ADMIN | Toggle user active status |

### Admin — Roles

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/admin/roles` | SUPER_ADMIN | List all roles |
| POST | `/admin/roles` | SUPER_ADMIN | Create a role |

### Admin — Audit Logs

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/admin/audit-logs` | ADMIN | List audit logs (paginated, filterable) |

### Swagger

Interactive API documentation is available at `/api/docs` when the server is running.
