# Human or AI?

Detect deepfakes and synthetic media with explainable evidence. The app combines
**identity enrollment** (your trusted photos + voice) with a **detection engine**
(forensic + model evidence) to decide whether new media is really you.

- **Person 1 — Detection engine:** `/api/analyze`, Groq vision/audio models, agent orchestration, forensic signals.
- **Person 2 — Identity & data layer:** Supabase auth (Google / email magic link), private sample storage, `GET /api/samples` contract.

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in the values
```

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and run it.
   It creates `profiles`, `samples`, RLS policies, and a **private** `samples` storage bucket.
3. Copy the **Project URL** and **anon/publishable key** from *Project Settings → API* into `.env.local`.
4. Add the **service-role key** (server-only) for the seed script.

### 2. Google sign-in (optional)

In *Authentication → Providers → Google*, enable it and add your OAuth client
ID/secret. Then add these redirect URLs under *Authentication → URL Configuration*:

```
http://localhost:3000/auth/callback
<your-production-domain>/auth/callback
```

Email magic links work without any provider setup; Supabase emails a link that
lands on `/auth/confirm`. For local testing add `http://localhost:3000/**` to the
redirect allow-list.

### 3. Environment

```dotenv
# Detection engine
GROQ_API_KEY=

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_SAMPLES_BUCKET=samples
```

If `GROQ_API_KEY` is missing, `/api/analyze` returns a clearly labelled offline
demo result. If Supabase is unconfigured, the UI shows a setup notice instead of
crashing.

### 4. Seed a demo account (optional)

Drop a few photos/audio clips into `public/samples/me/`, then:

```bash
npm run seed:demo          # create demo user + enroll local media
npm run seed:demo -- --force   # reseed samples
```

The script prints the demo email/password. Sign in at `/login`.

### 5. Run

```bash
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint    # eslint
```

## How it works

1. **Sign up / in** (`/login`) with Google OAuth or an email magic link.
2. **Enroll** (`/vault`): upload photos (JPEG/PNG/WebP ≤ 8 MB) and voice clips
   (MP3/WAV/M4A/AAC/OGG/WebM ≤ 12 MB). Files are stored privately under
   `{user_id}/{image|audio}/{uuid}.{ext}`; the UI reads them via short-lived signed URLs.
3. **Analyze** (`/test` or `POST /api/analyze`): media is checked against the
   signed-in user's references plus model/forensic evidence.

### API

`GET /api/samples` — current user's vault, consumed by the detector:

```json
{
  "userId": "uuid",
  "images": [{ "id": "uuid", "url": "signed-url", "angle": "front" }],
  "audio": [{ "id": "uuid", "url": "signed-url", "durationSec": 12 }]
}
```

`POST /api/samples` — multipart `file` + `type=image|audio` (+ optional `angle`, `durationSec`).
`DELETE /api/samples/:id` — remove a sample and its stored object.

`POST /api/analyze` — multipart `file` + `type=image|video|audio` (Person 1).

## Security notes

- Sessions are verified with `supabase.auth.getClaims()` (JWT signature), never a raw cookie.
- Row Level Security restricts every row and storage object to its owner.
- The service-role key is only used by the seed script and is never bundled client-side.
- OAuth/email redirects are validated to same-origin paths to prevent open redirects.

## Project structure

```
src/
  app/
    api/analyze/        Person 1 detection endpoint
    api/samples/        Person 2 vault endpoints (list / upload / delete)
    auth/callback|confirm  OAuth + email magic-link handlers
    login/  vault/  test/  page.tsx
  components/           header, auth form, vault manager, setup notices
  lib/
    supabase/           config, server/browser/admin clients, samples, media, auth
    samples.ts          loads the vault for the detector (API or local demo stub)
    analyze.ts agent.ts groq.ts vision.ts audio.ts ...  Person 1 engine
  proxy.ts              Next.js 16 middleware: refreshes session + guards /vault
supabase/schema.sql      Database + RLS + storage setup
scripts/seed-demo.mjs    Demo user + sample seeding
```
