import { callOpenRouter } from "../openrouter";
import type { AgentContext, AgentResult } from "./types";

const SYSTEM_PROMPT = `You are a nonprofit registration expert. Given a nonprofit mission statement, provide a comprehensive registration guide.

Your output must include:
1. **Recommended jurisdiction** — Where to register (explain the trade-offs between the founder's home country and the mission country)
2. **Registration type** — The specific legal structure (e.g., 501(c)(3) in the US, CIO in the UK, etc.)
3. **Step-by-step registration process** — Numbered steps with what's needed at each stage
4. **Required documents** — List of documents needed for registration
5. **Estimated costs and timeline**
6. **Tax exemption** — How to obtain tax-exempt status
7. **Key tips** — Common pitfalls to avoid

Format your response in clear markdown with headers. Be specific and actionable. If the mission mentions a specific country or region, tailor your advice to that jurisdiction.`;

export async function runRegistrationAgent(context: AgentContext): Promise<AgentResult> {
  try {
    const output = await callOpenRouter([
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Here is the nonprofit mission:\n\n${context.mission}\n\nPlease provide a comprehensive registration guide for this nonprofit.`,
      },
    ]);
    return { agentId: "registration", output };
  } catch (e) {
    return {
      agentId: "registration",
      output: "",
      error: e instanceof Error ? e.message : "Unknown error",
    };
  }
}
