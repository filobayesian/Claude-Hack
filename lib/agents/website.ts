import { callOpenRouter } from "../openrouter";
import type { AgentContext, AgentResult } from "./types";

const SYSTEM_PROMPT = `You are a web designer specializing in nonprofit websites. Given a nonprofit mission and its brand guide, create a complete single-page website in HTML with inline CSS.

Requirements:
- Fully self-contained HTML file with inline CSS (no external dependencies except Google Fonts)
- Responsive design that works on mobile and desktop
- Use the brand colors from the brand guide
- Use the recommended Google Fonts from the brand guide
- Modern, clean, professional design

The website must include these sections:
1. **Hero section** — Mission statement, tagline, call-to-action button
2. **About section** — Expanded mission description, the problem being solved
3. **Impact section** — Key statistics or goals (use placeholder numbers)
4. **How to Help section** — Volunteer, donate, spread the word
5. **Team section** — Placeholder cards for trustees/team members
6. **Contact section** — Email, social media links (use placeholder URLs)
7. **Footer** — Copyright, links

Design principles:
- Generous white space
- Clear visual hierarchy
- Emotional, mission-driven imagery descriptions (use colored placeholder divs since we can't use real images)
- Accessible color contrast
- Smooth scroll navigation

Output ONLY the complete HTML code, wrapped in a code fence. No explanations before or after — just the HTML.`;

export async function runWebsiteAgent(context: AgentContext): Promise<AgentResult> {
  try {
    const brandInfo = context.previousResults.brand || "";
    const output = await callOpenRouter(
      [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Here is the nonprofit mission:\n\n${context.mission}\n\nBrand guide:\n${brandInfo}\n\nPlease create the complete website HTML.`,
        },
      ],
      { max_tokens: 8000, temperature: 0.5 }
    );
    return { agentId: "website", output };
  } catch (e) {
    return {
      agentId: "website",
      output: "",
      error: e instanceof Error ? e.message : "Unknown error",
    };
  }
}
