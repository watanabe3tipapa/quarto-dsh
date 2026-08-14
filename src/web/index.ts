import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createApp, buildSystemPrompt } from '../app.js';
import { runAgent } from '../core/agent.js';
import type { AppContext } from '../core/context.js';

export interface WebConfig {
  port: number;
  cwd?: string;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk: Buffer) => {
      data += chunk;
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(payload);
}

const PAGE = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>quarto-dsh web</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; max-width: 960px; margin: 0 auto; }
  h1 { font-size: 1.3rem; }
  textarea { width: 100%; height: 320px; font-family: ui-monospace, monospace; font-size: 13px; }
  button { margin: 4px 4px 4px 0; padding: 6px 14px; }
  #output { white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: 12px; background: #111; color: #9f9; padding: 12px; border-radius: 6px; min-height: 80px; }
  input { padding: 6px 10px; margin: 4px 4px 4px 0; }
</style>
</head>
<body>
<h1>quarto-dsh web</h1>
<div>
  <label>対象ファイル <input id="file" value="index.qmd"></label>
  <label>作業ディレクトリ <input id="cwd" value="." size="30"></label>
</div>
<div>
  <button onclick="call('lint', {})">lint (検証)</button>
  <button onclick="call('scan', {})">scan (検査)</button>
  <button onclick="call('render', {})">render</button>
  <button onclick="call('preview', {})">preview</button>
</div>
<textarea id="editor" placeholder=".qmd の内容をここに貼り付け (scan のみ対象)"></textarea>
<div>
  <input id="task" size="60" placeholder="LLM タスク例: index.qmd を quarto lint で検証して修正する">
  <button onclick="chat()">chat (LLM)</button>
</div>
<pre id="output">ready</pre>
<script>
const base = (p) => '/api/' + p;
async function api(p, body) {
  const res = await fetch(base(p), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.json();
}
async function call(kind, extra) {
  const body = { cwd: document.getElementById('cwd').value, file: document.getElementById('file').value, ...extra };
  const out = document.getElementById('output');
  out.textContent = kind + ' ...';
  const res = await api(kind, body);
  out.textContent = typeof res === 'string' ? res : JSON.stringify(res, null, 2);
}
async function chat() {
  const out = document.getElementById('output');
  out.textContent = 'chat ...';
  const res = await api('chat', { task: document.getElementById('task').value });
  out.textContent = res.answer ?? JSON.stringify(res);
}
</script>
</body>
</html>`;

export async function startWeb(config: WebConfig): Promise<void> {
  const app = createApp();
  const cwd = config.cwd ?? process.cwd();

  const server = createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(PAGE);
        return;
      }
      if (req.method === 'POST' && req.url?.startsWith('/api/')) {
        const kind = req.url.slice('/api/'.length);
        const raw = await readBody(req);
        let body: unknown;
        try {
          body = raw ? JSON.parse(raw) : {};
        } catch {
          body = {};
        }
        await handleApi(app, cwd, kind, body, res);
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
    } catch (err) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
    }
  });

  server.listen(config.port, () => {
    console.log(`quarto-dsh web: http://127.0.0.1:${config.port}`);
  });
}

async function handleApi(
  app: AppContext,
  cwd: string,
  kind: string,
  body: unknown,
  res: ServerResponse,
): Promise<void> {
  const input = (body ?? {}) as Record<string, unknown>;
  const dir = (input.cwd as string | undefined) ?? cwd;
  const tctx = { cwd: dir, shell: app.shell };

  switch (kind) {
    case 'lint': {
      const result = await app.tools.execute('quarto-lint', {}, tctx);
      sendJson(res, 200, { ok: result.ok, issues: (result.value as { issues?: unknown }).issues });
      return;
    }
    case 'scan': {
      const result = await app.tools.execute(
        'quarto-scan',
        { file: input.file ?? 'index.qmd' },
        tctx,
      );
      sendJson(res, 200, { ok: result.ok, issues: (result.value as { issues?: unknown }).issues });
      return;
    }
    case 'render':
    case 'preview': {
      const result = await app.tools.execute(
        'quarto-render',
        { preview: kind === 'preview', target: input.target, cwd: dir },
        tctx,
      );
      sendJson(res, 200, result);
      return;
    }
    case 'chat': {
      const result = await runAgent(app, {
        systemPrompt: buildSystemPrompt(),
        cwd: dir,
        maxSteps: 10,
      });
      sendJson(res, 200, result);
      return;
    }
    default:
      sendJson(res, 404, { error: `unknown api: ${kind}` });
  }
}