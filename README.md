# Transcript Editor — Development Plan (Vertical Slices)

This document describes the incremental development path for building the Transcript Editor.  
Each slice is self‑contained, teaches you new parts of the stack, and ends with clear acceptance tests.

---

## Slice 1 — Audio + Waveform

**Goal:** Load audio and display a simple waveform with play/pause controls.

- [ ] Set up Tauri + React + TypeScript repo with pnpm/yarn workspaces.
- [ ] Install Tailwind, Zustand (or Redux Toolkit), ESLint/Prettier.
- [ ] Import an audio file via file dialog.
- [ ] Render waveform using Wavesurfer.js (MVP). Later replace with Canvas + peaks worker.
- [ ] Add Play/Pause button and show playhead moving across waveform.

**Acceptance Tests:**

- Audio can be loaded and played back.
- Playhead moves in sync with audio.
- Waveform is visible for at least a 5‑minute file.

---

## Slice 2 — Transcript List + Topics

**Goal:** Load transcript data and render it as a list view, color‑coded by topic.

- [ ] Parse `words.ndjson` and `turns.json` into normalized state (words, segments, speakers, topics).
- [ ] Render a simple list of segments: `[Speaker] [Topic] [Text]`.
- [ ] Color segments by topic (use topic color palette).
- [ ] Highlight currently playing segment based on playhead.

**Acceptance Tests:**

- Segments render in chronological order with speaker + text.
- Topics are displayed with correct colors.
- Playhead movement highlights the correct segment in the list.

---

## Slice 3 — Timeline Lanes

**Goal:** Render speaker lanes in a timeline view, synced with audio.

- [ ] Implement CanvasStage component with time↔px mapping.
- [ ] Draw waveform strip (reuse Slice 1 waveform or Canvas peaks).
- [ ] Draw speaker lanes with colored segment bars (from Slice 2 data).
- [ ] Draw playhead moving across lanes in sync with audio.
- [ ] Add horizontal scroll + zoom with mouse/trackpad.

**Acceptance Tests:**

- Speaker lanes display segments in the correct time positions.
- Playhead moves smoothly in sync with audio.
- User can scroll/zoom horizontally and the timeline redraws correctly.

---

## Next Steps (after Slice 3)

- Slice 4: Editing interactions (select, drag, resize, undo/redo).
- Slice 5: Topic Rail + semantic orientation (zoomed‑out view).
