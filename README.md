# Meal Management System
Next.js + PostgreSQL (Prisma). Host: Vercel + Neon (both have free tiers).

## Run locally

### Windows (PowerShell)
1. `Copy-Item .env.example .env` and fill in `DATABASE_URL` (a Neon/local Postgres), `AUTH_SECRET`, `MANAGER_EMAIL`, `MANAGER_PASSWORD`
2. Run:
   ```powershell
   npm install
   npm run db:push
   npm run seed
   npm run dev
   ```
3. Log in as the manager, create a session, open enrollment, register an eater in another browser, join, then paste a token at `/verify`.

### macOS / Linux (Bash)
1. `cp .env.example .env` and fill in `DATABASE_URL` (a Neon/local Postgres), `AUTH_SECRET`, `MANAGER_EMAIL`, `MANAGER_PASSWORD`
2. `npm install && npm run db:push && npm run seed && npm run dev`

## Deploy
Push to GitHub, import into Vercel, set the same env vars, then run `npm run db:push` and `npm run seed` once locally against the Neon URL.

## Notes
- Roles are re-checked from the database in every server action. Registration always creates an EATER.
- Dates are Asia/Dhaka. Cancellation closes at 10 PM the day before; same-day cancellation is blocked.
- QR tokens are one per meal. Camera scanning can later feed the same `verifyToken` action.
