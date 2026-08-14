import { Context } from '@cordisjs/core';
import { LlmService, type ChatChunk, type ChatRequest } from '../core/llm.js';

export interface DeepSeekConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

export class DeepSeekLlm extends LlmService {
  private apiKey: string;
  private baseUrl: string;
  private model: string;

  constructor(ctx: Context, config: DeepSeekConfig = {}) {
    super(ctx);
    this.apiKey = config.apiKey ?? process.env.DEEPSEEK_API_KEY ?? '';
    this.baseUrl = config.baseUrl ?? process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com';
    this.model = config.model ?? 'deepseek-chat';
  }

  async *chat(req: ChatRequest): AsyncIterable<ChatChunk> {
    if (!this.apiKey) {
      throw new Error('DEEPSEEK_API_KEY is not set');
    }
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: req.model || this.model,
        messages: req.messages,
        tools: req.tools,
        temperature: req.temperature,
        max_tokens: req.maxTokens,
        stream: true,
      }),
    });
    if (!res.ok || !res.body) {
      const text = await res.text();
      throw new Error(`DeepSeek API error ${res.status}: ${text}`);
    }
    yield* this.readStream(res.body);
  }

  private async *readStream(body: ReadableStream<Uint8Array>): AsyncIterable<ChatChunk> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    const toolCalls: Array<{ id: string; name: string; args: string }> = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') return;
        let json: unknown;
        try {
          json = JSON.parse(payload);
        } catch {
          continue;
        }
        const choices = this.readChoices(json);
        if (!choices) continue;
        for (const call of choices.delta.toolCalls ?? []) {
          const idx = call.index;
          const entry = (toolCalls[idx] ??= { id: '', name: '', args: '' });
          if (call.id) entry.id = call.id;
          if (call.name) entry.name = call.name;
          if (call.arguments) entry.args += call.arguments;
        }
        const chunk: ChatChunk = {
          delta: choices.delta.content ?? '',
          finishReason: choices.finishReason,
        };
        if (choices.finishReason && toolCalls.length > 0) {
          chunk.toolCalls = toolCalls.map((call) => ({
            id: call.id,
            name: call.name,
            arguments: this.parseToolArgs(call.args),
          }));
        }
        yield chunk;
      }
    }
  }

  private readChoices(json: unknown): {
    delta: { content?: string; toolCalls?: Array<{ id?: string; name?: string; arguments?: string; index: number }> };
    finishReason: string | null;
  } | null {
    const choices = (json as { choices?: unknown[] })?.choices;
    const choice = choices?.[0] as
      | { delta?: Record<string, unknown>; finish_reason?: string | null }
      | undefined;
    if (!choice?.delta) return null;
    const delta = choice.delta;
    const rawToolCalls = delta.tool_calls as
      | Array<{
          index?: number;
          id?: string;
          function?: { name?: string; arguments?: string };
        }>
      | undefined;
    const toolCalls = rawToolCalls?.map((tc) => ({
      index: tc.index ?? 0,
      id: tc.id ?? '',
      name: tc.function?.name ?? '',
      arguments: tc.function?.arguments ?? '',
    }));
    return {
      delta: { content: delta.content as string | undefined, toolCalls },
      finishReason: choice.finish_reason ?? null,
    };
  }

  private parseToolArgs(raw: string): Record<string, unknown> {
    if (!raw.trim()) return {};
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
}