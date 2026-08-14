import { Context, Service } from '@cordisjs/core';

export interface ShellCommand {
  cmd: string;
  args?: string[];
  cwd?: string;
  env?: Record<string, string>;
  timeout?: number;
}

export interface ShellResult {
  code: number;
  stdout: string;
  stderr: string;
}

export abstract class ShellService extends Service {
  constructor(ctx: Context) {
    super(ctx, 'shell', true);
  }

  abstract run(cmd: ShellCommand): Promise<ShellResult>;
}