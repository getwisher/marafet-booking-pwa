/**
 * Диалог с моделью через OpenAI SDK с инструментами. Модель задаётся секретом OPENAI_MODEL,
 * ключ — OPENAI_API_KEY (вписывается в секреты Supabase, в код не попадает).
 * Модель не видит базу напрямую: только результаты инструментов, которые мы исполняем сами.
 */
import OpenAI from "openai";
import type { ChatMessage } from "../core/assistant.ts";

export function llmConfig(): { apiKey: string; model: string } | null {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return null;
  return { apiKey, model: Deno.env.get("OPENAI_MODEL") ?? "gpt-4.1-mini" };
}

type Tool = { type: "function"; function: { name: string; description: string; parameters: Record<string, unknown> } };

export interface ToolChatResult {
  text: string;
  tokens: number;
  toolCalls: { name: string; result: unknown }[];
}

export async function runToolChat(opts: {
  system: string;
  messages: ChatMessage[];
  tools: Tool[];
  exec: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  maxRounds?: number;
}): Promise<ToolChatResult> {
  const cfg = llmConfig();
  if (!cfg) throw new Error("no-key");
  const client = new OpenAI({ apiKey: cfg.apiKey, timeout: 25_000, maxRetries: 1 });
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: opts.system },
    ...opts.messages.map((m) => ({ role: m.role, content: m.content }) as OpenAI.Chat.Completions.ChatCompletionMessageParam),
  ];
  let tokens = 0;
  const toolCalls: ToolChatResult["toolCalls"] = [];
  const rounds = opts.maxRounds ?? 4;
  for (let i = 0; i < rounds; i++) {
    const res = await client.chat.completions.create({
      model: cfg.model,
      messages,
      tools: opts.tools,
      tool_choice: i === rounds - 1 ? "none" : "auto",
      max_completion_tokens: 500,
    });
    tokens += res.usage?.total_tokens ?? 0;
    const msg = res.choices[0]?.message;
    if (!msg) break;
    const calls = (msg.tool_calls ?? []).filter((c) => c.type === "function");
    if (calls.length === 0) return { text: (msg.content ?? "").trim(), tokens, toolCalls };
    messages.push({ role: "assistant", content: msg.content ?? "", tool_calls: calls });
    for (const call of calls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function.arguments || "{}");
      } catch {
        args = {};
      }
      const result = await opts.exec(call.function.name, args);
      toolCalls.push({ name: call.function.name, result });
      messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
    }
  }
  return { text: "", tokens, toolCalls };
}
