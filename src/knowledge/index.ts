import yamlKeys from './yaml-keys.json' with { type: 'json' };
import notation from './notation.json' with { type: 'json' };
import templatesIndex from './templates/index.json' with { type: 'json' };

export interface YamlKeySpec {
  type: string;
  description?: string;
  values?: string[];
  children?: Record<string, YamlKeySpec>;
}

export interface KnowledgeBase {
  yamlKeys: typeof yamlKeys;
  notation: typeof notation;
  templates: typeof templatesIndex;
}

export const knowledge: KnowledgeBase = {
  yamlKeys,
  notation,
  templates: templatesIndex,
};

export function isKnownTopLevelKey(key: string): boolean {
  return key in knowledge.yamlKeys.topLevel;
}

export function isKnownCommonMetadata(key: string): boolean {
  return key in knowledge.yamlKeys.commonMetadata;
}

export function isKnownExecuteKey(key: string): boolean {
  return key in knowledge.yamlKeys.execute;
}

export function isKnownFormatKey(format: string, key: string): boolean {
  const spec = knowledge.yamlKeys.formats[format as keyof typeof knowledge.yamlKeys.formats];
  if (!spec) return false;
  return key in spec;
}

export function getFormatKeys(format: string): Record<string, YamlKeySpec> {
  return (knowledge.yamlKeys.formats[format as keyof typeof knowledge.yamlKeys.formats] ??
    {}) as Record<string, YamlKeySpec>;
}

export function getChunkOptions(): string[] {
  return knowledge.yamlKeys.chunkOptions;
}

export function getCalloutTypes(): string[] {
  return knowledge.yamlKeys.calloutTypes;
}

export function listTemplates() {
  return knowledge.templates.templates;
}