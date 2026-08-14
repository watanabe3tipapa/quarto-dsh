import type { ToolContext } from '../core/tools.js';
import type { ShellService } from '../core/shell.js';

export interface QuartoToolContext extends ToolContext {
  shell: ShellService;
}

export interface FileIO {
  readFile(file: string): string;
  writeFile(file: string, content: string): void;
  exists(file: string): boolean;
  listFiles(dir: string): string[];
  isDirectory(file: string): boolean;
  makeDir(file: string): void;
}