# EKG Systematic Studio — Live Classroom Teaching & Self-Study Simulator

An interactive, mathematically synthesized 12-lead ECG/EKG active-learning platform with two dedicated experiences:

1. **Live Classroom Mode (`#/` & `#/instructor`)** — Instructor-led synchronous teaching with a live laser pointer, pinned ECG annotations, QR room join, live class polls, dynamic talking points, anonymized reasoning spotlighting, and per-student progress analytics.
2. **Take-Home Studio (`#/take-home`)** — Self-paced 5-stage study suite hidden on its own route (5-Step Guided Orientation, Endless Fundamentals, 20-Condition Pathology Atlas, Spaced-Repetition MCQ, and a for-fun Speed Blitz Leaderboard).

---

## Live Classroom Teaching Features

- **Instructor Console (`#/instructor`)**
  - Passcode-gated (`EKG101` default; customizable in **Sync & Settings** or via `VITE_INSTRUCTOR_PASSCODE`).
  - **Room Management & QR Join**: Auto-creates a 6-character room code with scannable QR code modal and **Open Student Tab ↗** quick tester.
  - **Live Point & Pin Tools**: Click **🎯 Point Live** to project a pulsing red laser pointer onto every student's ECG in real time, or **🏷️ Pin Label** to drop numbered callouts directly onto the 12-lead trace.
  - **Orientation & Case Pacing**: Broadcast the synced Warm-Up Orientation (`Heart → Waves`, `Unit Circle`, `Lead Regions F/L/R/Septal`) or step through 6 clinical cases (plus any of the 21 conditions via **Custom**): `0. Inspect EKG` → `1. Open Poll` → `2. Reveal & Debrief`.
  - **Live Polls, Talking Points & Reasoning Feed**: Real-time class vote bars, dynamic talking points tailored to distractor votes, anonymized student reasoning feed with **Spotlight on Student Screens**, and **Projector Mode**.
  - **Student Progress & Analytics**: Tracks connected students, accuracy, reasoning notes, and leads zoomed, with one-click **Export CSV** and **Export JSON**.
- **Student Classroom View (`#/` or `#/join/<ROOMCODE>`)**
  - Join via room code or QR scan, follow the instructor screen (including live pointer & pinned labels) or browse freely when enabled, inspect any lead at 2.5× zoom with exam-realistic physical calipers, and submit poll answers + clinical reasoning.

### Multi-Device Live Sync (Optional Firebase Realtime Database)
- **Zero-config Local Multi-Tab Sync**: Works out of the box on a single machine using `BroadcastChannel` + `localStorage` so you can test `#/instructor` and `#/join/<CODE>` side-by-side immediately.
- **Multi-Device Classroom Sync**: Paste a free Firebase Realtime Database config inside **#/instructor → Sync & Settings** (or set `VITE_FIREBASE_*` GitHub Actions secrets using `.env.example` and `database.rules.json`).

---

## Take-Home Studio (`#/take-home`)

1. **Guided 5-Step Orientation**: `Heart → Waves` (synced conduction model), `Signal Direction` (unit circle amplitude lab), `Lead Regions` (`F is for Floor`, `L is for Left`, `R is for Right`, `Middle = Septal Wall`), `Boxes & Physical Calipers` (march-out span with zero spoiler readouts), and `Readiness Quiz`.
2. **Endless Fundamentals**: Procedural drills for Rate, Rhythm, PR Interval, QRS Length, and Cardiac Axis.
3. **Abnormalities Atlas**: 20 representative pathologies with **Regenerate Variation**, **Overlay Normal Sinus Beat**, and pathology-specific heart conduction models.
4. **Spaced-Repetition MCQ**: Leitner 5-box mastery tracker (`localStorage` persisted) with a **Drill Missed** focus filter.
5. **Speed Blitz & Leaderboard**: Isolated for-fun 60-Second Sprint & 10-Case Speedrun modes with benchmark Par scores.

---

## Development

```bash
npm install
npm test
npm run dev
npm run build
```
