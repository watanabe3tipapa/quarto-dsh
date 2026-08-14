import { Context, Service } from '@cordisjs/core';

export type ChatRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ChatMessage {
  role: ChatRole;
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
}

export interface ToolSchema {
  type: 'function';
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  tools?: ToolSchema[];
  temperature?: number;
  maxTokens?: number;
}

export interface ChatChunk {
  delta: string;
  toolCalls?: ToolCall[];
  finishReason?: string | null;
}

export abstract class LlmService extends Service {
  constructor(ctx: Context) {
    super(ctx, 'llm', true);
  }

  abstract chat(req: ChatRequest): AsyncIterable<ChatChunk>;
}