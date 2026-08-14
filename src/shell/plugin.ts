import { Context } from '@cordisjs/core';
import { LocalShell } from './local.js';

export const shell = (ctx: Context) => {
  const service = new LocalShell(ctx);
  ctx.set('shell', service);
};