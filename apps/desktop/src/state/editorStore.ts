import { create } from 'zustand';

export type Highlight = { start: number; end: number } | null;

export type EditorState = {
  // transport
  duration: number | null;
  currentTime: number;
  isPlaying: boolean;

  // view
  pxPerSec: number;
  highlight: Highlight;

  // actions (MVP: call these directly from UI)
  setDuration: (d: number) => void;
  setCurrentTime: (t: number) => void;
  play: () => void;
  pause: () => void;
  setPxPerSec: (v: number) => void;
  setHighlight: (h: Highlight) => void;
};

export const useEditorStore = create<EditorState>()((set) => ({
  duration: null,
  currentTime: 0,
  isPlaying: false,
  pxPerSec: 50,
  highlight: null,

  setDuration: (d) => set({ duration: d }),
  setCurrentTime: (t) => set({ currentTime: t }),
  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  setPxPerSec: (v) => set({ pxPerSec: Math.max(1, v) }),
  setHighlight: (h) => set({ highlight: h }),
}));