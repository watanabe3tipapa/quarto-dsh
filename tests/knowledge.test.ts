import { describe, expect, it } from 'vitest';
import {
  knowledge,
  isKnownTopLevelKey,
  isKnownFormatKey,
  isKnownExecuteKey,
  getCalloutTypes,
  listTemplates,
} from '../src/knowledge/index.js';

describe('knowledge', () => {
  it('loads top-level yaml keys', () => {
    expect(isKnownTopLevelKey('project')).toBe(true);
    expect(isKnownTopLevelKey('website')).toBe(true);
    expect(isKnownTopLevelKey('book')).toBe(true);
    expect(isKnownTopLevelKey('format')).toBe(true);
    expect(isKnownTopLevelKey('execute')).toBe(true);
    expect(isKnownTopLevelKey('vars')).toBe(true);
    expect(isKnownTopLevelKey('filters')).toBe(true);
    expect(isKnownTopLevelKey('bogus-key')).toBe(false);
  });

  it('validates format and execute keys', () => {
    expect(isKnownFormatKey('html', 'theme')).toBe(true);
    expect(isKnownFormatKey('html', 'documentclass')).toBe(false);
    expect(isKnownFormatKey('pdf', 'documentclass')).toBe(true);
    expect(isKnownExecuteKey('freeze')).toBe(true);
    expect(isKnownExecuteKey('nope')).toBe(false);
  });

  it('exposes callouts and templates', () => {
    expect(getCalloutTypes()).toContain('tip');
    expect(listTemplates().length).toBeGreaterThanOrEqual(5);
  });

  it('freezes project types without invented values', () => {
    const types = knowledge.yamlKeys.projectTypes;
    expect(types).not.toHaveProperty('article');
    expect(types).not.toHaveProperty('blog');
    expect(types).not.toHaveProperty('presentation');
    expect(types).toHaveProperty('default');
    expect(types).toHaveProperty('website');
    expect(types).toHaveProperty('book');
    expect(types).toHaveProperty('manuscript');
  });
});