<div align="center">

# 🌸 Liferoom

### Your whole life on one calm screen

Plans, habits, journal, books, money and dreams, in a planner that feels like a room of your own.

[**✨ Open the live app**](https://liferoom.cloud.run) &nbsp;·&nbsp; [Features](#-features) &nbsp;·&nbsp; [Quick start](#-quick-start) &nbsp;·&nbsp; [How it works](#-how-it-works)

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-DD2C00?logo=firebase&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-8FBC8F)

<img src="docs/screenshots/home.webp" alt="Liferoom home screen with greeting, quick capture, habits and today's list" width="100%">

</div>

## 💭 Why Liferoom?

Most planners look like work software. Liferoom is built to be a place you *want* to open: soft colours, hand-drawn scenes, gentle motion, and habits that forgive you for a missed day.

## ⚡ Type it the way you'd say it

Quick capture reads a short note and files it in the right place.

| You type | Liferoom files it as |
|---|---|
| `dentist friday 3pm` | 📅 Calendar event on Friday at 15:00 |
| `chai ₹45` | 💰 Expense under Coffee & Treats |
| `drank 2 glasses of water` | 💧 Two glasses on your water tracker |
| `read 15 pages` | 📖 Reading habit and current book |
| `renew passport` | ✅ To-do for today |

## 🎀 Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/calendar.webp" alt="Weekly time-blocking calendar">
      <h3>📅 Calendar</h3>
      Time-block your week, browse the month and close it with a Sunday Reset.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/habits.webp" alt="Habit cards with progress rings">
      <h3>🌱 Habits</h3>
      Progress rings, streaks, and a rest day earned every 7 days.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/journal.webp" alt="Journal with mood picker and diary page">
      <h3>📔 Journal</h3>
      Five moods, lined or dotted paper, three good things and a month of mood dots.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/library.webp" alt="Wooden bookshelf with books">
      <h3>📚 Library</h3>
      A wooden shelf with bookmarks, page progress, ratings and notes.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/money.webp" alt="Money page with receipt and savings jars">
      <h3>🧾 Money</h3>
      A paper-style receipt, savings jars and monthly category budgets.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/vision.webp" alt="Vision board of Polaroid cards">
      <h3>🖼️ Vision board</h3>
      Polaroid goals with your own photos, progress sliders and notes.
    </td>
  </tr>
</table>

**On the home screen too:** water glass, sleep arc, one-minute breathing timer, life-balance rings and an orchard tree that grows with your XP.

## 🌙 Make it yours

5 themes, 3 font pairings, 4 times of day, 3 motion levels and 7 currencies.

<img src="docs/screenshots/night.webp" alt="Midnight theme with a night sky" width="100%">

## 📱 Works on your phone

<div align="center">
  <img src="docs/screenshots/mobile.webp" alt="Mobile home screen" width="260">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/capture.webp" alt="Quick capture on mobile" width="260">
</div>

## 🚀 Quick start

Needs Node.js 20.19+ or 22.12+. No accounts or keys required.

```bash
git clone https://github.com/erNidhiAi/liferoom.git
cd liferoom
npm install
npm run dev
```

The app opens with sample data. Choose **Settings → Start completely blank** to make it yours.

<details>
<summary><b>☁️ Optional: Google Sign-In and cloud sync</b></summary>

<br>

1. Create a Firebase project and add a **Web app**.
2. Enable **Google** under Authentication.
3. Create a **Firestore** database and publish [`firestore.rules`](firestore.rules).
4. Copy the example file and fill in your values:

   ```bash
   cp .env.example .env.local
   ```

5. For a deployed site, add its domain to **Authorized domains**.

`VITE_*` values are read at **build time**, so set them before running `npm run build`.

</details>

<details>
<summary><b>🛠️ All scripts</b></summary>

<br>

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build |
| `npm start` | Serve the build (port 8080) |
| `npm run preview` | Preview with Vite |
| `npm run lint` | Lint with Oxlint |

</details>

## 🧩 How it works

```mermaid
flowchart LR
    UI[React pages] --> C[PlannerContext]
    C --> L[(localStorage)]
    C -. signed in .-> F[(Firestore)]
    G[Google Sign-In] -.-> C
```

- **Local first:** every change is saved in your browser.
- **Private sync:** Firestore rules let each user read and write only their own data.
- **Safe data:** imports are validated, and sync asks before replacing differing data.
- **Your copy:** export and import everything as JSON.

| Layer | Tools |
|---|---|
| Interface | React 19, TypeScript, Tailwind CSS 4, Framer Motion, Lucide |
| Build | Vite, Oxlint |
| Cloud | Firebase Auth, Cloud Firestore |
| Hosting | Google Cloud Run with a small Node server |

```
src/
├── pages/        one file per screen
├── components/   layout, UI pieces, illustrations
├── context/      state, actions and sync
├── utils/        parsing, streaks, validation
└── data/         sample data
```

<div align="center">

---

Made with 🤍 by [Nidhi](https://github.com/erNidhiAi) · [MIT License](LICENSE)

</div>
