# EKG Systematic Studio — Interactive 12-Lead Active Learning Simulator

An interactive, mathematically synthesized 12-lead ECG/EKG teaching application built for active learning across four progressive stages.

## Features

### Stage 1: Orientation, Signal Vectors & Heart Conduction Model
- **Lead Territory Mnemonics & 12-Lead Guide**:
  - **F is for Floor** (`II, III, aVF`): Inferior wall
  - **L is for Left** (`I, aVL, V5, V6`): Left lateral wall
  - **R is for Right** (`aVR, V1, V2`): Right heart & cavity view
  - **Middle = Septal Wall** (`V3, V4`): Interventricular septal / anterior wall
  - Clickable **All 12 Leads at a Glance** cards with 2.5× magnifying loupe & Normal Sinus overlay.
- **Unit Circle & Signal Propagation Lab**: Interactive frontal-plane vector slider and 360° sweep demonstrating how propagation angle ($\cos \Delta\theta$) controls positive, equiphasic, and negative waveform amplitudes across `I, II, III, aVR, aVL, aVF`.
- **Synchronized ECG Wave ↔ Heart Conduction Model**: Interactive & playable cardiac cycle mapping every wave (`P`, `PR`, `QRS`, `ST`, `T`, `QT`) to its exact cardiac chambers and conduction pathway (`SA node → AV node → Bundle of His → Bundle Branches → Purkinje`).
- **Orientation Active-Recall Quiz**: Embedded MCQ quiz linking highlighted Lead II waves, heart conduction phases, lead mnemonics, and signal vectors.

### Stage 2: Endless Fundamentals Practice
- Procedurally generated strips testing **Rate** (bpm & Brady/Normal/Tachy), **Rhythm** (Regular/Irregular & Sinus/Non-Sinus), **PR Interval**, **QRS Length**, and **Cardiac Axis** (Normal, LAD, RAD, Extreme).
- Interactive draggable **Calipers**, optional baseline wander artifacts, and step-by-step box-counting math + hexaxial compass feedback.

### Stage 3: Representative Abnormalities Atlas (20 Conditions)
- Covers Rate & Rhythm (`Sinus Bradycardia`, `Sinus Tachycardia`, `AFib`, `Atrial Flutter`, `VTach`), P/PR & AV Blocks (`1st-Degree`, `Mobitz I`, `Mobitz II`, `3rd-Degree`, `WPW`), QRS & Conduction (`RBBB`, `LBBB`, `LVH`), ST & Ischemia (`Inferior/Anterior/Lateral STEMI`, `Pericarditis`, `NSTEMI`), and T Wave & QT (`Hyperkalemia`, `Long QT`).
- Live **"Regenerate Variation"** button, **Compare Normal Sinus Beat** zoom overlay, and an anatomical **Cardiac Conduction & Chamber Model** illustrating what is happening inside the heart for each pathology.

### Stage 4: Multiple-Choice Quiz & Spaced-Repetition Mastery
- 5-option **Multiple-Choice Quiz (A–E)** with clinically plausible distractors.
- **Leitner 5-Box Spaced Repetition Engine** (`localStorage` persisted) tracking per-condition `✓ Right / ✗ Wrong` counts, demoting missed items to Box 1 for rapid re-testing with fresh mathematical traces, and offering a **"Drill Missed"** focus filter and **Mastery Tracker** drawer.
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
