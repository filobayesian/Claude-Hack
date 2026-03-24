import { callOpenRouter } from "../openrouter";
import type { AgentContext, AgentResult } from "./types";

const SYSTEM_PROMPT = `You are a nonprofit fundraising strategist. Given a nonprofit mission and its registration context, create a comprehensive fundraising strategy.

Your output must include:

## Fundraising Strategy

### Phase 1: Seed Funding (0-6 months)
- Recommended funding sources
- Specific grant opportunities to apply for (name real grant programs where possible)
- Crowdfunding strategy
- Personal network fundraising approach

### Phase 2: Growth Funding (6-18 months)
- Institutional grants to target
- Corporate partnership opportunities
- Events and campaigns
- Recurring donor programs

### Phase 3: Sustainability (18+ months)
- Long-term revenue diversification
- Endowment building
- Social enterprise opportunities

### Grant Finder
List 5-10 specific grants that match this nonprofit's mission:
- Grant name and funder
- Typical award amount
- Eligibility requirements
- Application timeline
- Link/how to find more info

### Fundraising Tools
Recommend specific platforms and tools:
- Donation platforms (e.g., GoFundMe Charity, JustGiving)
- CRM for donor management
- Email marketing tools
- Social media strategy

### Financial Projections
Simple first-year budget outline with realistic fundraising targets.

Be specific, actionable, and realistic about what a new nonprofit can achieve.`;

export async function runFundraisingAgent(context: AgentContext): Promise<AgentResult> {
  try {
    const registrationInfo = context.previousResults.registration || "No registration info available yet.";
    const output = await callOpenRouter(
      [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Here is the nonprofit mission:\n\n${context.mission}\n\nRegistration context:\n${registrationInfo}\n\nPlease create a comprehensive fundraising strategy.`,
        },
      ],
      { max_tokens: 6000 }
    );
    return { agentId: "fundraising", output };
  } catch (e) {
    return {
      agentId: "fundraising",
      output: "",
      error: e instanceof Error ? e.message : "Unknown error",
    };
  }
}
