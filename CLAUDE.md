# Fisio Booking Engine

## Stack
- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4
- Supabase (Postgres + anon key for DB queries)
- JWT sessions via `jose` (cookie: `session`, 7-day expiry)
- Resend for transactional email
- Deployed on Vercel

## Project structure
src/app/
  page.tsx                  → renders LandingPage.tsx
  [handle]/page.tsx         → public booking page for a therapist
  dashboard/                → therapist dashboard (protected)
  api/register/             → POST: create therapist, status=pending
  api/login/                → POST: bcrypt check + set session cookie
  api/logout/               → POST: clear session cookie
  api/admin/approve/        → POST: set status=approved, active=true
src/lib/session.ts          → createSessionToken / verifySessionToken / getSession
src/lib/supabase/client.ts  → browser Supabase client
src/locales/en.json|es.json → i18n strings (landing page only)

## Brand tokens (globals.css)
--brand:       #185FA5
--brand-light: #B5D4F4
--brand-dark:  #0C447C
Always use var(--brand) etc. — never hardcode blue hex values.

## Auth flow
- Registration: hashes password with bcryptjs, inserts therapist with status="pending"
- Login: blocked unless status="approved" AND active=true
- Session: httpOnly cookie "session" containing { therapistId, email, fullName }
- getSession() reads and verifies the cookie server-side

## Key DB tables (Supabase)
- therapists: id, full_name, email, password_hash, status, active, handle, therapist_code
- therapist_appointments: id, therapist_id, appointment_date, start_time, end_time, status, customer_id
- therapist_customers: id, therapist_id, full_name, email, phone

## Dev commands
- npm run dev    → start local dev server (localhost:3000)
- npm run build  → production build
- npm run lint   → ESLint

## Conventions
- Server components by default; use "use client" only when needed
- Client components are named *Client.tsx
- API routes use the anon Supabase key (no service role key in use)
- No ORMs — raw Supabase client queries only