import { useEffect } from 'react';
import { useEditorStore } from '../state/editorStore';
import type { WaveformHandle } from '../components/Waveform';

export function useWireWaveform(ref: React.RefObject<WaveformHandle>) {
  const isPlaying = useEditorStore(s => s.isPlaying);
  const playhead  = useEditorStore(s => s.currentTime);
  const pxPerSec  = useEditorStore(s => s.pxPerSec);
  const hl        = useEditorStore(s => s.highlight);

  useEffect(() => {
    if (!ref.current) return;
    isPlaying ? ref.current.play() : ref.current.pause();
  }, [isPlaying, ref]);

  useEffect(() => {
    ref.current?.setPlayHead(playhead);
  }, [playhead, ref]);

  useEffect(() => {
    ref.current?.setZoom(pxPerSec);
  }, [pxPerSec, ref]);

  useEffect(() => {
    if (!ref.current) return;
    if (hl) ref.current.highlightSection(hl.start, hl.end);
    else ref.current.clearHighlight();
  }, [hl, ref]);
}