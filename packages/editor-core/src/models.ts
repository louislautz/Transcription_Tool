export type Sample = number;

export type Word = {
  id: string;
  start: Sample;
  end: Sample;
  text: string;
  conf?: number;
  segmentId?: string;
};

export type Segment = {
  id: string;
  start: Sample;
  end: Sample;
  speakerId: string;
  wordIds: string[];
  topicId?: string;
  textCache?: string;
};

export type Speaker = { id: string; label?: string; color?: string };

export type Topic = { id: string; name: string; color: string; icon?: string; parentId?: string };

export type Project = {
  audio?: { url: string; sampleRate: number; durationSamples: Sample };
  wordsById: Record<string, Word>;
  segmentsById: Record<string, Segment>;
  speakersById: Record<string, Speaker>;
  topicsById: Record<string, Topic>;
  wordsByTime: string[];
  segmentsByTime: string[];
  selection: { wordIds: string[]; segmentIds: string[] };
  version: number;
};