"use client";

import { useRef, useEffect, useCallback } from "react";
import { loadCharacterSprite } from "./sprites";
import {
  createCharacters,
  activateCharacter,
  completeCharacter,
  updateCharacter,
  renderOffice,
} from "./engine";
import type { Character } from "./types";
import type { AgentId, SSEEvent } from "@/lib/agents/types";

interface OfficeCanvasProps {
  agentStates: Record<string, string>;
  onAgentEvent?: (event: SSEEvent) => void;
}

export default function OfficeCanvas({ agentStates }: OfficeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const charactersRef = useRef<Character[]>([]);
  const spritesLoadedRef = useRef(false);
  const animFrameRef = useRef<number>(0);
  const lastTimeRef = useRef(0);
  const prevStatesRef = useRef<Record<string, string>>({});

  // Load sprites on mount
  useEffect(() => {
    Promise.all([0, 1, 2, 3, 4, 5].map(loadCharacterSprite)).then(() => {
      spritesLoadedRef.current = true;
    });
    charactersRef.current = createCharacters();
  }, []);

  // React to agent state changes
  useEffect(() => {
    const chars = charactersRef.current;
    for (const ch of chars) {
      const agentId = ch.id as AgentId;
      const newState = agentStates[agentId];
      const prevState = prevStatesRef.current[agentId];

      if (newState !== prevState) {
        if (newState === "running" && prevState !== "running") {
          activateCharacter(ch);
        } else if (newState === "done" && prevState !== "done") {
          completeCharacter(ch);
          ch.statusMessage = "Done!";
        } else if (newState === "error") {
          ch.statusMessage = "Error!";
        }
      }
    }
    prevStatesRef.current = { ...agentStates };
  }, [agentStates]);

  const gameLoop = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dt =
      lastTimeRef.current === 0
        ? 0
        : Math.min((time - lastTimeRef.current) / 1000, 0.1);
    lastTimeRef.current = time;

    // Update characters
    for (const ch of charactersRef.current) {
      updateCharacter(ch, dt);
    }

    // Calculate zoom
    const dpr = window.devicePixelRatio || 1;
    const zoom = Math.round(
      Math.min(
        (canvas.width / dpr) / (20 * 16),
        (canvas.height / dpr) / (12 * 16)
      ) * 0.85
    );

    // Render
    if (spritesLoadedRef.current) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderOffice(
        ctx,
        canvas.width / dpr,
        canvas.height / dpr,
        charactersRef.current,
        Math.max(zoom, 2)
      );
      ctx.restore();
    }

    animFrameRef.current = requestAnimationFrame(gameLoop);
  }, []);

  // Start game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    };

    resize();
    window.addEventListener("resize", resize);
    animFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [gameLoop]);

  // Update status messages from parent
  const updateStatusMessage = useCallback(
    (agentId: string, message: string) => {
      const ch = charactersRef.current.find((c) => c.id === agentId);
      if (ch) ch.statusMessage = message;
    },
    []
  );

  // Expose updateStatusMessage via ref pattern
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__updateAgentStatus =
      updateStatusMessage;
    return () => {
      delete (window as unknown as Record<string, unknown>).__updateAgentStatus;
    };
  }, [updateStatusMessage]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
