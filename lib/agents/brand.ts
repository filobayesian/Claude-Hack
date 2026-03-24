import { callOpenRouter } from "../openrouter";
import type { AgentContext, AgentResult } from "./types";

const SYSTEM_PROMPT = `You are a brand strategist and designer specializing in nonprofit organizations. Given a nonprofit mission and context, create a complete brand design brief and brand pack.

Your output must include:

## Brand Strategy

### Brand Essence
- Mission statement (refined, concise)
- Vision statement
- Core values (3-5)
- Brand personality traits
- Tone of voice guidelines

### Naming
- 3 name options with rationale for each
- Tagline options (2-3 per name)
- Domain availability tips

## Brand Design Brief

### Visual Identity Direction
- Recommended style (modern, traditional, playful, serious, etc.)
- Mood keywords
- Reference styles (describe visual directions)

### Color Palette
Provide exactly 5 colors with hex codes:
- Primary color
- Secondary color
- Accent color
- Dark color (for text/backgrounds)
- Light color (for backgrounds/cards)

For each color, explain why it was chosen and what it communicates.

### Typography Recommendations
- Heading font recommendation (name a specific free Google Font)
- Body font recommendation (name a specific free Google Font)
- Why these fonts work for this brand

### Logo Direction
- Describe 2-3 logo concepts (since we can't generate images, describe them in detail)
- Icon/symbol suggestions
- How the logo should work at different sizes

### Social Media Kit
- Profile image description
- Cover/banner image description
- Post template guidelines
- Hashtag strategy

Make everything specific to the nonprofit's mission and target audience.`;

export async function runBrandAgent(context: AgentContext): Promise<AgentResult> {
  try {
    const output = await callOpenRouter(
      [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Here is the nonprofit mission:\n\n${context.mission}\n\nPrevious context from other agents:\n- Fundraising strategy highlights: ${(context.previousResults.fundraising || "").slice(0, 500)}\n\nPlease create a complete brand design brief and brand pack.`,
        },
      ],
      { max_tokens: 6000 }
    );
    return { agentId: "brand", output };
  } catch (e) {
    return {
      agentId: "brand",
      output: "",
      error: e instanceof Error ? e.message : "Unknown error",
    };
  }
}
