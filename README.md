# Liferoom — The Digital Planner

A dreamy, tactile, animated personal sanctuary for daily rituals, time-blocking, journaling, habits, finances, reading, and vision boarding — built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, and Firebase.

**Live App:** [https://liferoom.cloud.run](https://liferoom.cloud.run)

---

## Features

- **5 Curated Room Themes & 3 Font Presets** — Switch seamlessly between *Blush*, *Mocha Cream*, *Sage Morning*, *Plum Night*, and *Midnight*, with *Classic*, *Modern*, and *Soft* typography pairings (`Instrument Serif`, `Fraunces`, `Young Serif`, `Figtree`, `Nunito`, and `Caveat`).
- **4-State Animated Time-of-Day Sanctuary** — Toggle *Sunrise*, *Day*, *Sunset*, and *Night* in the hero banner with drifting clouds, glowing sun/moon, twinkling stars, cottage windows, and floating lanterns.
- **Natural-Language Quick Capture** — Type everyday notes like `dentist friday 3pm`, `chai ₹45`, `drank 2 glasses of water`, or `read 15 pages`, and watch them file themselves into **Calendar**, **To Do**, **Money**, or **Habits**.
- **Self-Care Trio & Orchard** — Graduated **Water Glass** with animated waves and bubbles, draggable **Sleep** moon arc, 6-petal **Breathe** lotus timer (4s in / 6s out), **Life Balance** concentric rings, and an interactive **Orchard** blossom tree that grows as you show up.
- **Calendar & Time Blocking** — *"Things that never make it in"* tappable chips that tuck into open Mon–Sun slots, a directional **Month View**, and a **Sunday Reset** reflection flow.
- **Habits & "Give it a year." Projection** — Forgiving rest days (1 earned every 7 days), circular progress rings, 7-day heatmap dots, and a 365-day projection slider with a 52×7 contribution grid and milestones.
- **Journal & Mood Diary** — 5-face ambient mood picker, cream diary spread (*Lined*, *Dotted*, or *Blank* paper), pressed-flower stamps, **Three good things**, and a 10×3 monthly mood dot grid.
- **Walnut Wooden Bookshelf** — 3D wood shelves with front-facing covers, moving red silk bookmark ribbons, clickable gold-banded spines, flickering candle, sleeping cat, page slider, star ratings, and reading notes.
- **Money & Serrated Receipt** — Default Indian Rupee (`₹`) tracking with multi-currency switcher (`₹`, `$`, `€`, `£`, `¥`, `A$`, `C$`), quick-tap chips, an animated serrated paper receipt, filling **Savings jars**, and soft category budgets.
- **Polaroid Vision Board & Notes** — Tilted Polaroid goal cards supporting real compressed **photo uploads** from your device, progress sliders, and a cozy notes pad.
- **Cloud Sync & Offline First** — Runs immediately in the browser (`localStorage`) even without Firebase keys, with optional **Google Sign-In** and owner-only **Firestore** sync (asks before overwriting differing local data), strict JSON export/import validation, and a *"Start completely blank"* option.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide React, `canvas-confetti`
- **Backend / Cloud:** Google Cloud Run (zero-dependency Node.js static server in `server.mjs`), Firebase Auth (Google Sign-In), Cloud Firestore (Enterprise), strict owner-only [`firestore.rules`](firestore.rules)

---

## Run Locally

```bash
npm install
npm run dev
```

It works right away using browser storage (`localStorage`). To enable optional Google Sign-In and Firestore cloud sync, copy `.env.example` to `.env.local` and fill in your Firebase Web App config:

```bash
cp .env.example .env.local
```

To build for production and serve locally:

```bash
npm run build
npm start
```

---

## Privacy & Security

Firestore security rules ([`firestore.rules`](firestore.rules)) restrict both `/users/{userId}` and `/planners/{userId}` strictly to the authenticated owner (`request.auth.uid == userId`), enforce schema/type/size validation, keep `uid` immutable, and deny all other paths by default. Review the prototype rules before broad multi-user sharing.

---

## License

MIT
