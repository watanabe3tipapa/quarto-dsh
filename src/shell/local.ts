import { spawn } from 'node:child_process';
import { Context } from '@cordisjs/core';
import {
  ShellService,
  type ShellCommand,
  type ShellResult,
} from '../core/shell.js';

export class LocalShell extends ShellService {
  constructor(ctx: Context) {
    super(ctx);
  }

  async run(cmd: ShellCommand): Promise<ShellResult> {
    return new Promise((resolve, reject) => {
      const child = spawn(cmd.cmd, cmd.args ?? [], {
        cwd: cmd.cwd,
        env: { ...process.env, ...cmd.env },
        shell: false,
      });
      let stdout = '';
      let stderr = '';
      let settled = false;
      const timer = cmd.timeout
        ? setTimeout(() => child.kill('SIGKILL'), cmd.timeout)
        : undefined;

      child.stdout?.on('data', (d: Buffer) => {
        stdout += d;
      });
      child.stderr?.on('data', (d: Buffer) => {
        stderr += d;
      });
      child.on('error', (err: Error) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        reject(err);
      });
      child.on('close', (code) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        resolve({ code: code ?? -1, stdout, stderr });
      });
    });
  }
}