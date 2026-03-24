import { callOpenRouter } from "../openrouter";
import type { AgentContext, AgentResult } from "./types";

const SYSTEM_PROMPT = `You are a nonprofit talent strategist specializing in building founding teams. Given a nonprofit mission, create ideal profiles for trustees and key volunteers.

Your output must include:

## Board of Trustees (3-5 profiles)
For each trustee profile:
- **Role title** (e.g., Chair, Treasurer, Secretary, etc.)
- **Ideal background** — Professional experience, skills, and domain expertise needed
- **Key responsibilities** — What this trustee will own
- **LinkedIn-ready description** — A compelling 2-3 sentence description that could be posted as a role on LinkedIn to attract candidates

## Key Volunteer Roles (3-5 profiles)
For each volunteer role:
- **Role title**
- **Skills needed**
- **Time commitment** (hours/week)
- **Impact description** — What this volunteer will achieve
- **LinkedIn-ready post** — A short engaging post to recruit this volunteer on LinkedIn

Make profiles specific to the nonprofit's mission. Include diversity of skills (legal, financial, domain expertise, marketing, operations).`;

export async function runTrusteesAgent(context: AgentContext): Promise<AgentResult> {
  try {
    const output = await callOpenRouter([
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Here is the nonprofit mission:\n\n${context.mission}\n\nPlease create ideal trustee and volunteer profiles for this nonprofit.`,
      },
    ]);
    return { agentId: "trustees", output };
  } catch (e) {
    return {
      agentId: "trustees",
      output: "",
      error: e instanceof Error ? e.message : "Unknown error",
    };
  }
}
