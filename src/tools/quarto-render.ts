import type { ToolSpec } from '../core/tools.js';
import type { QuartoToolContext } from './types.js';

export const quartoRender: ToolSpec = {
  id: 'quarto-render',
  name: 'quarto-render',
  description: 'Run quarto render or quarto preview on the project',
  schema: {
    type: 'object',
    properties: {
      target: { type: 'string', description: '対象ファイルまたはプロジェクト' },
      profile: { type: 'string', description: 'QUARTO_PROFILE (例: production)' },
      preview: { type: 'boolean', description: 'quarto preview を起動する場合 true' },
      cwd: { type: 'string', description: '作業ディレクトリ (既定: 現在)' },
    },
  },
  render: 'terminal',
  async execute(args, tctx) {
    const ctx = tctx as QuartoToolContext;
    const cwd = (args.cwd as string | undefined) ?? ctx.cwd;
    if (args.preview) {
      const res = await ctx.shell.run({ cmd: 'quarto', args: ['preview'], cwd, timeout: 5_000 });
      return {
        ok: true,
        value: { stdout: res.stdout, stderr: res.stderr },
        rendered: res.stderr || res.stdout,
      };
    }
    const quartoArgs = ['render'];
    if (args.target) quartoArgs.push(String(args.target));
    if (args.profile) quartoArgs.push('--profile', String(args.profile));
    const res = await ctx.shell.run({ cmd: 'quarto', args: quartoArgs, cwd, timeout: 300_000 });
    return {
      ok: res.code === 0,
      value: { code: res.code, stdout: res.stdout, stderr: res.stderr },
      error: res.code !== 0 ? res.stderr || `exit code ${res.code}` : undefined,
      rendered: res.stderr || res.stdout,
    };
  },
};