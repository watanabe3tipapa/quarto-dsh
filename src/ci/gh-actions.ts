import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CI_TEMPLATE_DIR = fileURLToPath(
  new URL('../knowledge/templates/ci/', import.meta.url),
);

export interface CiScaffoldOptions {
  projectDir?: string;
}export interface CiScaffoldResult {
  ok: boolean;
  files: string[];
  error?: string;
}

export function scaffoldCi(cwd: string, options: CiScaffoldOptions = {}): CiScaffoldResult {
  const destWorkflow = join(cwd, '.github/workflows/deploy.yml');
  if (existsSync(destWorkflow)) {
    return { ok: false, files: [], error: `既に存在します: ${destWorkflow}` };
  }

  const projectDir = options.projectDir ?? '';
  const renderTarget = projectDir || '.';
  const sitePath = projectDir ? join(projectDir, '_site') : '_site';

  const templatePath = join(CI_TEMPLATE_DIR, '.github/workflows/deploy.yml');
  const template = readFileSync(templatePath, 'utf-8');
  const workflow = template
    .replaceAll('{{RENDER_TARGET}}', renderTarget)
    .replaceAll('{{SITE_PATH}}', sitePath);

  mkdirSync(join(cwd, '.github/workflows'), { recursive: true });
  writeFileSync(destWorkflow, workflow);
  return { ok: true, files: ['.github/workflows/deploy.yml'] };
}