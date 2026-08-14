import type { Context } from '@cordisjs/core';
import type { LlmService } from './llm.js';
import type { ShellService } from './shell.js';
import type { ToolRegistry } from './tools.js';
import type { SessionLog } from './session.js';

export interface AppContext extends Context {
  llm: LlmService;
  shell: ShellService;
  tools: ToolRegistry;
  sessions: SessionLog;
}