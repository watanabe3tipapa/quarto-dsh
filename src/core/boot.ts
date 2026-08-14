import { Context, type Plugin } from '@cordisjs/core';
import { SessionLog } from './session.js';
import { ToolRegistry } from './tools.js';

export interface CoreConfig {
  sessionFile?: string;
}

export const core = (ctx: Context, config: CoreConfig = {}) => {
  const sessions = new SessionLog({ file: config.sessionFile });
  ctx.set('sessions', sessions);
  const registry = new ToolRegistry(ctx);
  ctx.set('tools', registry);
};

export interface ProfileEntry {
  plugin: (ctx: Context, config?: unknown) => void;
  config?: unknown;
}

export interface ProfileSpec {
  name: string;
  entries: ProfileEntry[];
}

export function bootProfile(ctx: Context, profile: ProfileSpec): void {
  for (const entry of profile.entries) {
    entry.plugin(ctx, entry.config);
  }
}

export function createContext(): Context {
  return new Context();
}

export function disposeContext(ctx: Context): Promise<void> {
  return ctx.stop();
}