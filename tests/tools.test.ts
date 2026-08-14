import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Context } from '@cordisjs/core';
import { ToolRegistry } from '../src/core/tools.js';
import { LocalShell } from '../src/shell/local.js';
import { tools } from '../src/tools/plugin.js';
import type { AppContext } from '../src/core/context.js';

function bootTools(): AppContext {
  const ctx = new Context();
  const registry = new ToolRegistry(ctx);
  ctx.set('tools', registry);
  const shellSvc = new LocalShell(ctx);
  ctx.set('shell', shellSvc);
  tools(ctx);
  return ctx as unknown as AppContext;
}

const dirs: string[] = [];

function makeProject(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'quarto-dsh-'));
  dirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const full = join(dir, rel);
    const parent = full.slice(0, full.lastIndexOf('/'));
    if (parent && parent.length > dir.length) {
      mkdirSync(parent, { recursive: true });
    }
    writeFileSync(full, content);
  }
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('tool registry + tools', () => {
  it('registers four quarto tools', () => {
    const ctx = bootTools();
    const ids = ctx.tools.list().map((t) => t.id);
    expect(ids).toEqual(['quarto-render', 'quarto-lint', 'quarto-scan', 'quarto-project']);
  });

  it('quarto-lint flags an invented project.type', async () => {
    const dir = makeProject({
      '_quarto.yml': 'project:\n  type: blog\n',
    });
    const ctx = bootTools();
    const res = await ctx.tools.execute('quarto-lint', {}, { cwd: dir });
    expect(res.ok).toBe(false);
    const issues = (res.value as { issues: unknown[] }).issues;
    expect(issues.length).toBe(1);
  });

  it('quarto-lint passes a valid project and scans front matter', async () => {
    const dir = makeProject({
      '_quarto.yml': 'project:\n  type: website\nformat:\n  html:\n    theme: cosmo\n',
      'index.qmd': '---\ntitle: "Hello"\nlang: ja\n---\n\n# H1\n',
    });
    const ctx = bootTools();
    const res = await ctx.tools.execute('quarto-lint', {}, { cwd: dir });
    expect(res.ok).toBe(true);
  });

  it('quarto-scan detects an unknown chunk option and callout', async () => {
    const dir = makeProject({
      'index.qmd': [
        '---',
        'title: "t"',
        '---',
        '',
        '```{r}',
        '#| bogus-option: true',
        '1 + 1',
        '```',
        '',
        '::: {.callout-bogus}',
        'text',
        ':::',
      ].join('\n'),
    });
    const ctx = bootTools();
    const res = await ctx.tools.execute('quarto-scan', { file: 'index.qmd' }, { cwd: dir });
    expect(res.ok).toBe(false);
    const issues = (res.value as { issues: { message: string }[] }).issues;
    const messages = issues.map((i) => i.message);
    expect(messages.some((m) => m.includes('bogus-option'))).toBe(true);
    expect(messages.some((m) => m.includes('callout-bogus'))).toBe(true);
  });

  it('quarto-project scaffolds from a template', async () => {
    const ctx = bootTools();
    const res = await ctx.tools.execute(
      'quarto-project',
      { template: 'project-default', name: 'demo' },
      { cwd: tmpdir() },
    );
    expect(res.ok).toBe(true);
    rmSync(join(tmpdir(), 'demo'), { recursive: true, force: true });
  });
});