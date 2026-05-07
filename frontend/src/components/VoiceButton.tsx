"use client";

import { useRef, useState, useEffect, useCallback } from "react";

interface VoiceButtonProps {
  onAudioReady: (audioBytes: Uint8Array) => void;
  disabled?: boolean;
  isProcessing?: boolean;
}

export function VoiceButton({ onAudioReady, disabled = false, isProcessing = false }: VoiceButtonProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const onAudioReadyRef = useRef(onAudioReady);
  const [isRecording, setIsRecording] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { onAudioReadyRef.current = onAudioReady; }, [onAudioReady]);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => { audioChunksRef.current.push(e.data); };
        recorder.onstop = async () => {
          const blob = new Blob(audioChunksRef.current);
          audioChunksRef.current = [];
          const buf = await blob.arrayBuffer();
          onAudioReadyRef.current(new Uint8Array(buf));
        };
        mediaRecorderRef.current = recorder;
        setIsReady(true);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Mic access denied");
      }
    };
    init();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  const startRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "recording" && !isProcessing && !disabled) {
      audioChunksRef.current = [];
      rec.start();
      setIsRecording(true);
      setError(null);
    }
  }, [isProcessing, disabled]);

  const stopRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === "recording") {
      rec.stop();
      setIsRecording(false);
    }
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.code !== "Space" || isProcessing || disabled) return;
      e.preventDefault();
      startRecording();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      stopRecording();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [startRecording, stopRecording, isProcessing, disabled]);

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        onMouseDown={startRecording}
        onMouseUp={stopRecording}
        onTouchStart={startRecording}
        onTouchEnd={stopRecording}
        disabled={disabled || isProcessing || !isReady}
        className={`relative w-24 h-24 rounded-full font-bold text-white text-lg transition-all ${
          isRecording
            ? "bg-red-500 shadow-lg shadow-red-500/50 scale-110"
            : "bg-green-500 hover:bg-green-600 shadow-lg"
        } ${disabled || isProcessing || !isReady ? "opacity-50 cursor-not-allowed" : "cursor-pointer active:scale-95"}`}
      >
        {isProcessing ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <span className="text-2xl">{isRecording ? "🔴" : "🎤"}</span>
            <div className="text-xs mt-1">{isRecording ? "Release" : "Hold"}</div>
          </>
        )}
        {isRecording && (
          <>
            <div className="absolute inset-0 rounded-full border-4 border-red-400 animate-pulse" />
            <div className="absolute inset-2 rounded-full border-2 border-red-300 animate-ping" />
          </>
        )}
      </button>

      <div className="text-center text-sm">
        {isRecording  && <p className="text-red-500 font-medium">🎙️ Recording — release when done</p>}
        {isProcessing && <p className="text-amber-500">⏳ Buddy is listening...</p>}
        {error        && <p className="text-red-500 text-xs">{error}</p>}
        {!isRecording && !isProcessing && !error && (
          <p className="text-xs text-gray-400 dark:text-gray-500">Hold button or press SPACEBAR to talk</p>
        )}
      </div>
    </div>
  );
}
