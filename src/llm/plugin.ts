import { Context } from '@cordisjs/core';
import { DeepSeekLlm, type DeepSeekConfig } from './deepseek.js';

export const llm = (ctx: Context, config: DeepSeekConfig = {}) => {
  const service = new DeepSeekLlm(ctx, config);
  ctx.set('llm', service);
};