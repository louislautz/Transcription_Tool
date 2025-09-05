/**
 * App.tsx
 * --------
 * Minimal shell for the MVP:
 *  - Lets the user pick an audio file via Tauri's dialog plugin
 *  - Passes the raw filesystem path to <Waveform />, which handles blobifying/decoding internally
 *  - Shows simple playback controls (Play/Pause) and a duration label when ready
 */

import { useRef, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import Waveform, { type WaveformHandle } from "./components/Waveform";
import AudioControlBar from "./components/AudioControlBar";
import { useEditorStore, type EditorState } from "./state/editorStore";
import { useWireWaveform } from "./effects/useWireWaveform";

export default function App() {
  const waveformRef = useRef<WaveformHandle | null>(null);
  const [audioPath, setAudioPath] = useState<string | null>(null);
  useWireWaveform(waveformRef as React.RefObject<WaveformHandle>);

  const duration = useEditorStore((s: EditorState) => s.duration);
  const isPlaying = useEditorStore((s: EditorState) => s.isPlaying);
  const currentTime = useEditorStore((s: EditorState) => s.currentTime);
  const play = useEditorStore((s: EditorState) => s.play);
  const pause = useEditorStore((s: EditorState) => s.pause);
  const setDuration = useEditorStore((s: EditorState) => s.setDuration);
  const setCurrentTime = useEditorStore((s: EditorState) => s.setCurrentTime);

  // Desktop-only (Tauri v2) file picker. We pass the raw path to Waveform; no convertFileSrc is needed.
  async function chooseAudio() {
    console.log('[Import Audio] click');
    try {
      const result = await open({
        multiple: false,
        filters: [{ name: 'Audio', extensions: ['wav', 'mp3', 'm4a', 'flac', 'ogg'] }],
      });
      const path = Array.isArray(result) ? result[0] : result;
      if (typeof path === 'string') {
        setAudioPath(path);
        console.log('[Import Audio] selected:', path);
      } else {
        console.log('[Import Audio] canceled');
      }
    } catch (err) {
      console.error('[Import Audio] failed:', err);
    }
  }

  function togglePlay() {
    if (!duration) return;
    isPlaying ? pause() : play();
  }

  function skipSeconds(delta: number) {
    if (duration == null) return;
    const next = Math.max(0, Math.min(duration, currentTime + delta));
    setCurrentTime(next); // waveform will move via useWireWaveform
  }

  // Placeholder handlers (disabled in UI for now)
  function prevSegment() {}
  function nextSegment() {}

  // `audioUrl` is a *source string* for the waveform component. In desktop mode this is a raw file path.
  const audioUrl = audioPath ?? undefined;
  if (audioPath) console.log('[Audio URL] raw path -> Waveform will read & blobify', audioUrl);

  return (
    <div className="h-screen w-screen flex flex-col">
      <div className="p-3 flex gap-2 border-b bg-white sticky top-0 z-50">
        <button className="px-3 py-1 rounded bg-slate-800 text-white" onClick={chooseAudio}>
          Import Audio
        </button>
        <AudioControlBar
          isPlaying={isPlaying}
          canControl={duration !== null}
          onTogglePlay={togglePlay}
          onSkip={skipSeconds}
          onPrevSegment={prevSegment}
          onNextSegment={nextSegment}
        />
        {duration !== null && (
          <span className="ml-4 text-slate-600">Duration: {duration.toFixed(1)}s</span>
        )}
      </div>

      <div className="p-4 relative z-0">
        {/* Waveform renders the peaks and owns playback. onReady(duration) enables the buttons. */}
        <Waveform
          ref={waveformRef}
          url={audioUrl}
          onReady={(d) => { setDuration(d); setCurrentTime(0); }}
          onTimeUpdate={(t) => setCurrentTime(t)}
        />
      </div>
    </div>
  );
}