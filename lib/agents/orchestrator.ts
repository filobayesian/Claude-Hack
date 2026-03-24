import type { AgentContext, AgentId, AgentResult, SSEEvent } from "./types";
import { runRegistrationAgent } from "./registration";
import { runTrusteesAgent } from "./trustees";
import { runCharitableObjectsAgent } from "./charitable-objects";
import { runFundraisingAgent } from "./fundraising";
import { runBrandAgent } from "./brand";
import { runWebsiteAgent } from "./website";

type EventEmitter = (event: SSEEvent) => void;

export async function runPipeline(mission: string, emit: EventEmitter) {
  const results: Partial<Record<AgentId, string>> = {};

  const makeContext = (): AgentContext => ({
    mission,
    previousResults: { ...results },
  });

  // Step 1: Parallel — Registration + Trustees + Charitable Objects
  const parallelAgents: Array<{
    id: AgentId;
    startMsg: string;
    run: (ctx: AgentContext) => Promise<AgentResult>;
  }> = [
    {
      id: "registration",
      startMsg: "Researching registration requirements...",
      run: runRegistrationAgent,
    },
    {
      id: "trustees",
      startMsg: "Drafting ideal trustee and volunteer profiles...",
      run: runTrusteesAgent,
    },
    {
      id: "charitable-objects",
      startMsg: "Drafting Charitable Objects document...",
      run: runCharitableObjectsAgent,
    },
  ];

  // Start all parallel agents
  for (const agent of parallelAgents) {
    emit({ type: "agent_start", agent: agent.id, message: agent.startMsg });
  }

  const parallelResults = await Promise.all(
    parallelAgents.map(async (agent) => {
      const result = await agent.run(makeContext());
      if (result.error) {
        emit({ type: "agent_error", agent: agent.id, message: result.error });
      } else {
        results[agent.id] = result.output;
        emit({
          type: "agent_complete",
          agent: agent.id,
          result: result.output,
        });
      }
      return result;
    })
  );

  // Check for fatal errors
  if (parallelResults.every((r) => r.error)) {
    emit({ type: "pipeline_complete", message: "All parallel agents failed" });
    return;
  }

  // Step 2: Fundraising (sequential — needs registration info)
  emit({
    type: "agent_start",
    agent: "fundraising",
    message: "Building fundraising strategy...",
  });
  const fundraisingResult = await runFundraisingAgent(makeContext());
  if (fundraisingResult.error) {
    emit({ type: "agent_error", agent: "fundraising", message: fundraisingResult.error });
  } else {
    results.fundraising = fundraisingResult.output;
    emit({
      type: "agent_complete",
      agent: "fundraising",
      result: fundraisingResult.output,
    });
  }

  // Step 3: Brand Design (sequential — needs all prior context)
  emit({
    type: "agent_start",
    agent: "brand",
    message: "Creating brand identity...",
  });
  const brandResult = await runBrandAgent(makeContext());
  if (brandResult.error) {
    emit({ type: "agent_error", agent: "brand", message: brandResult.error });
  } else {
    results.brand = brandResult.output;
    emit({
      type: "agent_complete",
      agent: "brand",
      result: brandResult.output,
    });
  }

  // Step 4: Website Design (sequential — needs brand pack)
  emit({
    type: "agent_start",
    agent: "website",
    message: "Designing your website...",
  });
  const websiteResult = await runWebsiteAgent(makeContext());
  if (websiteResult.error) {
    emit({ type: "agent_error", agent: "website", message: websiteResult.error });
  } else {
    results.website = websiteResult.output;
    emit({
      type: "agent_complete",
      agent: "website",
      result: websiteResult.output,
    });
  }

  emit({ type: "pipeline_complete" });
}
