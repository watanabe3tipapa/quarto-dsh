import { knowledge, getChunkOptions } from '../knowledge/index.js';
import { scanQmd } from '../tools/quarto-scan.js';
import { validateQuartoYaml, type LintIssue } from '../tools/validate.js';

const MAX_LENGTH = 4 * 1024 * 1024;

function send(msg: unknown): void {
  const payload = JSON.stringify(msg);
  process.stdout.write(
    `Content-Length: ${Buffer.byteLength(payload)}\r\n\r\n${payload}`,
  );
}

function uriToPath(uri: string): string {
  if (uri.startsWith('file://')) {
    return decodeURIComponent(uri.slice('file://'.length));
  }
  return uri;
}

function isQuartoYaml(path: string): boolean {
  return /_quarto\.(yml|yaml)$/.test(path);
}

function isQmd(path: string): boolean {
  return path.endsWith('.qmd') || path.endsWith('.md');
}

function suggestYamlKeys(prefix: string): string[] {
  const all = [
    ...Object.keys(knowledge.yamlKeys.topLevel),
    ...Object.keys(knowledge.yamlKeys.commonMetadata),
    ...Object.keys(knowledge.yamlKeys.formats).flatMap((fmt) =>
      Object.keys(
        (knowledge.yamlKeys.formats as Record<string, Record<string, unknown>>)[fmt],
      ).map((k) => k),
    ),
    ...Object.keys(knowledge.yamlKeys.execute),
  ];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const key of all) {
    if (key.startsWith(prefix) && !seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  return out;
}

function suggestNotation(prefix: string): Array<{ label: string; detail: string }> {
  const out: Array<{ label: string; detail: string }> = [];
  for (const n of knowledge.notation.notations) {
    if (n.syntax.startsWith(prefix)) {
      out.push({ label: n.syntax, detail: `${n.name}: ${n.description}` });
    }
  }
  for (const option of getChunkOptions()) {
    if (option.startsWith(prefix)) {
      out.push({ label: option, detail: 'チャンクオプション (#| で使用)' });
    }
  }
  return out;
}

function scanDiagnostics(path: string, text: string): LintIssue[] {
  if (isQuartoYaml(path)) {
    const res = validateQuartoYaml(text, path);
    return res.issues;
  }
  if (isQmd(path)) {
    return scanQmd(text, path).map((s) => ({
      file: s.file,
      path: `line ${s.line}`,
      message: s.message,
      severity: s.severity,
    }));
  }
  return [];
}

function handleMessage(msg: unknown): void {
  const req = msg as { id?: number; method: string; params?: Record<string, unknown> };
  const method = req.method;

  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id: req.id,
      result: {
        capabilities: {
          textDocumentSync: { openClose: true, change: 1 },
          completionProvider: { triggerCharacters: ['#', '{', '.', '@'] },
        },
        serverInfo: { name: 'quarto-dsh', version: '0.1.0' },
      },
    });
    return;
  }

  if (method === 'shutdown') {
    send({ jsonrpc: '2.0', id: req.id, result: null });
    return;
  }

  if (method === 'exit') {
    process.exit(0);
    return;
  }

  if (method === 'textDocument/didOpen') {
    const params = req.params as { textDocument: { uri: string; text?: string } };
    openDocs.set(params.textDocument.uri, params.textDocument.text ?? '');
    publishDiagnostics(params.textDocument.uri);
    return;
  }

  if (method === 'textDocument/didChange') {
    const params = req.params as {
      textDocument: { uri: string };
      contentChanges?: Array<{ text: string }>;
    };
    const change = params.contentChanges?.[0]?.text;
    if (change !== undefined) {
      openDocs.set(params.textDocument.uri, change);
    }
    publishDiagnostics(params.textDocument.uri);
    return;
  }

  if (method === 'textDocument/completion') {
    const params = req.params as {
      textDocument: { uri: string };
      position: { line: number; character: number };
    };
    const path = uriToPath(params.textDocument.uri);
    const text = openDocs.get(params.textDocument.uri) ?? '';
    const lineText = text.split('\n')[params.position.line] ?? '';
    const prefix = lineText.slice(0, params.position.character);
    const items: Array<{ label: string; detail?: string }> = [];
    if (isQuartoYaml(path)) {
      for (const key of suggestYamlKeys(prefix)) {
        items.push({ label: key, detail: `quarto-dsh: ${key}` });
      }
    } else if (isQmd(path)) {
      for (const n of suggestNotation(prefix)) {
        items.push({ label: n.label, detail: n.detail });
      }
    }
    send({ jsonrpc: '2.0', id: req.id, result: { isIncomplete: false, items } });
    return;
  }
}

function publishDiagnostics(uri: string): void {
  const path = uriToPath(uri);
  const text = openDocs.get(uri) ?? '';
  const issues = scanDiagnostics(path, text);
  send({
    jsonrpc: '2.0',
    method: 'textDocument/publishDiagnostics',
    params: {
      uri,
      diagnostics: issues.map((issue) => {
        const lineMatch = issue.path.match(/line (\d+)/);
        const line = lineMatch ? Number(lineMatch[1]) - 1 : 0;
        return {
          range: {
            start: { line, character: 0 },
            end: { line, character: 0 },
          },
          severity: issue.severity === 'error' ? 1 : issue.severity === 'warning' ? 2 : 3,
          message: issue.message,
          source: 'quarto-dsh',
        };
      }),
    },
  });
}
let buffer = Buffer.alloc(0);

process.stdin.on('data', (chunk: Buffer) => {
  buffer = Buffer.concat([buffer, chunk]);
  for (;;) {
    const headerEnd = buffer.indexOf('\r\n\r\n');
    if (headerEnd === -1) break;
    const headers = buffer.slice(0, headerEnd).toString();
    const match = headers.match(/Content-Length:\s*(\d+)/i);
    if (!match) {
      buffer = buffer.subarray(headerEnd + 4);
      continue;
    }
    const length = Number(match[1]);
    if (length > MAX_LENGTH) {
      buffer = buffer.subarray(headerEnd + 4);
      continue;
    }
    const bodyStart = headerEnd + 4;
    if (buffer.length < bodyStart + length) break;
    const body = buffer.subarray(bodyStart, bodyStart + length).toString();
    buffer = buffer.subarray(bodyStart + length);
    handleMessage(JSON.parse(body));
  }
});

const openDocs = new Map<string, string>();

process.stdin.on('end', () => process.exit(0));