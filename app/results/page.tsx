"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import AgentCard from "@/components/results/AgentCard";
import { useAppStore } from "@/lib/store";
import { AGENT_META } from "@/lib/agents/types";
import type { AgentId } from "@/lib/agents/types";

const AGENT_GUIDANCE: Record<AgentId, string> = {
  registration:
    "Follow this step-by-step guide to register your nonprofit in the recommended jurisdiction.",
  trustees:
    "Use these profiles to recruit trustees and volunteers. Post the LinkedIn-ready descriptions to find candidates.",
  "charitable-objects":
    "This legal document defines your nonprofit's purpose. Have a charity lawyer review it before filing.",
  fundraising:
    "Your fundraising roadmap with specific grants to apply for and tools to use.",
  brand:
    "Your complete brand identity guide. Share with designers to create visual assets.",
  website:
    "A ready-to-deploy landing page. Download the HTML and host it anywhere.",
};

export default function ResultsPage() {
  const router = useRouter();
  const { missionLocked, agentResults, pipelineStatus } = useAppStore();

  useEffect(() => {
    if (!missionLocked) {
      router.push("/");
    }
  }, [missionLocked, router]);

  const agentIds = Object.keys(AGENT_META) as AgentId[];
  const completedAgents = agentIds.filter((id) => agentResults[id]);

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">&#x1f381;</span>
          <h1 className="text-lg text-[var(--pixel-accent)]">
            Your Nonprofit Kit
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/workshop")}
            className="pixel-btn text-xs !py-1"
          >
            &larr; Back to Workshop
          </button>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="inline-block w-2 h-2 rounded-full bg-[var(--pixel-accent-green)]" />
            Step 3: Your Deliverables
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          {/* Intro */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 text-center"
          >
            <h2 className="text-2xl text-[var(--pixel-accent-green)] mb-2">
              Your nonprofit toolkit is ready!
            </h2>
            <p className="text-sm text-gray-400">
              {completedAgents.length} of {agentIds.length} deliverables
              completed. Click each card to expand and review.
            </p>
          </motion.div>

          {/* Agent Cards */}
          <div className="space-y-4">
            {agentIds.map((id, i) => {
              const meta = AGENT_META[id];
              const result = agentResults[id];
              if (!result) return null;

              return (
                <motion.div
                  key={id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <AgentCard
                    agentId={id}
                    name={meta.name}
                    color={meta.color}
                    result={result}
                    guidance={AGENT_GUIDANCE[id]}
                    characterIndex={meta.characterIndex}
                  />
                </motion.div>
              );
            })}
          </div>

          {/* Still loading? */}
          {pipelineStatus === "running" && (
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-400 animate-pulse">
                Some agents are still working... Results will appear as they
                complete.
              </p>
            </div>
          )}

          {/* Start Over */}
          <div className="mt-12 text-center pb-8">
            <button
              onClick={() => {
                useAppStore.getState().reset();
                router.push("/");
              }}
              className="pixel-btn text-xs"
            >
              Start a New Nonprofit
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
