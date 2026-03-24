"use client";

import { create } from "zustand";
import type { AgentId, AgentStatus } from "./agents/types";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface AppState {
  // Mission
  mission: string | null;
  chatHistory: ChatMessage[];
  missionLocked: boolean;

  // Pipeline
  agentStates: Record<string, AgentStatus>;
  agentMessages: Record<string, string>;
  agentResults: Record<string, string>;
  pipelineStatus: "idle" | "running" | "complete" | "error";

  // Actions
  addChatMessage: (msg: ChatMessage) => void;
  setMission: (mission: string) => void;
  lockMission: () => void;
  updateAgentState: (id: AgentId, state: AgentStatus) => void;
  updateAgentMessage: (id: AgentId, message: string) => void;
  setAgentResult: (id: AgentId, result: string) => void;
  setPipelineStatus: (status: AppState["pipelineStatus"]) => void;
  reset: () => void;
}

const initialAgentStates: Record<string, AgentStatus> = {
  registration: "idle",
  trustees: "idle",
  "charitable-objects": "idle",
  fundraising: "idle",
  brand: "idle",
  website: "idle",
};

export const useAppStore = create<AppState>((set) => ({
  mission: null,
  chatHistory: [],
  missionLocked: false,
  agentStates: { ...initialAgentStates },
  agentMessages: {},
  agentResults: {},
  pipelineStatus: "idle",

  addChatMessage: (msg) =>
    set((s) => ({ chatHistory: [...s.chatHistory, msg] })),

  setMission: (mission) => set({ mission }),

  lockMission: () => set({ missionLocked: true }),

  updateAgentState: (id, state) =>
    set((s) => ({ agentStates: { ...s.agentStates, [id]: state } })),

  updateAgentMessage: (id, message) =>
    set((s) => ({ agentMessages: { ...s.agentMessages, [id]: message } })),

  setAgentResult: (id, result) =>
    set((s) => ({ agentResults: { ...s.agentResults, [id]: result } })),

  setPipelineStatus: (status) => set({ pipelineStatus: status }),

  reset: () =>
    set({
      mission: null,
      chatHistory: [],
      missionLocked: false,
      agentStates: { ...initialAgentStates },
      agentMessages: {},
      agentResults: {},
      pipelineStatus: "idle",
    }),
}));
