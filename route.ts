import Anthropic from "@anthropic-ai/sdk";
import { HOZIANA_SYSTEM_PROMPT } from "@/lib/hoziana-system-prompt";
import { rateLimit, clientKey } from "@/lib/rate-limit";

export const runtime = "nodejs"; // needed: in-memory rate-limit map + streaming body

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "ANTHROPIC_API_KEY is not set on the server." },
      { status: 500 }
    );
  }

  const limit = rateLimit(clientKey(req));
  if (!limit.ok) {
    return Response.json(
      { error: `Too many requests. Try again in ${Math.ceil(limit.retryAfterMs / 1000)}s.` },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } }
    );
  }

  let messages: ChatMessage[];
  try {
    const body = await req.json();
    messages = body.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new Error("missing messages");
    }
  } catch {
    return Response.json({ error: "Expected { messages: [...] }" }, { status: 400 });
  }

  const encoder = new TextEncoder();
  let claudeStream: ReturnType<typeof anthropic.messages.stream>;

  try {
    claudeStream = anthropic.messages.stream({
      model: "claude-sonnet-5",
      max_tokens: 2048,
      system: HOZIANA_SYSTEM_PROMPT,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error calling Claude.";
    return Response.json({ error: message }, { status: 502 });
  }

  const body = new ReadableStream({
    start(controller) {
      claudeStream.on("text", (text) => {
        controller.enqueue(encoder.encode(text));
      });
      claudeStream.on("end", () => {
        controller.close();
      });
      claudeStream.on("error", (err) => {
        controller.error(err);
      });
    },
    cancel() {
      claudeStream.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
