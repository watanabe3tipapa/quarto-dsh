import { Context } from '@cordisjs/core';
import { quartoRender } from './quarto-render.js';
import { quartoLint } from './quarto-lint.js';
import { quartoScan } from './quarto-scan.js';
import { quartoProject } from './quarto-project.js';
import type { AppContext } from '../core/context.js';

export const tools = (ctx: Context) => {
  const app = ctx as unknown as AppContext;
  ctx.effect(() => app.tools.register(quartoRender));
  ctx.effect(() => app.tools.register(quartoLint));
  ctx.effect(() => app.tools.register(quartoScan));
  ctx.effect(() => app.tools.register(quartoProject));
};