"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import type { AgentId } from "@/lib/agents/types";

interface AgentCardProps {
  agentId: AgentId;
  name: string;
  color: string;
  result: string;
  guidance: string;
  characterIndex: number;
}

export default function AgentCard({
  agentId,
  name,
  color,
  result,
  guidance,
  characterIndex,
}: AgentCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext = agentId === "website" ? "html" : "md";
    let content = result;
    // For website agent, extract HTML from code fences if present
    if (agentId === "website") {
      const match = result.match(/```html?\n([\s\S]*?)```/);
      if (match) content = match[1];
    }
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${agentId}-output.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pixel-card overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center gap-4 hover:bg-[var(--pixel-surface)] transition-colors"
      >
        {/* Character avatar */}
        <div
          className="w-10 h-10 border-2 flex items-center justify-center text-lg shrink-0"
          style={{
            borderColor: color,
            backgroundColor: `${color}22`,
          }}
        >
          <img
            src={`/assets/characters/char_${characterIndex}.png`}
            alt={name}
            className="w-8 h-8 object-contain"
            style={{ imageRendering: "pixelated" }}
          />
        </div>

        <div className="flex-1 text-left">
          <h3 className="text-sm font-bold" style={{ color }}>
            {name}
          </h3>
          <p className="text-xs text-gray-400">{guidance}</p>
        </div>

        <span
          className="text-gray-400 text-lg transition-transform"
          style={{ transform: expanded ? "rotate(180deg)" : "none" }}
        >
          &#x25BC;
        </span>
      </button>

      {/* Content */}
      {expanded && (
        <div className="border-t-2 border-[var(--pixel-border)]">
          {/* Action buttons */}
          <div className="flex gap-2 p-3 bg-[var(--pixel-surface)]">
            <button
              onClick={handleCopy}
              className="pixel-btn text-xs !py-1 !px-3"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
            <button
              onClick={handleDownload}
              className="pixel-btn text-xs !py-1 !px-3"
            >
              Download
            </button>
            {agentId === "website" && (
              <button
                onClick={() => {
                  let html = result;
                  const match = result.match(/```html?\n([\s\S]*?)```/);
                  if (match) html = match[1];
                  const win = window.open("", "_blank");
                  if (win) {
                    win.document.write(html);
                    win.document.close();
                  }
                }}
                className="pixel-btn text-xs !py-1 !px-3 !bg-[var(--pixel-accent)] !border-[#3580d4]"
              >
                Preview Website
              </button>
            )}
          </div>

          {/* Markdown content */}
          <div className="p-4 prose prose-invert prose-sm max-w-none overflow-auto max-h-[600px]">
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
