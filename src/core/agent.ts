import type { AppContext } from './context.js';
import type { ChatMessage, ToolCall, ToolSchema } from './llm.js';

declare module './session.js' {
  interface SessionEventMap {
    'agent/step': { response: string; toolCalls?: ToolCall[] };
    'agent/tool': { name: string; ok: boolean };
  }
}

export interface AgentOptions {
  systemPrompt: string;
  cwd: string;
  model?: string;
  maxSteps?: number;
}

export interface AgentTurnResult {
  answer: string;
  steps: number;
}

async function collectChat(
  ctx: AppContext,
  options: AgentOptions,
  messages: ChatMessage[],
  tools: ToolSchema[],
): Promise<{ text: string; toolCalls?: ToolCall[] }> {
  let text = '';
  let toolCalls: ToolCall[] | undefined;
  const request: ChatRequestLike = {
    model: options.model ?? 'deepseek-chat',
    messages,
    tools,
  };
  for await (const chunk of ctx.llm.chat(request)) {
    text += chunk.delta;
    if (chunk.toolCalls) toolCalls = chunk.toolCalls;
  }
  return { text, toolCalls };
}

interface ChatRequestLike {
  model: string;
  messages: ChatMessage[];
  tools?: ToolSchema[];
}

export async function runAgent(ctx: AppContext, options: AgentOptions): Promise<AgentTurnResult> {
  const sessionId = ctx.sessions.createSession();
  const messages: ChatMessage[] = [{ role: 'system', content: options.systemPrompt }];
  const tools: ToolSchema[] = ctx.tools.list().map((t) => ({
    type: 'function',
    name: t.id,
    description: t.description,
    parameters: t.schema,
  }));
  const maxSteps = options.maxSteps ?? 8;
  const tctx = { cwd: options.cwd, shell: ctx.shell };

  for (let step = 0; step < maxSteps; step++) {
    const { text, toolCalls } = await collectChat(ctx, options, messages, tools);
    messages.push({ role: 'assistant', content: text, toolCalls });
    ctx.sessions.append(sessionId, 'agent/step', { response: text, toolCalls });

    if (!toolCalls || toolCalls.length === 0) {
      return { answer: text, steps: step + 1 };
    }
    for (const call of toolCalls) {
      const result = await ctx.tools.execute(call.name, call.arguments, tctx);
      ctx.sessions.append(sessionId, 'agent/tool', { name: call.name, ok: result.ok });
      messages.push({
        role: 'tool',
        content: JSON.stringify(result),
        toolCallId: call.id,
      });
    }
  }
  return { answer: 'step limit reached', steps: maxSteps };
}