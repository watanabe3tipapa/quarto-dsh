import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ToolSpec, ToolResult } from '../core/tools.js';
import { knowledge } from '../knowledge/index.js';
import type { QuartoToolContext } from './types.js';

const TEMPLATE_ROOT = fileURLToPath(new URL('../knowledge/templates/', import.meta.url));

export const quartoProject: ToolSpec = {
  id: 'quarto-project',
  name: 'quarto-project',
  description: 'Scaffold a Quarto project from a frozen template (academic-paper, website-blog, revealjs-slides, parameterized-report, project-default)',
  schema: {
    type: 'object',
    properties: {
      template: { type: 'string', description: 'テンプレート ID' },
      name: { type: 'string', description: '作成するプロジェクトディレクトリ名' },
      cwd: { type: 'string', description: '作成先ディレクトリ (既定: 現在)' },
    },
    required: ['template', 'name'],
  },
  render: 'diff',
  execute(args, tctx) {
    const ctx = tctx as QuartoToolContext;
    const cwd = (args.cwd as string | undefined) ?? ctx.cwd;
    const templateId = String(args.template);
    const name = String(args.name);
    const result: ToolResult = { ok: true, value: {} };

    const template = knowledge.templates.templates.find((t) => t.id === templateId);
    if (!template) {
      return {
        ok: false,
        error: `未知のテンプレート: '${templateId}'. 有効: ${knowledge.templates.templates
          .map((t) => t.id)
          .join(', ')}`,
      };
    }

    const dest = resolve(cwd, name);
    if (existsSync(dest) && readdirSync(dest).length > 0) {
      return { ok: false, error: `ディレクトリが空ではありません: ${dest}` };
    }
    mkdirSync(dest, { recursive: true });

    const copied: string[] = [];
    for (const rel of template.files) {
      const src = join(TEMPLATE_ROOT, rel);
      const targetRel = rel.startsWith(`${templateId}/`) ? rel.slice(templateId.length + 1) : rel;
      const target = join(dest, targetRel);
      mkdirSync(target.slice(0, target.lastIndexOf('/')), { recursive: true });
      cpSync(src, target);
      copied.push(targetRel);
    }

    result.value = { files: copied, template: template.name };
    result.rendered = `テンプレート '${template.name}' を ${dest} に展開しました:\n${copied
      .map((f) => `  - ${f}`)
      .join('\n')}`;
    return result;
  },
};