"use client";

import ChatWindow from "@/components/chat/ChatWindow";

export default function Home() {
  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">&#x1f4e6;</span>
          <h1 className="text-lg text-[var(--pixel-accent)]">
            Nonprofit in a Box
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="inline-block w-2 h-2 rounded-full bg-[var(--pixel-accent-green)]" />
          Step 1: Define Your Mission
        </div>
      </header>

      {/* Chat */}
      <main className="flex-1 overflow-hidden">
        <div className="h-full max-w-4xl w-full mx-auto">
          <ChatWindow />
        </div>
      </main>
    </div>
  );
}
