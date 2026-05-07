"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { VoiceButton } from "@/components/VoiceButton";
import { ProductCard } from "@/components/ProductCard";
import { DogIntakeForm, DogFormData } from "@/components/DogIntakeForm";
import { useSocket } from "@/hooks/useSocket";
import { useAudioPlayback } from "@/hooks/useAudioPlayback";
import { useDarkMode } from "@/hooks/useDarkMode";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: Date;
}

interface Product {
  name: string;
  description: string;
  url: string;
  category: string;
  protein: string;
}

function buildIntakeMessage(data: DogFormData): string {
  const age = `${data.ageValue} ${data.ageUnit}`;
  const lines: string[] = [
    "[INTAKE_FORM]",
    `Dog Name: ${data.dogName}`,
    `Breed: ${data.breed}`,
    `Age: ${age}`,
  ];
  if (data.size)          lines.push(`Size: ${data.size}`);
  if (data.weight)        lines.push(`Weight: ${data.weight} lbs`);
  if (data.healthConcerns) lines.push(`Health Concerns: ${data.healthConcerns}`);
  if (data.currentFood)  lines.push(`Current Food: ${data.currentFood}`);
  if (data.allergies)    lines.push(`Allergies/Sensitivities: ${data.allergies}`);
  if (data.foodTypes && data.foodTypes.length > 0) lines.push(`Food Preference: ${data.foodTypes.join(", ")}`);
  if (data.ownerName)    lines.push(`Owner: ${data.ownerName}`);
  return lines.join("\n");
}

export default function Home() {
  const { isDark, toggle } = useDarkMode();

  const [dogForm, setDogForm] = useState<DogFormData | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const greetingShownRef = useRef(false);
  const voicePlaceholderIdRef = useRef<string | null>(null);

  const { isConnected, sendText, sendAudio, response, transcription, error, isLoading } = useSocket();
  const { playAudio, stopAudio, isPlaying } = useAudioPlayback();

  useEffect(() => {
    if (error && voicePlaceholderIdRef.current) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === voicePlaceholderIdRef.current
            ? { ...m, text: "🎤 (couldn't hear clearly — please try again)" }
            : m
        )
      );
      voicePlaceholderIdRef.current = null;
    }
  }, [error]);

  useEffect(() => {
    if (!dogForm || !isConnected || greetingShownRef.current) return;
    greetingShownRef.current = true;

    sendText(buildIntakeMessage(dogForm));
  }, [dogForm, isConnected, sendText]);


  useEffect(() => {
    if (!response) return;
    const pendingId = voicePlaceholderIdRef.current;
    const userText = (response as unknown as { user_text?: string }).user_text;
    if (pendingId && userText) {
      voicePlaceholderIdRef.current = null;
      setMessages((prev) =>
        prev.map((m) => (m.id === pendingId ? { ...m, text: userText } : m))
      );
    }
    const assistantMessage: Message = {
      id: Date.now().toString(),
      role: "assistant",
      text: response.text,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, assistantMessage]);
    setProducts(response.products || []);
    if (response.audio_base64) playAudio(response.audio_base64);
  }, [response, playAudio]);

  useEffect(() => {
    if (!transcription) return;
    const id = voicePlaceholderIdRef.current;
    voicePlaceholderIdRef.current = null;
    if (!id) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, text: transcription.text } : m))
    );
  }, [transcription]);

  const handleSendText = () => {
    if (!inputText.trim() || isLoading) return;
    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), role: "user", text: inputText, timestamp: new Date() },
    ]);

    sendText(inputText);
    setInputText("");
  };

  const handleAudioReady = useCallback(
    (audioBytes: Uint8Array) => {
      const placeholderId = Date.now().toString();
      voicePlaceholderIdRef.current = placeholderId;
      setMessages((prev) => [
        ...prev,
        { id: placeholderId, role: "user", text: "🎤 ...", timestamp: new Date() },
      ]);
  
      sendAudio(audioBytes);
    },
    [sendAudio]
  );

  // ── Intake form ───────────────────────────────────────────────────────────
  if (!dogForm) {
    return (
      <DogIntakeForm
        onSubmit={(data) => {
          setDogForm(data);
          greetingShownRef.current = false;
        }}
      />
    );
  }

  // ── Chat UI ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-orange-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex flex-col transition-colors duration-300">

      {/* Header */}
      <header className="bg-gradient-to-r from-green-500 to-green-600 dark:from-green-700 dark:to-green-800 text-white shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🐕</span>
            <div>
              <h1 className="text-2xl font-bold">Freshpet Buddy</h1>
              <p className="text-green-100 text-sm">
                {dogForm.dogName ? `Caring for ${dogForm.dogName} • ${dogForm.breed}` : "Your Dog's Personal Nutrition Doctor"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Dark mode toggle */}
            <button
              onClick={toggle}
              aria-label="Toggle dark mode"
              className="w-9 h-9 rounded-full flex items-center justify-center text-lg bg-white/20 hover:bg-white/30 transition-all"
            >
              {isDark ? "☀️" : "🌙"}
            </button>

            {/* Back to form */}
            <button
              onClick={() => {
                setDogForm(null);
                setMessages([]);
                setProducts([]);
                greetingShownRef.current = false;
              }}
              className="text-green-100 hover:text-white text-sm underline underline-offset-2 transition-colors"
            >
              ← New Dog
            </button>

            {/* Connection status */}
            <div className={`text-sm px-3 py-1 rounded-full ${isConnected ? "bg-green-400 text-white" : "bg-red-400 text-white"}`}>
              {isConnected ? "🟢 Connected" : "🔴 Disconnected"}
            </div>
          </div>
        </div>
      </header>

      {/* Dog info banner */}
      <div className="bg-white dark:bg-gray-800 border-b border-green-100 dark:border-gray-700 shadow-sm transition-colors">
        <div className="max-w-4xl mx-auto px-4 py-2 flex flex-wrap items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
          <span className="font-semibold text-green-700 dark:text-green-400">{dogForm.dogName}</span>
          <span className="text-gray-300 dark:text-gray-600">|</span>
          <span>{dogForm.breed}</span>
          {dogForm.ageValue && (
            <>
              <span className="text-gray-300 dark:text-gray-600">|</span>
              <span>{dogForm.ageValue} {dogForm.ageUnit} old</span>
            </>
          )}
          {dogForm.size && (
            <>
              <span className="text-gray-300 dark:text-gray-600">|</span>
              <span className="capitalize">{dogForm.size}</span>
            </>
          )}
          {dogForm.healthConcerns && (
            <>
              <span className="text-gray-300 dark:text-gray-600">|</span>
              <span className="text-orange-600 dark:text-orange-400 font-medium truncate max-w-xs">
                🩺 {dogForm.healthConcerns.slice(0, 60)}{dogForm.healthConcerns.length > 60 ? "…" : ""}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 flex flex-col gap-6">

        {/* Buddy Video */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 transition-colors flex justify-center">
          <video
            src="/Bichon_Frise_Salesperson_Video_Generated.mp4"
            autoPlay
            muted
            loop
            playsInline
            className="w-full max-w-lg rounded-lg"
          />
        </div>

        {/* Chat Panel */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 transition-colors">
          <ChatPanel messages={messages} isLoading={isLoading} />
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Voice Button + Stop */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 flex justify-center items-center gap-4 transition-colors">
          <VoiceButton onAudioReady={handleAudioReady} disabled={!isConnected} isProcessing={isLoading} />
          {isPlaying && (
            <button
              onClick={stopAudio}
              className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-full transition-colors flex items-center gap-2 shadow-md"
            >
              ⏹ Stop
            </button>
          )}
        </div>

        {/* Text Input */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 transition-colors">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendText()}
              placeholder={`Ask Buddy about ${dogForm.dogName || "your dog"}…`}
              disabled={isLoading || !isConnected}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            />
            <button
              onClick={handleSendText}
              disabled={isLoading || !isConnected || !inputText.trim()}
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        </div>

        {/* Product Recommendations */}
        {products.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 transition-colors">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
              <span>🎁</span> Buddy&apos;s Recommendations for {dogForm.dogName}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((product, index) => (
                <ProductCard key={index} product={product} />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-100 dark:bg-gray-900 text-center py-4 text-gray-600 dark:text-gray-400 text-sm transition-colors">
        <p>🐾 Freshpet Buddy • Personalized Nutrition Doctor for {dogForm.dogName || "Your Dog"}</p>
      </footer>
    </div>
  );
}
