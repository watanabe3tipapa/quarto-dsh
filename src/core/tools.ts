import { Context, Service } from '@cordisjs/core';

declare module '@cordisjs/core' {
  interface Events {
    'tools/pre-execute': (event: ToolExecution) => void;
    'tools/post-execute': (event: ToolResultEvent) => void;
  }
}

export interface ToolArgs {
  [key: string]: unknown;
}

export interface ToolContext {
  cwd: string;
  [key: string]: unknown;
}

export interface ToolResult {
  ok: boolean;
  value?: unknown;
  error?: string;
  rendered?: string;
}

export interface ToolSpec {
  id: string;
  name: string;
  description: string;
  schema: Record<string, unknown>;
  render?: 'generic' | 'terminal' | 'diff';
  execute(args: ToolArgs, ctx: ToolContext): Promise<ToolResult> | ToolResult;
}

export interface ToolExecution {
  id: string;
  args: ToolArgs;
}

export interface ToolResultEvent {
  id: string;
  result: ToolResult;
}

export class ToolRegistry extends Service {
  private specs = new Map<string, ToolSpec>();

  constructor(ctx: Context) {
    super(ctx, 'tools', true);
  }

  register(spec: ToolSpec): () => void {
    if (this.specs.has(spec.id)) {
      throw new Error(`tool already registered: ${spec.id}`);
    }
    this.specs.set(spec.id, spec);
    return () => {
      this.specs.delete(spec.id);
    };
  }

  get(id: string): ToolSpec | undefined {
    return this.specs.get(id);
  }

  list(): ToolSpec[] {
    return [...this.specs.values()];
  }

  async execute(id: string, args: ToolArgs, tctx: ToolContext): Promise<ToolResult> {
    const spec = this.specs.get(id);
    if (!spec) return { ok: false, error: `unknown tool: ${id}` };
    const event: ToolExecution = { id, args };
    this.ctx.emit('tools/pre-execute', event);
    try {
      const result = await spec.execute(args, tctx);
      this.ctx.emit('tools/post-execute', { id, result } satisfies ToolResultEvent);
      return result;
    } catch (err) {
      const result: ToolResult = {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
      this.ctx.emit('tools/post-execute', { id, result } satisfies ToolResultEvent);
      return result;
    }
  }
}