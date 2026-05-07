"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import io, { Socket } from "socket.io-client";

interface Product {
  name: string;
  description: string;
  url: string;
  category: string;
  protein: string;
}

interface AgentResponse {
  text: string;
  products: Product[];
  audio_base64?: string;
}

// Wrap with a sequence number so the useEffect in page.tsx fires
// even when the user says the exact same phrase twice in a row.
interface TranscriptionEvent {
  text: string;
  seq: number;
}

interface UseSocketReturn {
  isConnected: boolean;
  sendText: (text: string) => void;
  sendAudio: (audioBytes: Uint8Array) => void;
  response: AgentResponse | null;
  transcription: TranscriptionEvent | null;
  error: string | null;
  isLoading: boolean;
}

export function useSocket(
  serverUrl: string = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000"
): UseSocketReturn {
  const socketRef  = useRef<Socket | null>(null);
  const seqRef     = useRef(0);

  const [isConnected,   setIsConnected]   = useState(false);
  const [response,      setResponse]      = useState<AgentResponse | null>(null);
  const [transcription, setTranscription] = useState<TranscriptionEvent | null>(null);
  const [error,         setError]         = useState<string | null>(null);
  const [isLoading,     setIsLoading]     = useState(false);

  useEffect(() => {
    if (socketRef.current?.connected) return;

    const socket = io(serverUrl, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socket.on("connect", () => {
      console.log("Connected to server");
      setIsConnected(true);
      setError(null);
    });

    socket.on("disconnect", () => {
      console.log("Disconnected from server");
      setIsConnected(false);
    });

    socket.on("agent_response", (data: AgentResponse) => {
      console.log("Agent response received");
      setResponse(data);
      setIsLoading(false);
    });

    socket.on("transcription", (data: { text: string }) => {
      console.log("Transcription:", data.text);
      // Increment seq every time — guarantees a new object reference
      // and forces the dependent useEffect to re-run even for repeated phrases.
      seqRef.current += 1;
      setTranscription({ text: data.text, seq: seqRef.current });
    });

    socket.on("error", (data: { message: string }) => {
      console.error("Socket error:", data.message);
      setError(data.message);
      setIsLoading(false);
    });

    socket.on("connection_response", (data: { status: string }) => {
      console.log("Connection response:", data.status);
    });

    socketRef.current = socket;
    return () => { socket.disconnect(); };
  }, [serverUrl]);

  const sendText = useCallback((text: string) => {
    if (socketRef.current?.connected) {
      setIsLoading(true);
      setError(null);
      socketRef.current.emit("text_message", { text });
    } else {
      setError("Not connected to server");
    }
  }, []);

  const sendAudio = useCallback((audioBytes: Uint8Array) => {
    if (socketRef.current?.connected) {
      setIsLoading(true);
      setError(null);
      socketRef.current.emit("audio_data", Buffer.from(audioBytes));
    } else {
      setError("Not connected to server");
    }
  }, []);

  return { isConnected, sendText, sendAudio, response, transcription, error, isLoading };
}
