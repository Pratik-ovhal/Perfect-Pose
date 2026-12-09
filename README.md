# PerfectPose — AI Personal Photography Coach

Built for **PromptWars x HackAegis (PS1 "AAKSHA")**.  
PerfectPose is a mobile-first, real-time AI photography coach that helps anyone take better photos *before* pressing the shutter—combining zero-cost browser canvas analysis with Gemini Flash vision coaching and an honest Before & After comparison.

---

## Features

- **Explicit Camera Consent & Trust UI:** Privacy commitments before any camera access, plus a persistent `"Processed, not saved"` badge and always-visible `"Stop"` camera button.
- **Goal & Skill Personalization:** Choose **Portrait**, **Travel**, **Product**, or **Couple / Group**, plus **Beginner** (plain words, 1 action) or **Intermediate** (photography terms, up to 2 adjustments).
- **Free Local Canvas Analysis:** Measures brightness, center-vs-edge backlighting, horizon tilt, subject center offset, and frame-to-frame motion diff locally in the browser.
- **Live Gemini Coaching Loop:** Sends downscaled `<=512px` JPEG frames + measured facts to `/api/analyze` every `3.5s` (only when the scene changes), caching the last cue while the next loads, with `"Analyze now"` (`gemini-3.8-flash`) and a rate-limit toast fallback.
- **Before & After Comparison:** Capture a first shot (stored in RAM only), apply the coaching tip, retake, and view side-by-side results with honest `"What improved"` feedback and client-side `"Save to my device"` download.

---

## Tech Stack (100% Free Tiers)

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS
- **Backend:** Vercel Serverless Function (`api/analyze.ts`) with `@google/genai`
- **Models:** `gemini-3.5-flash-lite` (`LIVE_MODEL`) & `gemini-3.8-flash` (`DETAIL_MODEL`)
- **Hosting:** Vercel Free (HTTPS required for mobile `getUserMedia`)

---

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes | Google AI Studio API key. **Server-side only** — never prefix with `VITE_` or `NEXT_PUBLIC_`. |
| `LIVE_MODEL` | No | Overrides default `gemini-3.5-flash-lite` for the live coaching loop. |
| `DETAIL_MODEL` | No | Overrides default `gemini-3.8-flash` for `"Analyze now"` and Before & After comparison. |
| `ALLOWED_ORIGIN` | No | Optional explicit CORS origin for production. |

---

## Local Development

### Option A: Vercel CLI (`vercel dev`)
```powershell
npm i -g vercel
vercel login
vercel link --project perfectpose
Copy-Item .env.example .env.local
# Add your real GEMINI_API_KEY inside .env.local
vercel dev
```
*(If you already saved env vars in Vercel Project Settings, run `vercel env pull .env.local` to sync them.)*

### Option B: Vite Full-Stack Dev Middleware (Windows-friendly)
On Windows systems where `vercel dev` hits `EPERM: operation not permitted, symlink`, `vite.config.ts` includes a server-side dev middleware that loads `.env.local` into Node `process.env` only and delegates `/api/analyze` directly to `api/analyze.ts`:

```powershell
npm install
Copy-Item .env.example .env.local
# Add your real GEMINI_API_KEY inside .env.local
npm run dev
```

---

## Deploy on Vercel (Free)

1. Push your repository to GitHub (verify `.env.local` is **not** tracked).
2. Import the project in **Vercel** (or use `vercel link`).
3. In **Vercel Project Settings → Environment Variables**, add `GEMINI_API_KEY` (no `VITE_` prefix).
4. Deploy:
   ```powershell
   vercel --prod
   ```

---

## Security & Pre-Commit Secret Check

Before **every** commit, verify no API keys are staged:

```powershell
git diff --cached
git diff --cached | Select-String -Pattern "AIza"
```

> If a key is ever accidentally committed, **revoke it immediately in Google AI Studio** and generate a new one—deleting the file from git history is not enough.

---

## Privacy Guarantees

- **No server storage or image logging:** Frames exist in memory only during the `/api/analyze` request.
- **In-memory captures:** `firstShot` and `secondShot` stay in React state (never `localStorage`, `sessionStorage`, or IndexedDB).
- **Video-only:** Microphone is never requested (`audio: false`).
- **No appearance scoring:** Prompts strictly forbid rating attractiveness, face, body, skin, weight, or age.
- **Instant camera stop:** Both Back and `"Stop"` immediately stop every `MediaStreamTrack`, as does switching tabs or closing the page.

---

## 1-Minute Demo Script

1. **0:00–0:10 (Consent & Privacy):** Show the Welcome screen—highlight `"Processed, not saved"` and tap `"Allow camera and start"`.
2. **0:10–0:18 (Personalization):** Pick **Portrait** + **Beginner**, tap `"Open camera"`.
3. **0:18–0:32 (First Shot + Live Coaching):** Point at a backlit subject; show the live status chip (`Light: Backlit`), direction arrow, and `one_line_cue` pill. Tap the shutter once (`"First shot saved. Retake when ready."`).
4. **0:32–0:45 (Adjust & Retake):** Follow the cue (step aside into better light), open `"Details"` briefly to show the 4 coaching cards + confidence score, close, and tap the shutter for the second shot.
5. **0:45–1:00 (Before & After):** Show the side-by-side comparison, honest `"What improved"` bullets, and tap `"Save to my device"` to demonstrate local-only saving.
