# ScamLens LinkedIn post

## Recommended post: cinematic video

Upload `docs/showcase/scamlens-cinematic-demo.mp4` as a native LinkedIn video. Use `docs/showcase/scamlens-cinematic-poster.jpg` as the thumbnail.

### Caption

That message that felt a little off. You still have it.

So I built **ScamLens** — a calm, local-first scam checker. Paste the text that made you uneasy and it shows you the pressure tactics inside it, in plain language, with the next safe step attached.

It is deliberately not a scary security dashboard. It opens on a quiet sanctuary, a cat named Miso, and a lens for the message you were not sure about.

What's inside:

• Seven signal families: manufactured urgency, payment and UPI pressure, OTP / PIN / password requests, remote-access installs, prize bait, false authority, arrest and legal threats
• Every signal quotes the exact phrase that triggered it — the engine never invents evidence, never opens a link, never contacts the sender
• Rescue mode: 11 ordered steps for the moment money or access has already left your hands, including the 1930 helpline and cybercrime.gov.in
• 144 field-guide topics (12 featured) in English and हिन्दी, so the pattern is taught, not just flagged
• A shareable family card for the people who will not read a long article
• Works offline by default — no API key, no network call, no external service
• Two themes with a pull-cord light switch, synthesised interface sound and haptics, and a pixel cat that walks across the screen when you change tabs

Built with **React 19, TypeScript, Vite 7, Express 5 and Node 24** — SQLite locally, Postgres when hosted. **189 tests passing.**

Live now: https://scamlens-zeta.vercel.app
Source: https://github.com/TUSHANT-CSE/scamlens

One honest limit, printed in the app itself: this is a pattern-based assessment, not proof of fraud and not a guarantee of safety.

#BuildInPublic #ScamAwareness #CyberSecurity #React #TypeScript #Vercel #Accessibility

### First comment

Try it in about 30 seconds:

1. Open https://scamlens-zeta.vercel.app
2. Create an account (there is no shared demo login — nothing you check is visible to anyone else)
3. Paste a message, or this one:

> URGENT: Your account will be blocked today. Verify your details now by sending your OTP to 90000-00000 and clicking secure-bank-update.example/verify. Do not tell anyone. This is confidential.

4. Read which sentences did the work, then open Rescue mode if something has already happened

Two things worth knowing about the deployed app: it ships in offline mode, so no AI key is configured and screenshot reading is switched off — paste the text instead. And the first request after a quiet spell can take a few seconds while the serverless function and its database wake up together.

Saved checks stay in your own browser's local storage, per account.

## Follow-up post: screenshot carousel

LinkedIn supports either a native video or an image carousel in one post, not both. Publish the cinematic video first, then use this five-slide carousel as a follow-up.

Upload these files in order:

1. `docs/linkedin/scamlens-linkedin-carousel-01.jpg` — cover and product overview
2. `docs/linkedin/scamlens-linkedin-carousel-02.jpg` — checking a message and the verdict card
3. `docs/linkedin/scamlens-linkedin-carousel-03.jpg` — rescue mode
4. `docs/linkedin/scamlens-linkedin-carousel-04.jpg` — Miso and the mobile gate
5. `docs/linkedin/scamlens-linkedin-carousel-05.jpg` — live demo and source CTA

### Carousel caption

A closer look at **ScamLens** — the calm scam checker I shipped live this week.

The interesting part was the framing. Most security tools open with a threat score and a red badge, which is exactly the emotional state the scam is trying to put you in. ScamLens opens quietly, then shows you the mechanics: seven signal families, and for each one the literal phrase from your own message that triggered it.

If something has already happened, Rescue mode gives 11 ordered steps — right now, today, the next few days — with the 1930 helpline and cybercrime.gov.in, plus a family card you can send in one tap.

It runs offline by default. No API key, no network call, no data leaving the machine except your own session.

React 19, TypeScript, Vite 7, Express 5, Node 24. 189 tests passing.

Live: https://scamlens-zeta.vercel.app
Source: https://github.com/TUSHANT-CSE/scamlens

Swipe through the sanctuary, a verdict, rescue mode, and Miso.

#ScamAwareness #BuildInPublic #CyberSecurity #React #TypeScript #UIUX
