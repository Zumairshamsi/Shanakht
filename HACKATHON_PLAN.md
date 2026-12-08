# Human or AI? — 4-Hour Hackathon Battle Plan (v2)

> **Personalized deepfake detection.** A user creates an account, enrolls their own **reference samples** (face images + voice clips), then uploads suspicious media. The platform checks whether that media **is genuinely them or a deepfake impersonation**, returning a verdict, confidence score, and **explainable evidence**.

**Guiding principle:** *Don't train models. Orchestrate free LLMs with the OpenAI Agents SDK, and win on the personal "is this really me?" twist + explainability + demo polish.*

---

## 0. What changed in v2

| Area | Decision |
|---|---|
| Core idea | **Enrolled identity baseline** — detect deepfakes by comparing against the user's own stored samples |
| Model layer | **Groq free API** (Qwen 3.8 vision + gpt-oss + Whisper) |
| Orchestration | **OpenAI Agents SDK** (open-source SDK) running against Groq's OpenAI-compatible endpoint |
| Accounts / DB / storage | Owned by **Person 2** — *not Person 1's task* |
| UI/UX | Owned by **Zumair**, built **LAST** |
| Person 1 (you) | **Detection Engine**: Groq + Agents SDK + `/api/analyze` |

---

## 1. Scope Rules (non-negotiable — 4 hours)

- **Core demo = image identity verification:** enroll face images → upload a suspect image → verdict + evidence.
- **Voice = bonus:** Groq Whisper transcript + spectrogram heuristics; keep as a bonus tab.
- **Video = frame sampling** → run the image path on a few frames.
- **No training, no fine-tuning.** Use Groq hosted models.
- **Person 1 does NOT touch auth, DB, or storage.** Consume Person 2's sample API.
- **UI build happens LAST** and is owned by **Zumair**. Everyone else builds the engine behind a **frozen contract** + a temporary `/test` harness.
- **Free tools only.**

### Free Stack

| Layer | Tool | Owner | Why |
|---|---|---|---|
| Frontend | Next.js + Tailwind + shadcn/ui | Zumair | Fast, deployable |
| Hosting | Vercel (free) | Person 1 | 1-click HTTPS deploy |
| Models | **Groq API** (free tier) — `qwen/qwen3.8-27b` vision, `openai/gpt-oss-120b`, Whisper | Person 1 | Fast open-source inference |
| Orchestration | **OpenAI Agents SDK** (`@openai/agents`) | Person 1 | Tools, agent loop, structured output |
| Auth + DB + Storage | **Supabase** (free) — Auth + Postgres + Storage | **Person 2** | One free service for accounts + sample vault |
| Explainability | Canvas API (ELA) + `exifr` | Person 3 | Client/server-side, free |
| Charts | `recharts` | Zumair | Confidence visuals |
| Audio | Web Audio API / `wavesurfer.js` | Person 3 | Spectrogram + waveform |

### Groq model picks (verified against our key)

> Our free key exposes a restricted model set — **no Llama 4 vision and no `llama-3.3-70b`**. These are the verified working picks (both support tool-calling via the Agents SDK):

- **Vision (identity + manipulation):** `qwen/qwen3.8-27b` — verified multimodal.
- **Reasoning / verdict:** `openai/gpt-oss-120b` — verified tool-calling.
- **Audio transcription:** `whisper-large-v3-turbo`.
- **Agents SDK wiring:** point the Agents SDK's OpenAI-compatible client at `https://api.groq.com/openai/v1` with `GROQ_API_KEY`.
- **Overridable:** `GROQ_VISION_MODEL`, `GROQ_REASONER_MODEL`, `GROQ_WHISPER_MODEL` env vars (see `.env.example`).

> Pitch line: *"We don't just guess if media is fake — we check if it's really **you**, using your own enrolled samples as the ground truth."*

---

## 2. Team Roster (4 people, equal workload)

| # | Person | Role | Owns |
|---|---|---|---|
| 1 | **You (Person 1)** | Detection Engine / AI | Groq client, OpenAI Agents SDK, `/api/analyze`, identity comparison, caching, deploy |
| 2 | **Person 2** | Identity & Data Layer | Account auth, **DB**, storage, sample enrollment API — seeding reference images/voice |
| 3 | **Person 3** | Forensics & Media | ELA heatmap, EXIF/metadata, video frame extraction, audio spectrogram, evidence tools |
| 4 | **Zumair** | UI/UX (built LAST) | Design system, auth/sample/analyze/results screens, polish, pitch visuals |

**Person 1 boundary:** you call Person 2's endpoints (`GET /api/samples`). You do **not** build login, DB schemas, or file storage.

---

## 3. Frozen API Contracts — lock at 0:15

### 3.1 Person 2 → Person 1 (sample vault)

```jsonc
// GET /api/samples?type=image|audio   (authenticated; returns the current user's enrolled samples)
{
  "userId": "usr_123",
  "images": [
    { "id": "img_1", "url": "https://<signed-url>", "angle": "front" }
  ],
  "audio": [
    { "id": "aud_1", "url": "https://<signed-url>", "durationSec": 8 }
  ]
}
```

- For local/dev without Person 2, Person 1 may read a **stub** at `/public/samples` until the endpoint is live.

### 3.2 Person 1 → UI (`/api/analyze`)

```jsonc
// POST /api/analyze   (multipart/form-data: file, type, plus session cookie)
{
  "type": "image",                     // "image" | "video" | "audio"
  "verdict": "LIKELY_FAKE",            // "REAL" | "LIKELY_FAKE" | "UNCERTAIN"
  "confidence": 87,                    // 0-100  (confidence in the verdict)
  "identity": {                        // NEW: personalized check
    "similarity": 23,                  // 0-100 match vs the user's enrolled samples
    "matched": false,
    "referenceCount": 3
  },
  "evidence": {
    "model":  { "name": "llama-4-scout", "label": "impersonation", "score": 0.87 },
    "reasoning": "Jawline and ear geometry differ from enrolled samples; ...",
    "ela":    { "heatmapDataUrl": "data:image/png;base64,..." },
    "metadata": { "hasExif": false, "camera": null, "software": "Photoshop",
                  "flags": ["No EXIF", "Editing software signature"] },
    "frames": [ { "index": 0, "score": 0.91 } ],
    "breakdown": [
      { "label": "Identity match", "value": 23 },
      { "label": "Model score",    "value": 87 },
      { "label": "Metadata risk",  "value": 70 }
    ]
  },
  "latencyMs": 1420
}
```

- Error shape: `{ "error": "message", "code": "RATE_LIMIT" | "TIMEOUT" | "BAD_INPUT" | "MODEL_ERROR" | "NOT_ENROLLED" }`
- If `NOT_ENROLLED`: UI sends the user to enroll samples first (Person 2).
- **Stable names. Missing fields return `null`, never renamed.**

---

## 4. Phase Timeline (4 hours = 240 min)

| Phase | Clock | Duration | Lead | Goal |
|---|---|---|---|---|
| **P0 — Setup & Freeze Contracts** | 0:00–0:15 | 15m | All | Repo, scaffold, deploy skeleton, lock 3 API contracts |
| **P1 — Parallel Foundations** | 0:15–1:00 | 45m | All | P1: Groq image compare · P2: auth+DB+samples · P3: forensics tools |
| **P2 — Agent Orchestration** | 1:00–1:45 | 45m | P1 (+P3) | Agents SDK ties identity + forensics tools into `/api/analyze` |
| **P3 — Audio/Video Bonus** | 1:45–2:20 | 35m | P3 (+P1) | Whisper, spectrogram, frame sampling |
| **P4 — Integration + Harness + Deploy** | 2:20–2:45 | 25m | P1 (+all) | Wire real sample API, `/test` page, prod deploy |
| **P5 — UI/UX Build (LAST)** | 2:45–3:45 | 60m | **Zumair** | Auth, sample vault, analyze, evidence panels |
| **P6 — Demo Proof & Submit** | 3:45–4:00 | 15m | All | Cached demo, backup video, README, submit |

> P5 is the **only** UI build phase; Zumair does ≤15 min of design-token prep in P0 only.

---

## 5. Per-Person Workstreams

### Person 1 (You) — Detection Engine / AI
- **P0:** Confirm Groq key, freeze `/api/analyze` shape; deploy skeleton to Vercel.
- **P1:** `src/lib/groq.ts` client (OpenAI-compatible: `https://api.groq.com/openai/v1`). Prototype **identity compare**: send suspect image + 1–3 reference images to Llama vision → get structured similarity + reasoning.
- **P2:** Build the **OpenAI Agents SDK** agent with tools:
  - `compare_identity(image, references)` → Groq vision
  - `analyze_forensics(image)` → Person 3's ELA/metadata
  - `transcribe_audio(clip)` → Groq Whisper
  - Agent returns structured verdict + confidence + evidence.
- **P3 (support):** audio path (Whisper transcript diff vs reference) — bonus only.
- **P4:** Consume Person 2's `/api/samples`; add caching + timeouts; final deploy.
- **P6:** Warm API, precompute cached demo results, verify prod.

**Done when:** an enrolled user uploads an image and gets a personalized verdict + evidence JSON.

### Person 2 — Identity & Data Layer (NOT Person 1's task)
- **P0:** Provision **Supabase** (Auth + Postgres + Storage) free project; define tables + bucket.
- **P1:** Signup/login; **sample enrollment** (upload images + voice); `GET /api/samples` with signed URLs.
- **P2:** Session auth guard; seed a demo user with 2–3 face images + 1 voice clip.
- **P4:** Harden endpoint for Person 1 + Zumair; document env vars.
- **P6:** Ensure demo account is pre-enrolled and stable.

**Done when:** a user can register, enroll samples, and `GET /api/samples` returns signed URLs.

### Person 3 — Forensics & Media
- **P0:** Define evidence tool signatures consumed by Person 1's agent.
- **P1:** Implement **ELA heatmap** (canvas) + **EXIF/metadata** flags (`exifr`); expose as reusable functions.
- **P3:** **Video frame extraction** (4–6 frames) + **audio spectrogram**; wire `type=video`/`type=audio` support.
- **P4:** QA all media types; edge cases (no EXIF, small files).
- **P6:** Document evidence meaning for pitch + README.

**Done when:** image returns ELA + metadata flags; video/audio return structured evidence.

### Zumair — UI/UX (built LAST)
- **P0 (≤15m prep only):** design tokens + static mockups + confirm contracts.
- **P5:** Full frontend:
  - Auth screens (login/signup) + **sample vault** (upload/manage enrolled images + voice)
  - Drag-drop analyze flow, verdict badge, confidence gauge, identity-match meter
  - Evidence panel: ELA heatmap, metadata chips, reasoning text, breakdown bars, frame strip
  - Loading/error/`NOT_ENROLLED` states, responsive, tasteful motion
- **P6:** Visual polish, pitch deck visuals, screenshots.

**Done when:** it looks like a product and handles every API state.

---

## 6. Parallel Track During P5 (no idle hands)

While Zumair builds UI (2:45–3:45):
- **Person 1:** warm Groq, precompute/cache demo verdicts (wifi WILL fail).
- **Person 2:** verify demo account/samples are seeded and stable.
- **Person 3:** QA all media, capture screenshots, prep backup demo video.

---

## 7. Definition of Done (MVP)

1. Create account → enroll face samples (Person 2).
2. Upload suspect **image** → personalized **verdict + confidence + identity similarity** (Person 1).
3. See **explainable evidence**: reasoning + ELA + metadata (Person 3).
4. Graceful **loading / error / rate-limit / not-enrolled** states.
5. Deployed on **Vercel**, demo **cached**, **backup video** recorded.
6. **60–90s demo** + **2-min pitch** rehearsed.

> If MVP solid before 3:45 → add voice/video. Never the reverse.

---

## 8. Demo & Pitch

1. **Hook:** 30-sec deepfake-impersonation fraud stat.
2. **Demo:** log in → show enrolled samples → upload a fake of "you" → identity mismatch + evidence.
3. **Moat:** *personalized* identity baseline + explainable reasoning (not a generic detector).
4. **Honest limits + roadmap:** better voice embeddings, liveness, liveness challenge, platform API.

---

## 9. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Groq rate limits / cold starts | Warm up early, cache demo results, graceful fallback model |
| Agents SDK + Groq wiring friction | Prototype the raw Groq call in P1 before adding the SDK in P2 |
| Sample API not ready | Person 1 uses `/public/samples` stub until Person 2 ships |
| Voice is weak | Keep voice as a bonus tab; lead the demo with image identity |
| Video/audio eats clock | Timebox P3 to 35m or disable those tabs |
| Deploy surprises | Deploy skeleton at minute 15 |
