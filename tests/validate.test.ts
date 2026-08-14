import { describe, expect, it } from 'vitest';
import { validateFrontMatter, validateQuartoYaml } from '../src/tools/validate.js';

describe('validateQuartoYaml', () => {
  it('accepts a valid _quarto.yml', () => {
    const content = `
project:
  type: website
  output-dir: _site
website:
  title: "my site"
  navbar:
    background: dark
format:
  html:
    theme: cosmo
    toc: true
execute:
  freeze: auto
`;
    const res = validateQuartoYaml(content);
    expect(res.ok).toBe(true);
  });

  it('rejects invented project.type values', () => {
    const content = `
project:
  type: blog
`;
    const res = validateQuartoYaml(content);
    expect(res.ok).toBe(false);
    expect(res.issues[0].path).toBe('project.type');
    expect(res.issues[0].message).toContain('blog');
  });

  it('rejects unknown top-level and nested keys', () => {
    const content = `
project:
  type: website
  bogus-key: true
website:
  not-a-key: 1
`;
    const res = validateQuartoYaml(content);
    expect(res.issues.map((i) => i.path)).toContain('project.bogus-key');
    expect(res.issues.map((i) => i.path)).toContain('website.not-a-key');
  });

  it('rejects unknown format keys but keeps known ones', () => {
    const content = `
format:
  html:
    theme: cosmo
    nope-option: true
  pptx:
    reference-doc: template.pptx
`;
    const res = validateQuartoYaml(content);
    expect(res.ok).toBe(false);
    expect(res.issues.map((i) => i.path)).toEqual(['format.html.nope-option']);
  });

  it('reports YAML parse errors', () => {
    const res = validateQuartoYaml('project: [unclosed');
    expect(res.ok).toBe(false);
    expect(res.issues[0].message).toContain('パースエラー');
  });
});

describe('validateFrontMatter', () => {
  it('accepts common metadata and format', () => {
    const fm = `
title: "テスト"
author: "誰か"
lang: ja
format:
  html:
    toc: true
`;
    const res = validateFrontMatter(fm, 'test.qmd');
    expect(res.ok).toBe(true);
  });

  it('rejects an invented format name', () => {
    const fm = `
format:
  markdown-extra: {}
`;
    const res = validateFrontMatter(fm, 'test.qmd');
    expect(res.ok).toBe(false);
    expect(res.issues[0].path).toBe('format.markdown-extra');
  });
});