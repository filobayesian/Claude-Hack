"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import MessageBubble from "./MessageBubble";

export default function ChatWindow() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [streamingContent, setStreamingContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { chatHistory, addChatMessage, setMission, lockMission, missionLocked } =
    useAppStore();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, streamingContent]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [input]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    addChatMessage({ role: "user", content: userMessage });
    setIsLoading(true);
    setStreamingContent("");

    try {
      const messages = [
        ...chatHistory.map((m) => ({ role: m.role, content: m.content })),
        { role: "user" as const, content: userMessage },
      ];

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
      });

      if (!res.ok) throw new Error("Chat request failed");

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        fullContent += chunk;
        setStreamingContent(fullContent);
      }

      addChatMessage({ role: "assistant", content: fullContent });
      setStreamingContent("");
    } catch (error) {
      console.error("Chat error:", error);
      addChatMessage({
        role: "assistant",
        content: "Sorry, I encountered an error. Please try again.",
      });
      setStreamingContent("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleLockMission = () => {
    // Use the full chat as context for the mission
    const missionText = chatHistory
      .map((m) => `${m.role === "user" ? "Founder" : "Advisor"}: ${m.content}`)
      .join("\n\n");
    setMission(missionText);
    lockMission();
    router.push("/workshop");
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {chatHistory.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-6 opacity-80">
            <div className="text-4xl">&#x1f3e0;</div>
            <h2 className="text-xl text-[var(--pixel-accent)]">
              Welcome to Nonprofit in a Box
            </h2>
            <p className="max-w-md text-sm text-gray-400 leading-relaxed">
              Tell me about the nonprofit you want to create. Who do you want to
              help? What change do you want to see in the world?
            </p>
            <p className="text-xs text-gray-500">
              I&apos;ll help you refine your mission, then our agents will build
              everything you need to get started.
            </p>
          </div>
        )}

        {chatHistory.map((msg, i) => (
          <MessageBubble key={i} role={msg.role} content={msg.content} />
        ))}

        {streamingContent && (
          <MessageBubble
            role="assistant"
            content={streamingContent}
            isStreaming={true}
          />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Lock Mission Button */}
      {chatHistory.length >= 4 && !missionLocked && (
        <div className="flex justify-center px-4 py-2">
          <button
            onClick={handleLockMission}
            className="pixel-btn !bg-[var(--pixel-accent-green)] !border-[#38b566] text-black font-bold text-sm"
          >
            Mission Locked &mdash; Start Building &rarr;
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="border-t-2 border-[var(--pixel-border)] p-4 bg-[var(--pixel-bg)]">
        <div className="flex gap-2 items-end max-w-3xl mx-auto">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your nonprofit idea..."
            disabled={isLoading || missionLocked}
            rows={1}
            className="flex-1 resize-none bg-[var(--pixel-surface)] border-2 border-[var(--pixel-border)] p-3 text-sm text-[var(--foreground)] placeholder-gray-500 focus:outline-none focus:border-[var(--pixel-accent)] disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim() || missionLocked}
            className="pixel-btn !py-3 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoading ? "..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}
