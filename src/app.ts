import { Context } from '@cordisjs/core';
import { core } from './core/boot.js';
import { shell } from './shell/plugin.js';
import { llm } from './llm/plugin.js';
import { tools } from './tools/plugin.js';
import { knowledge } from './knowledge/index.js';
import type { AppContext } from './core/context.js';
import type { DeepSeekConfig } from './llm/deepseek.js';

export interface AppConfig {
  sessionFile?: string;
  deepseek?: DeepSeekConfig;
}

export function createApp(config: AppConfig = {}): AppContext {
  const ctx = new Context();
  core(ctx, { sessionFile: config.sessionFile });
  shell(ctx);
  tools(ctx);
  llm(ctx, config.deepseek);
  return ctx as unknown as AppContext;
}

export function buildSystemPrompt(): string {
  const formatNames = Object.keys(knowledge.yamlKeys.formats).join(', ');
  const commandHelp = Object.entries(knowledge.yamlKeys.commands)
    .map(([name, cmd]) => `  ${name}: ${cmd}`)
    .join('\n');
  return [
    'あなたは Quarto の編集・レンダリングを支援するエージェントです。',
    '',
    '利用可能なツール: quarto-render / quarto-lint / quarto-scan / quarto-project',
    '',
    '参考知識(実在キーのみ):',
    `  - _quarto.yml のトップレベル: ${Object.keys(knowledge.yamlKeys.topLevel).join(', ')}`,
    `  - 出力形式: ${formatNames}`,
    `  - project.type は default/website/book/manuscript のみ (article/blog は実在しない)`,
    '',
    '実在コマンド:',
    commandHelp,
    '',
    'タスクを遂行するために必要なツールを呼び出してください。',
    '不確かな設定キーは quarto-lint で検証してから提案してください。',
  ].join('\n');
}