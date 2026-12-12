# EKG Systematic Studio — Interactive 12-Lead Active Learning Simulator

An interactive, mathematically synthesized 12-lead ECG/EKG active-learning studio featuring a 5-step guided orientation, endless mathematical fundamentals drills, a 20-condition pathology atlas with cardiac conduction models, a Leitner spaced-repetition MCQ quiz, and a separate for-fun Speed Blitz & Leaderboard.

## Features

### Stage 1: Guided 5-Step Orientation
1. **Heart → Waves**: Synchronized **Cardiac Conduction & Chamber Model** (`SA Node → AV Node → Bundle of His → Bundle Branches → Purkinje`) paired with a playable Lead II cycle (`P`, `PR`, `QRS`, `ST`, `T`, `QT`) and inline checkpoint.
2. **Signal Direction (Unit Circle Lab)**: Interactive frontal-plane vector slider and 360° sweep showing how propagation direction ($\cos \Delta\theta$) controls upward, equiphasic, and downward amplitudes across `I, II, III, aVR, aVL, aVF`.
3. **Lead Regions (4 Memory Anchors)**:
   - **F is for Floor** (`II, III, aVF`): Inferior wall
   - **L is for Left** (`I, aVL, V5, V6`): Left lateral wall
   - **R is for Right** (`aVR, V1, V2`): Right heart & right chest
   - **Middle = Septal Wall** (`V3, V4`): Interventricular septal / anterior wall
   - Plus optional **All 12 Leads at a Glance** cards with 2.5× magnifying loupe.
4. **Boxes & Physical Calipers**: Exam-realistic draggable calipers (**A** and **B** legs + march-out shaded middle band, with zero auto-calculated numeric values) so students practice counting 40 ms small boxes and 200 ms large boxes themselves.
5. **Readiness Quiz**: Active-recall MCQ linking Lead II waves, heart conduction phases, lead mnemonics, and unit-circle deflections.

### Stage 2: Endless Fundamentals Practice
- Procedurally generated strips testing **Rate** (bpm & Brady/Normal/Tachy), **Rhythm** (Regular/Irregular & Sinus/Non-Sinus), **PR Interval**, **QRS Length**, and **Cardiac Axis** (Normal, LAD, RAD, Extreme) with exam-realistic physical calipers, optional baseline wander, and step-by-step box-counting math + hexaxial compass feedback.

### Stage 3: Representative Abnormalities Atlas (20 Conditions)
- Covers Rate & Rhythm (`Sinus Bradycardia`, `Sinus Tachycardia`, `AFib`, `Atrial Flutter`, `VTach`), P/PR & AV Blocks (`1st-Degree`, `Mobitz I`, `Mobitz II`, `3rd-Degree`, `WPW`), QRS & Conduction (`RBBB`, `LBBB`, `LVH`), ST & Ischemia (`Inferior/Anterior/Lateral STEMI`, `Pericarditis`, `NSTEMI`), and T Wave & QT (`Hyperkalemia`, `Long QT`).
- Live **"Regenerate Variation"** button, **Overlay Normal Sinus Beat** zoom comparison, and pathology-specific heart conduction diagrams.

### Stage 4: Spaced-Repetition MCQ
- 5-option **Multiple-Choice Quiz (A–E)** with clinically confusable distractors.
- **Leitner 5-Box Spaced Repetition** (`localStorage` persisted) tracking per-condition `✓ Right / ✗ Wrong` counts, demoting missed diagnoses to Box 1 for rapid re-testing with fresh mathematical traces, plus a **"Drill Missed"** filter and **Mastery Tracker** drawer.

### Stage 5: Speed Blitz & Leaderboard (For-Fun Arcade Mode)
- Completely isolated from Stage 4 Spaced Repetition stats.
- **60-Second Sprint** and **10-Case Speedrun** modes with accuracy-first + speed + streak scoring, keyboard shortcuts (`A–D` / `1–4`), and a persistent **Leaderboard** with benchmark Par targets (`Attending Par`, `Resident Par`, `MS3 Par`).
- Full **Light Mode / Dark Mode** UI toggle plus **Pink Graph Paper / ICU Monitor** ECG display toggle.

## Mathematical ECG Engine
All 12 leads are synthesized at `500 Hz` using a 2D frontal-plane electrical dipole projected via Einthoven's Law ($I + III = II$) and Goldberger augmented equations alongside anatomically weighted precordial leads (`V1–V6`).

## Development

```bash
npm install
npm test
npm run dev
npm run build
```
