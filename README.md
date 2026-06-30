# ISFMPh Website

Website and admin panel for the **International Society of Freediving Medicine & Physiology (ISFMPh)**.

**Stack:** React 19 · Vite · TypeScript · Tailwind CSS · React Router — Frontend
· NestJS · PostgreSQL · Prisma ORM · JWT · RBAC — Backend ([`apps/api`](apps/api))

## Project layout

```
.
├── src/                 # React frontend (public site + /admin panel)
├── apps/api/            # NestJS backend API (REST, Prisma, PostgreSQL)
├── public/              # Static assets (images, robots.txt, sitemap.xml)
├── Dockerfile           # Frontend image (Vite build → nginx)
├── nginx.conf           # SPA serving + API/auth reverse proxy
└── docker-compose.yml   # postgres + api + migrate + frontend
```

## Getting started (local development)

```bash
# 1. Install dependencies (frontend + backend)
npm install
npm install --prefix apps/api

# 2. Start PostgreSQL
docker-compose up -d postgres

# 3. Configure the backend
cp apps/api/.env.example apps/api/.env   # then edit values

# 4. Run database migrations + seed
npm run prisma:migrate --prefix apps/api
npm run prisma:seed --prefix apps/api

# 5. Start frontend + backend together
npm run dev
```

- Frontend: http://localhost:5173
- Backend health: http://localhost:3000/health
- API docs (non-production only): http://localhost:3000/api/docs
- Admin panel: http://localhost:5173/admin/login

## Environment variables

Frontend reads `VITE_API_URL` at build time. Leave it empty in the Docker build so
requests go through the nginx reverse proxy; set it to the API origin for standalone builds.

Backend variables are documented in [`apps/api/.env.example`](apps/api/.env.example).

## Production build

```bash
npm run build                     # frontend → dist/
npm run build --prefix apps/api   # backend → apps/api/dist/
```

Or build and run the whole stack with Docker:

```bash
docker-compose --profile app up --build
```

## Before deploying to production

- Set strong, unique `JWT_SECRET` (≥32 chars) and `SUPER_ADMIN_PASSWORD` (≥12 chars) —
  the API refuses to boot in production with default/weak values.
- Set `CORS_ORIGINS` to the real site origin(s) and `NODE_ENV=production`.
- Terminate TLS (HTTPS) in front of the frontend container.
- Integrate a real malware scanner for membership-application uploads
  (see `apps/api/src/common/services/file-validation.service.ts`).
