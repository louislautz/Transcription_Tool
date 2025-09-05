

// apps/desktop/src/components/AudioControlBar.tsx
import React from 'react';

export type AudioControlBarProps = {
  isPlaying: boolean;
  canControl: boolean;        // true when waveform is ready
  onTogglePlay: () => void;
  onSkip: (deltaSeconds: number) => void; // +/- seconds
  onPrevSegment: () => void;
  onNextSegment: () => void;
};

/**
 * AudioControlBar
 * Stateless transport controls for the waveform.
 * Parent owns all state and passes callbacks.
 */
export default function AudioControlBar({
  isPlaying,
  canControl,
  onTogglePlay,
  onSkip,
  onPrevSegment,
  onNextSegment,
}: AudioControlBarProps) {
  return (
    <div className="flex items-center gap-2">
      {/* Prev segment (disabled for now) */}
      <button
        className="px-2 py-1 rounded bg-slate-200 text-slate-600 cursor-not-allowed"
        disabled
        title="Previous segment (coming soon)"
        onClick={onPrevSegment}
      >
        ⟨⟨
      </button>

      {/* Rewind 10s */}
      <button
        className="px-3 py-1 rounded bg-slate-700 text-white disabled:opacity-50"
        disabled={!canControl}
        title="Rewind 10s"
        onClick={() => onSkip(-10)}
      >
        −10s
      </button>

      {/* Play/Pause toggle */}
      <button
        className="px-4 py-1 rounded bg-emerald-600 text-white disabled:opacity-50"
        disabled={!canControl}
        onClick={onTogglePlay}
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? 'Pause' : 'Play'}
      </button>

      {/* Forward 10s */}
      <button
        className="px-3 py-1 rounded bg-slate-700 text-white disabled:opacity-50"
        disabled={!canControl}
        title="Forward 10s"
        onClick={() => onSkip(10)}
      >
        +10s
      </button>

      {/* Next segment (disabled for now) */}
      <button
        className="px-2 py-1 rounded bg-slate-200 text-slate-600 cursor-not-allowed"
        disabled
        title="Next segment (coming soon)"
        onClick={onNextSegment}
      >
        ⟩⟩
      </button>
    </div>
  );
}