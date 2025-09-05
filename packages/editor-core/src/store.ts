import { create } from 'zustand';
import type { Project } from './models';

export type EditorState = Project;
export type EditorActions = {
  setProject: (p: Partial<Project>) => void;
  bump: () => void;
};

const empty: Project = {
  wordsById: {},
  segmentsById: {},
  speakersById: {},
  topicsById: {},
  wordsByTime: [],
  segmentsByTime: [],
  selection: { wordIds: [], segmentIds: [] },
  version: 0
};

export const useEditorStore = create<EditorState & EditorActions>((set) => ({
  ...empty,
  setProject: (p) => set((s) => ({ ...s, ...p })),
  bump: () => set((s) => ({ ...s, version: s.version + 1 }))
}));