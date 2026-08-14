#!/usr/bin/env node
import { createApp, buildSystemPrompt } from '../app.js';
import { runAgent } from '../core/agent.js';
import type { AppContext } from '../core/context.js';

interface ParsedArgs {
  command: string;
  positionals: string[];
  flags: Record<string, string | boolean>;
}

function parseArgs(argv: string[]): ParsedArgs {
  const positionals: string[] = [];
  const flags: Record<string, string | boolean> = {};
  const command = argv[0] ?? 'help';
  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const [key, ...rest] = arg.slice(2).split('=');
      if (rest.length > 0) {
        flags[key] = rest.join('=');
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
        flags[key] = argv[++i];
      } else {
        flags[key] = true;
      }
    } else if (arg.startsWith('-')) {
      flags[arg.slice(1)] = true;
    } else {
      positionals.push(arg);
    }
  }
  return { command, positionals, flags };
}

async function runTool(ctx: AppContext, id: string, args: Record<string, unknown>): Promise<void> {
  const tctx = { cwd: process.cwd(), shell: ctx.shell };
  const result = await ctx.tools.execute(id, args, tctx);
  if (result.rendered) process.stdout.write(result.rendered + '\n');
  if (!result.ok) {
    process.exitCode = 1;
  }
}

const help = `
quarto-dsh — Quarto 編集・レンダリング強化ハーネス

使い方:
  quarto-dsh lint [dir]                  _quarto.yml と qmd front matter を検証
  quarto-dsh scan <file.qmd> [dir]       qmd の記法を検査 (callout/chunk/相互参照)
  quarto-dsh render [target] [--profile P]  quarto render を実行
  quarto-dsh project <template> <name>  テンプレートからプロジェクトを作成
  quarto-dsh ci [--dir site]              .github/workflows/deploy.yml を生成 (GH Pages)
  quarto-dsh chat "<task>"               LLM エージェントでタスクを遂行 (DEEPSEEK_API_KEY)
  quarto-dsh list-templates              テンプレート一覧
  quarto-dsh help                        このヘルプ
`;

async function main(): Promise<void> {
  const { command, positionals, flags } = parseArgs(process.argv.slice(2));

  switch (command) {
    case 'help':
    case '--help':
    case '-h':
      process.stdout.write(help);
      return;

    case 'list-templates': {
      const { listTemplates } = await import('../knowledge/index.js');
      for (const t of listTemplates()) {
        process.stdout.write(`${t.id} — ${t.name}: ${t.description}\n`);
      }
      return;
    }

    case 'ci': {
      const { scaffoldCi } = await import('../ci/gh-actions.js');
      const dir = typeof flags.dir === 'string' ? flags.dir : undefined;
      const res = scaffoldCi(process.cwd(), { projectDir: dir });
      if (!res.ok) {
        process.stderr.write((res.error ?? 'CI 設定を展開できませんでした') + '\n');
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`展開しました:\n${res.files.map((f) => `  - ${f}`).join('\n')}\n`);
      return;
    }

    case 'lint': {
      const ctx = createApp();
      const dir = positionals[0] ?? process.cwd();
      await runTool(ctx, 'quarto-lint', { cwd: dir });
      return;
    }

    case 'scan': {
      if (!positionals[0]) {
        process.stderr.write('usage: quarto-dsh scan <file.qmd> [dir]\n');
        process.exitCode = 1;
        return;
      }
      const ctx = createApp();
      const dir = positionals[1] ?? process.cwd();
      await runTool(ctx, 'quarto-scan', { file: positionals[0], cwd: dir });
      return;
    }

    case 'render': {
      const ctx = createApp();
      const target = positionals[0];
      const profile = typeof flags.profile === 'string' ? flags.profile : undefined;
      await runTool(ctx, 'quarto-render', {
        target,
        profile,
        cwd: process.cwd(),
      });
      return;
    }

    case 'project': {
      const [template, name] = positionals;
      if (!template || !name) {
        process.stderr.write('usage: quarto-dsh project <template> <name>\n');
        process.exitCode = 1;
        return;
      }
      const ctx = createApp();
      await runTool(ctx, 'quarto-project', { template, name, cwd: process.cwd() });
      return;
    }

    case 'chat': {
      const task = positionals[0] ?? flags.task;
      if (!task) {
        process.stderr.write('usage: quarto-dsh chat "<task>"\n');
        process.exitCode = 1;
        return;
      }
      if (!process.env.DEEPSEEK_API_KEY) {
        process.stderr.write('DEEPSEEK_API_KEY が設定されていません\n');
        process.exitCode = 1;
        return;
      }
      const ctx = createApp();
      const result = await runAgent(ctx, {
        systemPrompt: buildSystemPrompt(),
        cwd: process.cwd(),
        maxSteps: 10,
      });
      process.stdout.write(result.answer + '\n');
      return;
    }

    case 'web': {
      const { startWeb } = await import('../web/index.js');
      const port = typeof flags.port === 'string' ? Number(flags.port) : 3080;
      await startWeb({ port });
      return;
    }

    default:
      process.stderr.write(`不明なコマンド: ${command}\n${help}`);
      process.exitCode = 1;
  }
}

main().catch((err) => {
  process.stderr.write(`エラー: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});