# Kerala Internships

An internship discovery platform for Kerala. Students find internships at IT
companies; companies register and post them; one admin approves companies.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase
(Postgres, Auth, Storage) · Vercel (free tiers only).

> Built as a resume/interview project: every decision here is small, visible
> and explainable. See [Talking points](#talking-points) at the bottom.

---

## Features

| Role | Can do |
|---|---|
| **Student** | Sign up, edit profile, upload resume (PDF), search/filter internships, apply, track status (applied → shortlisted → rejected/selected) |
| **Company** | Register (goes to *pending*), create/edit/close posts, view applicants, download resumes (60-second signed URLs), move applicants through the pipeline |
| **Admin** | Approve/reject companies with a reason. Only approved companies have public posts |

**Password recovery:** "Forgot password?" on the login page → `/forgot-password`
emails a link → `/auth/callback` exchanges it for a session → `/reset-password`
sets the new one. The form always answers *"If that email is registered, we've
sent a link"* so it can't be used to probe which addresses have accounts, and an
expired/invalid link shows a "request a new one" page instead of a blank form.

**Google sign-in:** "Continue with Google" on login *and* signup → GoTrue's
`/authorize` → Google → `/auth/callback`. Google never sends a `role`, so the
first login lands on **`/choose-role`**, where the user picks Student or Company
once. The database enforces that this is a *single* claim: the row is born as
`student` with `role_confirmed = false`, claiming either `student` or `company`
consumes that one-time window (even when choosing `student` leaves the role
unchanged), then `protect_profile_role()` freezes the column again — `admin`
stays unreachable from the API, exactly as with email signup.

Search filters: keyword, skill, district (all 14), tech park (per district),
mode (on-site/remote/hybrid), duration, payment type, with 24 results per page
and pagination that preserves filters. Expired application deadlines are hidden
from public listings and blocked at the database layer. **Payment type and
amount appear on every card** (`₹8,000/month stipend` · `Free` ·
`₹2,500 fee — paid by student`).

---

## Setup

### 1. Create the Supabase project

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the migrations **in order**:
   ```
   supabase/migrations/00001_profiles.sql
   supabase/migrations/00002_companies.sql
   supabase/migrations/00003_students.sql
   supabase/migrations/00004_internships.sql
   supabase/migrations/00005_applications.sql
   supabase/migrations/00006_storage_resumes.sql
   supabase/migrations/00007_security_and_visibility_fixes.sql
   supabase/migrations/00008_role_confirmation.sql
   supabase/migrations/00009_deadline_and_search_index.sql
   ```
   (Or `supabase db push` if you use the CLI.)
3. **Authentication → Providers → Email**: for quick local demos you can turn
   off "Confirm email"; otherwise users confirm via a link.

### 2. Environment variables

Copy `.env.example` to `.env.local` and fill in the values from
**Project Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

Deploy on Vercel: add the same two variables in the project settings.

### 3. Seed data (optional)

1. Sign up through the app as a **Company** with email `demo@company.com`
   (any password ≥ 8 chars).
2. Run `scripts/seed-demo.sql` in the SQL Editor → the company is approved
   and gets 12 internship posts across Kerala.

### 4. Create the admin

1. Sign up through the app (as a Student) with your own email.
2. Run `scripts/seed-admin.sql` in the SQL Editor, changing the email to
   yours. Log in again → you'll see **Admin** in the header.

> There is deliberately no "make me admin" endpoint. Role is set by SQL only.

### 5. Google sign-in (optional)

The **Continue with Google** button needs an OAuth client from *your own* Google
account. It's free — no billing account, no credit card.

1. <https://console.cloud.google.com> → **New Project** → create.
2. **APIs & Services → OAuth consent screen** → *External* → create. Add scopes
   `openid`, `email`, `profile`, and add your own Gmail as a **test user**
   (in *Testing* mode only added users can sign in — that's fine, and you never
   have to publish it).
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID** →
   **Web application** → **Authorized redirect URI** → add exactly:

   ```
   http://127.0.0.1:54321/auth/v1/callback
   ```

   (This is the local Supabase callback — `npx supabase status` shows it as the
   API URL + `/auth/v1/callback`. It must match character for character.)

4. Copy the **Client ID** and **Client secret** into `supabase/.env`:

   ```bash
   cp supabase/.env.example supabase/.env   # then fill in both values
   ```

   `supabase/.env` is covered by `.gitignore` (`.env*`) — the CLI reads it for
   the `env(...)` references in `supabase/config.jsonc`, and **never** commit
   it. Restart the stack so the auth container picks it up:

   ```bash
   npx supabase stop && npx supabase start
   ```

5. Verify the wiring without signing in:

   ```bash
   curl -s -D - -o /dev/null \
     "http://127.0.0.1:54321/auth/v1/authorize?provider=google&redirect_to=http%3A%2F%2Flocalhost%3A3000%2Fauth%2Fcallback" \
     | grep -i location
   ```

   You should get a `302` to `accounts.google.com` whose `redirect_uri` is the
   URI from step 3.

**Without `supabase/.env`** the provider stays unconfigured: the button renders
but the redirect fails at Google. Delete `GoogleButton` from
`src/components/auth/SignupForm.tsx` if you don't want it.

**On the deployed app** the redirect URI changes to your real domain
(`https://<your-domain>/auth/v1/callback`), and `auth.site_url` /
`auth.additional_redirect_urls` in `supabase/config.jsonc` must list the
production origins too.

### Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

> **Local emails don't leave your machine.** The local stack captures every
> message (confirmations, password resets) in **Mailpit** — open
> <http://127.0.0.1:54324> to read them. Nothing is delivered to your real
> inbox, so a missing reset email there is expected, not a bug.

---

## Testing

```bash
npm test          # unit tests (vitest): utils, Zod schemas, constants
npm run test:rls  # integration: RLS + security against the LOCAL Supabase stack
npm run test:smoke # end-to-end: every route against `npm run dev` + local stack
```

`npm run test:rls` needs the local stack running once (`npx supabase start`,
Docker required — migrations are applied automatically on start). It creates
throwaway users and exercises the real API surface with actual JWTs:

- anon sees only open posts of approved companies (closed + pending hidden)
- students can't read each other's rows or self-promote to admin
- resumes: own-folder writes only, cross-user reads blocked, only the
  applied-to company can download one
- `resume_path` can't be spoofed: the column is CHECK-constrained to the
  owner's folder, `has_resume()` requires the file to actually exist, and
  storage updates stay PDF/≤5 MB
- companies can't self-verify; `free`/`stipend` payment CHECKs enforced
- applicants stay visible to their company (name embed), students keep
  reading posts they applied to after they close
- rejecting a company revokes its applicant rows, names and resume reads
- applications: UNIQUE double-apply guard, status changes locked to the company

`npm run test:smoke` expects `npx supabase start` **and** `npm run dev`
(port 3000), plus seeded accounts — fastest full setup:

```bash
npx supabase start
npm run seed:local     # demo@company.com, admin@kerala.test, student@kerala.test
# run seed-demo.sql + seed-admin.sql (email admin@kerala.test) via SQL Editor,
# or see "Seed data" above
npm run dev            # in another terminal
npm run test:smoke     # 36 checks: rendering, filters, 404s, role guards,
                       # applicant flows (name, closed posts, applied state)
```

---

## Architecture

```
src/
├── app/
│   ├── page.tsx                  # landing: sign-in wall (signed out) / latest posts (signed in)
│   ├── login/                    # sign-in wall (same as the landing when signed out)
│   ├── (public)/                 # internships/[id], companies/[id]
│   ├── (auth)/                   # signup, forgot-password, reset-password, choose-role
│   ├── (student)/                # profile, profile/edit, applications
│   ├── (company)/                # company dashboard, posts, applicants
│   ├── (admin)/                  # admin
│   └── auth/callback/route.ts    # session exchange
├── actions/                      # server actions (all mutations)
├── components/                   # ui, layout, internship, application, forms
├── lib/
│   ├── supabase/                 # server client + proxy session refresher
│   ├── auth.ts                   # requireProfile / requireRole guards
│   ├── validations/              # Zod schemas (server-side validation)
│   └── constants/                # Kerala districts/tech parks, enums
└── proxy.ts                      # Next 16's middleware: refreshes session
supabase/migrations/              # 9 SQL files, run in order
scripts/                          # seed-admin.sql, seed-demo.sql
```

### Data model

```
profiles 1──1 students
profiles 1──1 companies ──< internships ──< applications >── students
```

### Security model (the interesting part)

- **RLS on every table** — the browser only ever talks to Postgres with the
  user's own JWT; the server actions add friendly messages on top.
- **Role escalation is impossible from the API:**
  - signup metadata is *sanitised* by a trigger (`admin` → `student`),
  - `profiles.role` and `companies.status` are locked by triggers that reject
    changes whenever a JWT is present (the SQL editor has none, so seeds work),
  - admin is granted only by `scripts/seed-admin.sql`.
- **Resumes are private**: the `resumes` bucket is private; you can only write
  into your own `<uid>/` folder, and only companies the student applied to can
  read (a `SECURITY DEFINER` helper joins applications → internships →
  companies). Companies open resumes through a **60-second signed URL** minted
  by a server action that re-checks ownership first.
- **Resume snapshot**: on apply the file is **copied** to a
  per-application path (`<uid>/applications/<id>.pdf`) and that path is
  frozen on the row, so a later re-upload never changes what the company
  sees — and `resume_path` is CHECK-constrained to the applicant's own
  folder so it can never be pointed at someone else's file.
- **Every action re-checks session + role** (`requireRole`) and validates input
  with Zod before touching the database. DB `CHECK` constraints back it up
  (e.g. `free` posts must have `amount IS NULL`).
- `SECURITY DEFINER` helper functions (`is_admin`, `owns_company`,
  `owns_internship`, `can_apply`, …) keep policies readable and avoid RLS
  recursion.

### Next.js 16 notes

- `middleware.ts` was renamed to **`proxy.ts`** — our proxy only refreshes
  session cookies; role guards live in route-group layouts and server actions.
- `params` / `searchParams` are **Promises** — pages `await` them.
- `cacheComponents` is intentionally off: this app is auth-heavy and almost
  every page reads `cookies()` per request, so the classic dynamic model is
  simpler (and fully supported).

---

## Testing checklist (per phase)

1. **Auth:** sign up as student & company → role stored; try
   `update profiles set role='admin'` from the app → fails; admin seed works.
2. **Company:** new company is `pending` and invisible publicly → approve in
   `/admin` → visible.
3. **Posts:** closing a post removes it from `/internships`; `free` + amount
   rejected by the DB CHECK.
4. **Search:** each filter alone and combined; URL params shareable; mobile
   layout.
5. **Resumes:** student A's resume URL returns 400 for student B; only the
   applicant-company can mint a signed URL.
6. **Apply:** double-click Apply → one row (UNIQUE constraint); duplicate
   returns a friendly error; status changes appear on the student's page.
7. **Attack pass:** cross-user reads, self-escalation, tampered form payloads,
   expired sessions, resume URL guessing.

---

## Talking points (interview)

- **Why RLS instead of checking in code?** The database is the last line of
  defence; policies are enforced even if a route handler is buggy or missing.
- **Why server actions?** One validation path (Zod) + one auth path
  (`requireRole`) per mutation, no separate API layer to keep in sync.
- **Why a `SECURITY DEFINER` helper in policies?** Avoids infinite RLS
  recursion (policy querying its own table) and keeps policies as one-liners.
- **Why snapshot the resume on application?** Auditability — the company
  reviews what was actually submitted.
- **Why hardcoded district/tech-park lists?** Fixed vocabulary, no admin UI
  needed in v1, instant dropdowns; moving to tables is a small migration.
- **What would v2 add?** Reviews, notifications, chat, online payments —
  all out of scope here on purpose.
