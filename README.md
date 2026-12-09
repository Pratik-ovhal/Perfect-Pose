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
ore & After):** Show the side-by-side comparison, honest `"What improved"` bullets, and tap `"Save to my device"` to demonstrate local-only saving.
