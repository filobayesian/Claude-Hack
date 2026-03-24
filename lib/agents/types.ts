export type AgentId =
  | "registration"
  | "trustees"
  | "charitable-objects"
  | "fundraising"
  | "brand"
  | "website";

export type AgentStatus = "idle" | "running" | "done" | "error";

export interface AgentDefinition {
  id: AgentId;
  name: string;
  description: string;
  characterIndex: number; // Maps to char_0.png through char_5.png
  systemPrompt: string;
  run: (context: AgentContext) => Promise<AgentResult>;
}

export interface AgentContext {
  mission: string;
  previousResults: Partial<Record<AgentId, string>>;
}

export interface AgentResult {
  agentId: AgentId;
  output: string;
  error?: string;
}

export interface SSEEvent {
  type: "agent_start" | "agent_progress" | "agent_complete" | "agent_error" | "pipeline_complete";
  agent?: AgentId;
  message?: string;
  result?: string;
}

export const AGENT_META: Record<AgentId, { name: string; characterIndex: number; color: string }> = {
  registration: { name: "Legal Agent", characterIndex: 0, color: "#4A9EFF" },
  trustees: { name: "People Agent", characterIndex: 1, color: "#4ADE80" },
  "charitable-objects": { name: "Documents Agent", characterIndex: 2, color: "#F87171" },
  fundraising: { name: "Fundraising Agent", characterIndex: 3, color: "#FACC15" },
  brand: { name: "Brand Agent", characterIndex: 4, color: "#C084FC" },
  website: { name: "Web Agent", characterIndex: 5, color: "#FB923C" },
};
