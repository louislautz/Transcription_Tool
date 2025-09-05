import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { readFile } from '@tauri-apps/plugin-fs';

/**
 * Waveform component (self‑contained)
 * - Owns a single WaveSurfer instance
 * - Uses an internal HTMLMediaElement so Tauri `asset://` URLs work (no fetch)
 * - Reacts to URL changes
 * - Exposes imperative controls to parent via ref
 * - Resizes with a ResizeObserver
 */
export type WaveformHandle = {
  load: (url: string) => void;
  play: () => void;
  pause: () => void;
  stop: () => void;
  setPlayHead: (seconds: number) => void;        // set the playhead position in seconds
  setVolume: (v: number) => void;                // 0..1
  getDuration: () => number;
  // Zoom controls
  zoomIn: (step?: number) => void;               // +px/sec
  zoomOut: (step?: number) => void;              // -px/sec
  setZoom: (pxPerSec: number) => void;           // absolute
  fitToDuration: (containerWidthPx?: number) => void; // px/sec = width / duration
  // Highlight controls (purely visual, not persisted)
  highlightSection: (startSec: number, endSec: number) => void;
  clearHighlight: () => void;
};
export type WaveformHandler = WaveformHandle; // alias for accidental import

type Props = {
  url?: string;
  onReady?: (duration: number) => void;
  onTimeUpdate?: (t: number) => void;
};

const guessMime = (p: string): string => {
  const ext = p.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'mp3': return 'audio/mpeg';
    case 'wav': return 'audio/wav';
    case 'm4a': return 'audio/mp4';
    case 'aac': return 'audio/aac';
    case 'flac': return 'audio/flac';
    case 'ogg': return 'audio/ogg';
    case 'oga': return 'audio/ogg';
    default: return 'audio/*';
  }
};

const Waveform = forwardRef<WaveformHandle, Props>(function Waveform(
  { url, onReady, onTimeUpdate },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const lastLoadedUrlRef = useRef<string | null>(null);
  const resizeObsRef = useRef<ResizeObserver | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const currentPxPerSecRef = useRef<number>(50);
  const highlightRef = useRef<{ start: number; end: number } | null>(null);
  const highlightElRef = useRef<HTMLDivElement | null>(null);

  const onReadyRef = useRef<Props['onReady']>(null);
  const onTimeUpdateRef = useRef<Props['onTimeUpdate']>(null);

  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);
  useEffect(() => { onTimeUpdateRef.current = onTimeUpdate; }, [onTimeUpdate]);

  function updateHighlightOverlay() {
    const el = containerRef.current;
    const overlay = highlightElRef.current;
    const ws = wavesurferRef.current;
    if (!el || !overlay || !ws) return;
    const range = highlightRef.current;
    if (!range) {
      overlay.style.display = 'none';
      return;
    }
    const dur = ws.getDuration();
    if (!dur || dur <= 0) { overlay.style.display = 'none'; return; }
    const start = Math.max(0, Math.min(dur, range.start));
    const end = Math.max(start, Math.min(dur, range.end));
    const leftPct = (start / dur) * 100;
    const widthPct = ((end - start) / dur) * 100;
    overlay.style.display = 'block';
    overlay.style.left = leftPct + '%';
    overlay.style.width = widthPct + '%';
  }

  // Create / destroy instance once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    console.log('[WaveSurfer] create');
    const ws = WaveSurfer.create({
      container: el,
      height: 96,
      waveColor: '#94a3b8',
      progressColor: '#0ea5e9',
      cursorColor: '#f59e0b',
      minPxPerSec: 50,
    });
    wavesurferRef.current = ws;
    currentPxPerSecRef.current = 50;

    ws.on('ready', () => {
      const d = ws.getDuration();
      console.log('[WaveSurfer] ready duration', d);
      onReadyRef.current?.(d);
    });
    ws.on('timeupdate', (t: number) => { onTimeUpdateRef.current?.(t); });
    ws.on('error', (e: unknown) => console.error('[WaveSurfer] error', e));

    // Keep canvas in sync with container size
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => {
        const h = Math.max(64, el.clientHeight || 96);
        ws.setOptions({ height: h });
      });
      ro.observe(el);
      resizeObsRef.current = ro;
      updateHighlightOverlay();
    }

    return () => {
      console.log('[WaveSurfer] destroy');
      resizeObsRef.current?.disconnect();
      resizeObsRef.current = null;
      ws.destroy();
      wavesurferRef.current = null;
      lastLoadedUrlRef.current = null;
      if (objectUrlRef.current) { URL.revokeObjectURL(objectUrlRef.current); objectUrlRef.current = null; }
    };
  }, []);

  // Load when URL changes (via HTMLMediaElement to support tauri asset:// scheme)
  useEffect(() => {
    const ws = wavesurferRef.current;
    if (!ws || !url) return;
    if (lastLoadedUrlRef.current === url) return; // avoid duplicate loads

    const isBlobOrHttp = url.startsWith('blob:') || url.startsWith('http');
    const isFilePath = url.startsWith('/') || url.startsWith('file:');

    const loadIntoWavesurfer = (src: string) => {
      console.log('[WaveSurfer] load', src);
      lastLoadedUrlRef.current = url;
      (ws as any).load(src);
      updateHighlightOverlay();
    };

    const doLoad = async () => {
      try {
        if (isBlobOrHttp) {
          loadIntoWavesurfer(url);
          return;
        }
        if (isFilePath) {
          // Read bytes from filesystem and create a blob URL (works in Tauri)
          const bytes = await readFile(url);
          const mime = guessMime(url);
          const blob = new Blob([bytes], { type: mime });
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          const objUrl = URL.createObjectURL(blob);
          objectUrlRef.current = objUrl;
          loadIntoWavesurfer(objUrl);
          return;
        }
        // Fallback: try as-is
        loadIntoWavesurfer(url);
      } catch (e) {
        console.error('[WaveSurfer] failed to load', url, e);
      }
    };

    void doLoad();
  }, [url]);

  // Expose imperative API
  useImperativeHandle(ref, () => ({
    load: async (u: string) => {
      const ws = wavesurferRef.current;
      if (!ws) return;
      const isBlobOrHttp = u.startsWith('blob:') || u.startsWith('http');
      const isFilePath = u.startsWith('/') || u.startsWith('file:');
      try {
        if (isBlobOrHttp) {
          lastLoadedUrlRef.current = u;
          (ws as any).load(u);
          return;
        }
        if (isFilePath) {
          const bytes = await readFile(u);
          const mime = guessMime(u);
          const blob = new Blob([bytes], { type: mime });
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          const objUrl = URL.createObjectURL(blob);
          objectUrlRef.current = objUrl;
          lastLoadedUrlRef.current = u;
          (ws as any).load(objUrl);
          return;
        }
        lastLoadedUrlRef.current = u;
        (ws as any).load(u);
      } catch (e) {
        console.error('[WaveSurfer] failed to load (imperative)', u, e);
      }
    },
    play: () => wavesurferRef.current?.play(),
    pause: () => wavesurferRef.current?.pause(),
    stop: () => wavesurferRef.current?.stop(),
    setPlayHead: (seconds: number) => {
      const ws = wavesurferRef.current; if (!ws) return;
      const dur = ws.getDuration();
      if (!dur || dur <= 0) return;
      ws.seekTo(Math.max(0, Math.min(1, seconds / dur)));
    },
    setVolume: (v: number) => wavesurferRef.current?.setVolume(Math.max(0, Math.min(1, v))),
    getDuration: () => wavesurferRef.current?.getDuration() ?? 0,
    zoomIn: (step = 20) => {
      const ws = wavesurferRef.current; if (!ws) return;
      const next = Math.max(1, currentPxPerSecRef.current + step);
      currentPxPerSecRef.current = next;
      ws.setOptions({ minPxPerSec: next });
      updateHighlightOverlay();
    },
    zoomOut: (step = 20) => {
      const ws = wavesurferRef.current; if (!ws) return;
      const next = Math.max(1, currentPxPerSecRef.current - step);
      currentPxPerSecRef.current = next;
      ws.setOptions({ minPxPerSec: next });
      updateHighlightOverlay();
    },
    setZoom: (pxPerSec: number) => {
      const ws = wavesurferRef.current; if (!ws) return;
      const next = Math.max(1, pxPerSec | 0);
      currentPxPerSecRef.current = next;
      ws.setOptions({ minPxPerSec: next });
      updateHighlightOverlay();
    },
    fitToDuration: (containerWidthPx?: number) => {
      const ws = wavesurferRef.current; const el = containerRef.current; if (!ws || !el) return;
      const width = containerWidthPx ?? (el.clientWidth || 1);
      const dur = ws.getDuration(); if (!dur || dur <= 0) return;
      const pxPerSec = Math.max(1, Math.round(width / dur));
      currentPxPerSecRef.current = pxPerSec;
      ws.setOptions({ minPxPerSec: pxPerSec });
      updateHighlightOverlay();
    },
    highlightSection: (startSec: number, endSec: number) => {
      highlightRef.current = { start: startSec, end: endSec };
      updateHighlightOverlay();
    },
    clearHighlight: () => {
      highlightRef.current = null;
      updateHighlightOverlay();
    },
  }));

  return (
    <div
      ref={containerRef}
      className="w-full h-24 relative overflow-hidden"
      style={{ pointerEvents: 'auto' }}
    >
      {/* Selection/Highlight overlay (purely visual) */}
      <div
        ref={highlightElRef}
        className="absolute top-0 bottom-0 bg-emerald-400/20 border-x border-emerald-500/60"
        style={{ display: 'none', left: 0, width: 0, pointerEvents: 'none' }}
      />
    </div>
  );
});

export default Waveform;