"use client";

import { useEffect, useRef } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: Date;
}

interface ChatPanelProps {
  messages: Message[];
  isLoading?: boolean;
}

export function ChatPanel({ messages, isLoading = false }: ChatPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isLoading]);

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
        <span className="text-lg">💬</span>
        <h2 className="font-semibold text-gray-700 dark:text-gray-200">Conversation</h2>
      </div>

      <div ref={containerRef} className="h-96 overflow-y-auto flex flex-col gap-4 pr-1">
        {messages.length === 0 && !isLoading ? (
          <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-500 text-sm">
            Buddy is getting ready to help you...
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-end gap-2 ${
                message.role === "user" ? "flex-row-reverse" : "flex-row"
              }`}
            >
              {/* Avatar */}
              <div
                className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-lg shadow-sm ${
                  message.role === "assistant"
                    ? "bg-amber-100 border-2 border-amber-300 dark:bg-amber-900 dark:border-amber-700"
                    : "bg-green-100 border-2 border-green-300 dark:bg-green-900 dark:border-green-700"
                }`}
              >
                {message.role === "assistant" ? "🐕" : "🧑"}
              </div>

              {/* Bubble */}
              <div className="flex flex-col max-w-sm">
                <span
                  className={`text-xs font-semibold mb-1 ${
                    message.role === "assistant"
                      ? "text-amber-600 dark:text-amber-400 ml-1"
                      : "text-green-600 dark:text-green-400 mr-1 text-right"
                  }`}
                >
                  {message.role === "assistant" ? "Buddy 🐾" : "You"}
                </span>
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                    message.role === "assistant"
                      ? "bg-amber-50 text-gray-800 border border-amber-200 rounded-tl-none dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
                      : "bg-green-500 text-white rounded-tr-none"
                  }`}
                >
                  {message.text}
                </div>
                <span
                  className={`text-xs mt-1 text-gray-400 dark:text-gray-500 ${
                    message.role === "user" ? "text-right" : ""
                  }`}
                >
                  {message.timestamp.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          ))
        )}

        {/* Buddy typing indicator */}
        {isLoading && (
          <div className="flex items-end gap-2">
            <div className="w-9 h-9 rounded-full bg-amber-100 border-2 border-amber-300 dark:bg-amber-900 dark:border-amber-700 flex items-center justify-center text-lg shadow-sm flex-shrink-0">
              🐕
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1 ml-1">
                Buddy 🐾
              </span>
              <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-2xl rounded-tl-none shadow-sm dark:bg-gray-700 dark:border-gray-600">
                <div className="flex space-x-1.5 items-center h-4">
                  <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
                  <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
