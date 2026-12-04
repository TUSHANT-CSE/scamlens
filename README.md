# ScamLens

**A little clarity goes a long way.**

A calm, local-first scam checker: paste the message that made you uneasy, and ScamLens walks you through the pressure tactics inside it — in plain language, with the next safe step attached. Built with **React 19, TypeScript, Vite 7, Express 5 and Node's built-in SQLite**, with an optional Postgres adapter for hosted deployments.

![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)
![Vite 7](https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Node 24](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![Tests 189](https://img.shields.io/badge/Tests-189%20passing-2ea44f)

[![Live demo](https://img.shields.io/badge/LIVE-Open%20ScamLens-8b58ed?style=for-the-badge)](https://scamlens-zeta.vercel.app)

[![Watch the ScamLens cinematic demo](docs/showcase/scamlens-cinematic-poster.jpg)](docs/showcase/scamlens-cinematic-demo.mp4)

**[Open the live app](https://scamlens-zeta.vercel.app)** · [Watch the 16-second project reel](docs/showcase/scamlens-cinematic-demo.mp4) · [Screenshots](#screenshots) · [Run locally](#run-locally) · [How the checking works](#how-the-checking-works) · [Security notes](#data-and-security-notes)

ScamLens is deliberately not a scary security dashboard. It opens on a quiet sanctuary, a companion cat named Miso, and a lens for the message you were not sure about. The engine never opens a link, never contacts the sender, and never claims to prove a scam — it names the pressure tactics it can see in your own text, then tells you what a safe next step looks like.

## Live demo

**[scamlens-zeta.vercel.app](https://scamlens-zeta.vercel.app)**

- The deployed app runs the same rule engine as a local run. No AI key is configured, so `/api/status` reports `mode: "local"` and `aiConfigured: false` — every check is answered by the on-server pattern engine, and screenshot reading is unavailable in that mode. Paste the message text instead.
- There is no shared demo login: create your own account in the app. Accounts and sessions live in a hosted Postgres store (`server/store-postgres.mjs`), so a session survives between serverless invocations and works across devices.
- Saved checks stay in your own browser's local storage, per account, whether the API runs locally or on Vercel.
- The first request after a long idle period can take a few seconds while the function and the database wake up together.

## What it does

- **Check a message** — paste a suspicious text, SMS or chat screenshot caption and get a verdict in plain language, with the exact quoted phrase that triggered each signal
- **Seven signal families** — manufactured urgency, payment / UPI / gift-card pressure, requests for OTP / PIN / passwords, remote-access installation, prize and reward bait, false authority, and legal or arrest threats
- **144 field-guide topics** (12 featured) covering the patterns people actually get sent, written in English and हिन्दी
- **Rescue mode** — 11 ordered steps across three phases (right now, today, next few days) for the moment money or access has already left your hands, including 1930 and cybercrime.gov.in
- **Family card** — a shareable one-screen warning for parents and colleagues, copyable in a tap
- **Miso, the companion** — a talk-it-through drawer with a soft voice orb, bilingual follow-up topics and keyboard controls
- **Offline by default** — every feature above works with no API key, no network call and no external service
- **Two themes** — a daylit warm-paper sanctuary and a deep sage night mode, with a pull-cord light switch instead of a toggle
- **Material layer** — synthesised interface sounds and haptics (no audio files), a sparkle field, drifting meteors, a dot-matrix lilac bloom, momentum tilt, and a pixel cat that walks across the screen when you change tabs
- **Saved checks** — your history stays in this browser's local storage, per account, removable one by one or entirely
- **Accounts** — sign in or create an account to use the checker; the gate is a first-run ritual, not a paywall

## How the checking works

The default engine is a rule engine that lives in `server/analysis.mjs`. It matches the seven signal families with regexes, applies a modest negation check so that "never share your OTP" is not reported as a request for one, and quotes the literal substring it matched — it never invents evidence.

Every result carries two honest limitations, printed in the interface:

> - This is a pattern-based assessment, not proof of fraud or a guarantee of safety.
> - No links were opened, no link reputation was scanned, and no sender or organization was independently verified.

If `OPENAI_API_KEY` is set, `/api/analyze`, `/api/chat` and `/api/voice` can additionally ask a model, and only after you tick a consent checkbox on each of those three actions. **This repository ships in offline mode:** no key is configured, `GET /api/status` reports `aiConfigured: false`, and the consent option never appears. Adding a key is a one-line environment change, described in [Optional AI mode](#optional-ai-mode).

## Screenshots

| Sanctuary · night | Sanctuary · day |
| :--- | :--- |
| ![ScamLens night sanctuary with the dot-matrix lilac bloom](docs/screenshots/02-sanctuary-night.jpg) | ![ScamLens day sanctuary](docs/screenshots/03-sanctuary-day.jpg) |

| Check a message | Verdict with signals |
| :--- | :--- |
| ![ScamLens message checker with the paste area](docs/screenshots/04-check-a-message.jpg) | ![ScamLens verdict naming urgency language with next safe steps](docs/screenshots/05-risk-verdict.jpg) |

| Rescue mode | Miso companion |
| :--- | :--- |
| ![ScamLens rescue mode with eleven ordered steps](docs/screenshots/06-rescue-mode.jpg) | ![ScamLens Miso conversation drawer and voice orb](docs/screenshots/07-miso-companion.jpg) |

| Field guide | Saved checks |
| :--- | :--- |
| ![ScamLens field guide of scam patterns](docs/screenshots/08-field-guide.jpg) | ![ScamLens saved checks list](docs/screenshots/11-saved-checks.jpg) |

| First-run gate · mobile | Mobile sanctuary |
| :--- | :--- |
| ![ScamLens sign-in gate at 400 px width](docs/screenshots/09-mobile-gate.jpg) | ![ScamLens sanctuary on a phone in night mode](docs/screenshots/10-mobile-sanctuary.jpg) |

All frames are the actual interface, captured at 1440 × 900 (desktop) and 400 × 860 (mobile).

## Run locally

### Requirements

- **Node.js 24 or newer** — the local store uses `node:sqlite`, which needs no flags on Node 24
- npm 10 or newer

### Setup

```bash
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. Vite serves the interface and proxies `/api` to the Express server on <http://127.0.0.1:4318>; both start from one command.

Create an account on the gate, pull the cord if you want the day theme, and paste something like:

```text
URGENT: Your account will be blocked today. Verify your details now by
sending your OTP to 90000 00000 and clicking secure-bank-update.example/verify.
```

No configuration, no key, no database setup: the first run creates `data/scamlens.sqlite` on its own.

### Production build

```bash
npm run build
npm start
```

`npm start` serves `dist/` and the API from one Node process on port 4318 (`PORT` to change it).

## Environment variables

Everything is optional for local use. Copy `.env.example` to `.env` only if you want to change something.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4318` | API port for `npm start` |
| `OPENAI_API_KEY` | empty | Enables live AI analysis; empty means offline mode |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model used when a key is present |
| `DATABASE_URL` | empty | Postgres connection string — **hosted deployments only** |
| `PUBLIC_ORIGIN` | empty | Exact `https://` origin — **hosted deployments only** |

The local store always lives at `data/scamlens.sqlite`.

`api/index.mjs` refuses to start without `DATABASE_URL` and `PUBLIC_ORIGIN`, so a misconfigured hosted deployment fails loudly instead of silently accepting requests it cannot authenticate.

### Optional AI mode

Set `OPENAI_API_KEY` in a server-side `.env` and restart. The consent checkbox appears on the checker, and `/api/analyze`, `/api/chat` and `/api/voice` may then send the text you submitted to the provider. The key never reaches the browser, and nothing is sent until you tick consent for that specific action. Voice input itself uses the browser's own Web Speech recognition, which is Chromium-dependent and stays on your device.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | API + Vite dev server together, with automatic API restart |
| `npm start` | Serve the built app and API from one Node process |
| `npm run build` | Type-check and produce `dist/` |
| `npm test` | 101 server tests + 81 interface tests |
| `npm run test:server` | Node test runner only |
| `npm run test:ui` | Vitest only |
| `npm run typecheck` | `tsc --noEmit` |

## Project structure

```text
.
├── api/
│   └── index.mjs            # Hosted entry: Postgres store, hosted guard, rewrite handoff
├── server/
│   ├── app.mjs              # All routes, dependency-injected store / guard / rate-limit keys
│   ├── analysis.mjs         # Seven-signal local engine + offline chat
│   ├── local-guides.mjs     # 144 field-guide topics, English and हिन्दी
│   ├── auth.mjs             # scrypt hashing, token shape, cookie options
│   ├── store-postgres.mjs   # Hosted store adapter (same contract as the SQLite store)
│   ├── security.mjs         # Local loopback guard, hosted origin guard, headers, rate limits
│   ├── provider.mjs         # Optional OpenAI-compatible calls
│   └── index.mjs            # Local entry: static dist + API + CSP headers
├── src/
│   ├── App.tsx              # Sanctuary, checker, field guide, saved checks, navigation
│   ├── components/          # AmbientScene, ParticleFlower, SparkleField, PullCord, MisoCat,
│   │                        # ParticleCat, CatRunner, VoiceOrb, DynamicIsland, Loader,
│   │                        # Scanner, RescueMode, Chat, Auth, Dialog
│   └── lib/
│       ├── rescue.ts        # 11 rescue steps, three phases, bilingual, family card
│       └── sound.ts         # Synthesised interface sound + haptics, no audio files
├── docs/
│   ├── screenshots/         # Eleven captured frames
│   └── showcase/            # Cinematic poster and 16-second reel
├── vercel.json              # Static dist + one API function + SPA fallback + security headers
└── data/                    # Local SQLite (git-ignored)
```

Motion is Canvas 2D, CSS and SVG only — there is no WebGL, no Three.js and no third-party animation library beyond `motion`.

## Data and security notes

- **Passwords** are hashed with scrypt and never stored or logged in plain text.
- **Sessions** are random 32-byte tokens; only their SHA-256 is stored. Cookies are `httpOnly`, `SameSite=Strict`, path-scoped, and `Secure` on hosted deployments. Sessions last seven days, and an account is capped at five concurrent sessions — the sixth sign-in retires the oldest.
- **Local mode is loopback-only.** `localRequestGuard` checks the actual socket address, the `Host`, `Origin`, `Referer` and `Sec-Fetch-Site` headers, and refuses anything that did not come from this machine. A request from another device on your network is rejected even if it reaches the port.
- **Hosted mode is origin-pinned.** `hostedRequestGuard` accepts only the exact `PUBLIC_ORIGIN` and same-origin requests, and answers `OPTIONS` with `405` because the app never needs a cross-origin preflight.
- **Rate limits** cover auth attempts and analysis calls, keyed by the loopback address locally and by the real client IP behind the platform proxy (`trust proxy` is enabled only in the hosted entry).
- **Content Security Policy** is set by whichever entry serves the app: `server/index.mjs` for local runs, `vercel.json` for hosted ones. Same policy in both — `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'` — plus `nosniff`, `no-referrer` and `X-Frame-Options: DENY`. API responses also carry a `default-src 'none'; frame-ancestors 'none'` floor from `server/security.mjs`.
- **Saved checks never leave the device.** They live in `localStorage` under a per-account key and are removable individually or in bulk.
- **Nothing is uploaded by default.** In offline mode the text you paste goes to your own local API process and nowhere else.

### Hosting notes

- `vercel.json` rewrites `/api/*` onto one Node function and passes the real path as `?path=`; `restorePath()` in `api/index.mjs` restores it and refuses any hand-made `?path=` that does not start with `api/`.
- Vercel's serverless body limit (about 4.5 MB) is lower than the app's own 8 MB JSON limit, so a very large screenshot upload can be rejected by the platform before Express sees it. Local runs keep the full 8 MB.
- Serverless functions are stateless, which is why hosted deployments use the Postgres adapter instead of the SQLite file. `data/` is git-ignored and never shipped.
- A container wakes the database at the same moment it wakes itself, so `store-postgres.mjs` creates its tables on first request, hands a failed bootstrap to the next request instead of letting it reject unhandled, and retries one transient connection error inside the call.
- Speech synthesis and speech recognition are browser features, not server features; Chrome and Edge give the best voice results.

## Documentation

- [Field guide content](server/local-guides.mjs) — the 144 topics and their bilingual copy
- [Rescue steps](src/lib/rescue.ts) — the 11 steps, their phases and the family card text
- [Local engine](server/analysis.mjs) — the seven signal families and their negation handling
- [Hosted wiring tests](server/hosted.test.mjs) — the guard, cookie, session-cap and rewrite contracts

Built by [Tushant Yadav](https://github.com/TUSHANT-CSE).
