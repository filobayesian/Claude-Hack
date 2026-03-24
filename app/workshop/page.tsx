"use client";

import { useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import OfficeCanvas from "@/components/office/OfficeCanvas";
import { useAppStore } from "@/lib/store";
import { AGENT_META } from "@/lib/agents/types";
import type { AgentId, SSEEvent } from "@/lib/agents/types";

export default function WorkshopPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDemo = searchParams.get("demo") === "true";
  const {
    mission,
    missionLocked,
    agentStates,
    agentMessages,
    pipelineStatus,
    updateAgentState,
    updateAgentMessage,
    setAgentResult,
    setPipelineStatus,
  } = useAppStore();

  const hasStarted = useRef(false);

  const startPipeline = useCallback(async () => {
    if (hasStarted.current || !mission) return;
    hasStarted.current = true;
    setPipelineStatus("running");

    try {
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mission }),
      });

      if (!res.ok) throw new Error("Pipeline request failed");

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event: SSEEvent = JSON.parse(line.slice(6));

            switch (event.type) {
              case "agent_start":
                if (event.agent) {
                  updateAgentState(event.agent, "running");
                  updateAgentMessage(
                    event.agent,
                    event.message || "Working..."
                  );
                  // Update canvas character status
                  const updateFn = (
                    window as unknown as Record<
                      string,
                      ((id: string, msg: string) => void) | undefined
                    >
                  ).__updateAgentStatus;
                  if (updateFn && event.agent) {
                    updateFn(event.agent, event.message || "Working...");
                  }
                }
                break;

              case "agent_progress":
                if (event.agent && event.message) {
                  updateAgentMessage(event.agent, event.message);
                  const updateFn2 = (
                    window as unknown as Record<
                      string,
                      ((id: string, msg: string) => void) | undefined
                    >
                  ).__updateAgentStatus;
                  if (updateFn2) {
                    updateFn2(event.agent, event.message);
                  }
                }
                break;

              case "agent_complete":
                if (event.agent) {
                  updateAgentState(event.agent, "done");
                  updateAgentMessage(event.agent, "Done!");
                  if (event.result) {
                    setAgentResult(event.agent, event.result);
                  }
                  const updateFn3 = (
                    window as unknown as Record<
                      string,
                      ((id: string, msg: string) => void) | undefined
                    >
                  ).__updateAgentStatus;
                  if (updateFn3) {
                    updateFn3(event.agent, "Done!");
                  }
                }
                break;

              case "agent_error":
                if (event.agent) {
                  updateAgentState(event.agent, "error");
                  updateAgentMessage(
                    event.agent,
                    event.message || "Error occurred"
                  );
                }
                break;

              case "pipeline_complete":
                setPipelineStatus("complete");
                break;
            }
          } catch {
            // Skip malformed events
          }
        }
      }
    } catch (error) {
      console.error("Pipeline error:", error);
      setPipelineStatus("error");
    }
  }, [
    mission,
    setPipelineStatus,
    updateAgentState,
    updateAgentMessage,
    setAgentResult,
  ]);

  // Demo mode: simulate agents working with timed state changes
  const startDemo = useCallback(async () => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    setPipelineStatus("running");

    const agentIds: AgentId[] = [
      "registration",
      "trustees",
      "charitable-objects",
      "fundraising",
      "brand",
      "website",
    ];
    const messages = [
      "Researching registration requirements...",
      "Drafting trustee profiles...",
      "Writing Charitable Objects...",
      "Building fundraising strategy...",
      "Creating brand identity...",
      "Designing website...",
    ];

    const updateCanvas = (id: string, msg: string) => {
      const fn = (window as unknown as Record<string, ((id: string, msg: string) => void) | undefined>).__updateAgentStatus;
      if (fn) fn(id, msg);
    };

    // Start first 3 in parallel
    for (let i = 0; i < 3; i++) {
      updateAgentState(agentIds[i], "running");
      updateAgentMessage(agentIds[i], messages[i]);
      updateCanvas(agentIds[i], messages[i]);
    }

    // Complete them staggered
    for (let i = 0; i < 3; i++) {
      await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000));
      updateAgentState(agentIds[i], "done");
      updateAgentMessage(agentIds[i], "Done!");
      setAgentResult(agentIds[i], `# ${messages[i]}\n\nDemo output for ${agentIds[i]} agent.`);
      updateCanvas(agentIds[i], "Done!");
    }

    // Sequential agents
    for (let i = 3; i < 6; i++) {
      updateAgentState(agentIds[i], "running");
      updateAgentMessage(agentIds[i], messages[i]);
      updateCanvas(agentIds[i], messages[i]);
      await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000));
      updateAgentState(agentIds[i], "done");
      updateAgentMessage(agentIds[i], "Done!");
      setAgentResult(agentIds[i], `# ${messages[i]}\n\nDemo output for ${agentIds[i]} agent.`);
      updateCanvas(agentIds[i], "Done!");
    }

    setPipelineStatus("complete");
  }, [setPipelineStatus, updateAgentState, updateAgentMessage, setAgentResult]);

  // Redirect if no mission (unless demo mode)
  useEffect(() => {
    if (isDemo) {
      startDemo();
      return;
    }
    if (!missionLocked || !mission) {
      router.push("/");
      return;
    }
    startPipeline();
  }, [isDemo, missionLocked, mission, router, startPipeline, startDemo]);

  const allDone = Object.values(agentStates).every(
    (s) => s === "done" || s === "error"
  );

  const agentIds = Object.keys(AGENT_META) as AgentId[];

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">&#x1f3ed;</span>
          <h1 className="text-lg text-[var(--pixel-accent)]">
            Agent Workshop
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              pipelineStatus === "running"
                ? "bg-yellow-400 animate-pulse"
                : pipelineStatus === "complete"
                  ? "bg-[var(--pixel-accent-green)]"
                  : "bg-gray-500"
            }`}
          />
          Step 2: Building Your Nonprofit
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Office Canvas */}
        <div className="flex-1 relative">
          <OfficeCanvas agentStates={agentStates} />

          {/* View Results button */}
          {(allDone || pipelineStatus === "complete") && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-8 left-1/2 -translate-x-1/2"
            >
              <button
                onClick={() => router.push("/results")}
                className="pixel-btn !bg-[var(--pixel-accent-green)] !border-[#38b566] text-black font-bold text-lg px-8 py-4"
              >
                View Your Nonprofit Kit &rarr;
              </button>
            </motion.div>
          )}
        </div>

        {/* Status Panel */}
        <div className="w-72 border-l-2 border-[var(--pixel-border)] bg-[var(--pixel-bg)] p-4 overflow-y-auto">
          <h2 className="text-sm text-[var(--pixel-accent)] mb-4">
            Agent Status
          </h2>
          <div className="space-y-3">
            {agentIds.map((id) => {
              const meta = AGENT_META[id];
              const state = agentStates[id] || "idle";
              const message = agentMessages[id] || "Waiting...";
              return (
                <div
                  key={id}
                  className="pixel-card p-3 flex items-start gap-3"
                >
                  <div
                    className="w-3 h-3 rounded-full mt-1 shrink-0"
                    style={{
                      backgroundColor:
                        state === "done"
                          ? "#4ADE80"
                          : state === "running"
                            ? meta.color
                            : state === "error"
                              ? "#F87171"
                              : "#555",
                      animation:
                        state === "running"
                          ? "pulse 1.5s infinite"
                          : undefined,
                    }}
                  />
                  <div className="min-w-0">
                    <p
                      className="text-xs font-bold truncate"
                      style={{ color: meta.color }}
                    >
                      {meta.name}
                    </p>
                    <p className="text-xs text-gray-400 truncate">{message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
