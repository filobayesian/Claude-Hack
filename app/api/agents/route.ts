import { runPipeline } from "@/lib/agents/orchestrator";
import type { SSEEvent } from "@/lib/agents/types";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 minutes max for the full pipeline

export async function POST(req: Request) {
  try {
    const { mission } = await req.json();

    if (!mission || typeof mission !== "string") {
      return new Response(JSON.stringify({ error: "Mission is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const emit = (event: SSEEvent) => {
          const data = `data: ${JSON.stringify(event)}\n\n`;
          try {
            controller.enqueue(encoder.encode(data));
          } catch {
            // Stream may have been closed by client
          }
        };

        try {
          await runPipeline(mission, emit);
        } catch (error) {
          emit({
            type: "agent_error",
            message: error instanceof Error ? error.message : "Pipeline failed",
          });
        } finally {
          try {
            controller.close();
          } catch {
            // Already closed
          }
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Agent pipeline error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to start agent pipeline" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
