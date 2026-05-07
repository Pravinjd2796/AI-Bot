"use client";

import { useRef, useState, useCallback } from "react";

interface UseAudioPlaybackReturn {
  playAudio: (audioBase64: string) => void;
  stopAudio: () => void;
  amplitude: number;
  isPlaying: boolean;
  error: string | null;
}

export function useAudioPlayback(): UseAudioPlaybackReturn {
  const ctxRef      = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef   = useRef<AudioBufferSourceNode | null>(null);
  const playingRef  = useRef(false);   // ref so the RAF loop sees live value
  const queueRef    = useRef<string[]>([]);

  const [amplitude, setAmplitude] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  /** Create AudioContext lazily — must happen inside a user-gesture handler. */
  const ensureCtx = (): AudioContext => {
    if (!ctxRef.current) {
      const ctx = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.connect(ctx.destination);
      ctxRef.current  = ctx;
      analyserRef.current = analyser;
    }
    return ctxRef.current;
  };

  // Forward declaration — playNext references playFromBase64, which references playNext.
  const playFromBase64Ref = useRef<((audioBase64: string) => Promise<void>) | undefined>(undefined);

  const playNext = useCallback(() => {
    if (queueRef.current.length === 0) return;
    const next = queueRef.current.shift()!;
    playFromBase64Ref.current?.(next);
  }, []);

  const playFromBase64 = useCallback(async (audioBase64: string) => {
    try {
      const ctx = ensureCtx();

      // Browsers suspend AudioContext until a user gesture — resume every time.
      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      setError(null);
      setIsPlaying(true);
      playingRef.current = true;

      // base64 → ArrayBuffer
      const binary = atob(audioBase64);
      const bytes  = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

      // Decode MP3 produced by edge-tts
      const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));

      const source = ctx.createBufferSource();
      sourceRef.current = source;
      source.buffer = audioBuffer;
      source.connect(analyserRef.current!);

      source.onended = () => {
        playingRef.current = false;
        setAmplitude(0);
        // Play next queued item, or mark idle if queue is empty
        if (queueRef.current.length > 0) {
          playNext();
        } else {
          setIsPlaying(false);
        }
      };

      source.start(0);

      // Amplitude polling — drives the dog avatar mouth animation
      const poll = () => {
        if (!playingRef.current || !analyserRef.current) return;
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length / 255;
        setAmplitude(avg);
        requestAnimationFrame(poll);
      };
      requestAnimationFrame(poll);

    } catch (err) {
      const msg = err instanceof Error ? err.message : "Playback error";
      console.error("Audio playback error:", msg);
      setError(msg);
      playingRef.current = false;
      // Still try to play next even if this one failed
      if (queueRef.current.length > 0) {
        playNext();
      } else {
        setIsPlaying(false);
      }
    }
  }, [playNext]);

  // Keep ref in sync so playNext can call it
  playFromBase64Ref.current = playFromBase64;

  const stopAudio = useCallback(() => {
    queueRef.current = [];
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch (_) { /* already stopped */ }
      sourceRef.current = null;
    }
    playingRef.current = false;
    setAmplitude(0);
    setIsPlaying(false);
  }, []);

  /** Public API — queues audio if something is already playing. */
  const playAudio = useCallback((audioBase64: string) => {
    if (playingRef.current) {
      queueRef.current.push(audioBase64);
    } else {
      playFromBase64(audioBase64);
    }
  }, [playFromBase64]);

  return { playAudio, stopAudio, amplitude, isPlaying, error };
}
