# quarto-dsh

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-v0.1.4-blue.svg)](https://github.com/watanabe3tipapa/quarto-dsh/releases)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-live-blue.svg)](https://watanabe3tipapa.github.io/quarto-dsh/)
[![Issues](https://img.shields.io/github/issues/watanabe3tipapa/quarto-dsh.svg)](https://github.com/watanabe3tipapa/quarto-dsh/issues)
[![Build](https://img.shields.io/github/actions/workflow/status/watanabe3tipapa/quarto-dsh/deploy.yml?label=build)](https://github.com/watanabe3tipapa/quarto-dsh/actions)

**Quarto, automated. Accurately.**

quarto-dsh is a harness that supports Quarto editing and rendering — "accurately, and automatically." It fuses the technical essence of [quarto-pe](https://github.com/watanabe3tipapa/quarto-pe) (precise Quarto config and notation knowledge) and [deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) (an "Everything is a Plugin" agent framework).

It validates only real keys, inspects notation, and automates rendering — through three interfaces: CLI / Web UI / LSP.

[日本語](README.md) | [English](README_EN.md)

## Concept

### Why "dsh"

The name comes from "**d**eepseek-**s**eep-seek-**h**arness": it deeply explores (seep-seek) Quarto configuration and notation, then carries out editing and rendering as a harness.

Quarto is powerful, but its `_quarto.yml` keys are scattered across `project` / `format` / `website` / `book` / `execute`, and online information is polluted with non-existent syntax and incorrect commands. quarto-dsh catches those pitfalls by validating against **real keys based on official specs**, pointing out wrong config on the spot.

| Activity | quarto-dsh counterpart |
|---|---|
| Validate config keys | `quarto-dsh lint` validates `_quarto.yml` / front matter against real keys |
| Inspect body notation | `quarto-dsh scan` checks callout types, chunk options, cross-refs, and Divs |
| Automate rendering | `quarto-dsh render` runs quarto render / preview |
| Scaffold a project | `quarto-dsh project` expands a template |
| Delegate to an agent | `quarto-dsh chat` validates, fixes, and renders with an LLM |
| Autocomplete & diagnose in the editor | `quarto-dsh-lsp` supports `.qmd` / `_quarto.yml` |
| Publish | `quarto-dsh ci` generates GitHub Actions auto-deploy to GitHub Pages |

### Accuracy Comes First

`project.type` only accepts real values (default / website / book / manuscript). Non-existent syntax from earlier quarto-pe (article / blog / presentation, etc.) and non-existent commands (`quarto check project` / `quarto config`, etc.) are not included.

- **Validation of real keys** — the dictionary is frozen from quarto-pe references and managed independently
- **Zero-dependency automation** — rendering and validation run from CLI, Web UI, and LSP
- **Plugin architecture** — built on real Cordis (`@cordisjs/core`)

## Features

- **lint (config validation)**: validates `_quarto.yml` and front matter against real keys
- **scan (notation inspection)**: checks callout types, chunk options, cross-refs, and Div balance
- **render (rendering automation)**: runs quarto render / preview from CLI, agent, and CI
- **project (scaffolding)**: expands templates from 5 presets
- **chat (LLM agent)**: validates, fixes, and renders with DeepSeek
- **web (Web UI)**: lint / scan / render / preview / chat in the browser
- **LSP (editor support)**: autocompletion and diagnostics for `.qmd` / `_quarto.yml`
- **CI auto-publish**: one command generates GitHub Actions deployment config

## Installation

### Prerequisites

| Tool | Required version | Check command |
|---|---|---|
| [Quarto](https://quarto.org/docs/get-started/) | >= 1.3 | `quarto --version` |
| Node.js | >= 20 | `node --version` |
| pnpm | any | `pnpm --version` |

On macOS, install Quarto with `brew install quarto`.

### 1. Get the repository

```bash
git clone https://github.com/watanabe3tipapa/quarto-dsh.git
cd quarto-dsh
```

### 2. Build

```bash
pnpm install
pnpm build        # tsc + template copy
```

### 3. Use

```bash
quarto-dsh lint          # validate _quarto.yml against real keys
quarto-dsh scan index.qmd
quarto-dsh render        # run quarto render
```

For the LLM agent, set `DEEPSEEK_API_KEY`:

```bash
export DEEPSEEK_API_KEY=sk-...
quarto-dsh chat "validate index.qmd with quarto lint and fix it"
```

## CLI

```sh
quarto-dsh lint [dir]                        # validate _quarto.yml & qmd front matter against real keys
quarto-dsh scan <file.qmd> [dir]             # inspect notation (callout/chunk options/cross-refs/Div)
quarto-dsh render [target] [--profile P]     # run quarto render
quarto-dsh project <template> <name>         # scaffold a project from a template
quarto-dsh ci [--dir site]                   # generate GitHub Pages auto-deploy config
quarto-dsh chat "<task>"                     # run a task with the LLM agent (DEEPSEEK_API_KEY)
quarto-dsh web [--port 3080]                 # Web UI
quarto-dsh list-templates                    # list templates
quarto-dsh help                              # show this help
```

## LSP

Register `quarto-dsh-lsp` as an LSP server in your editor to get, for `.qmd` and `_quarto.yml`:

- **Completion** — YAML keys / Q markdown notation / chunk options
- **Diagnostics** — callout types, chunk options, cross-refs, Div balance, non-existent keys

## Knowledge layer

The quarto-pe knowledge is frozen and independently managed as dictionaries in `src/knowledge/`.

- `yaml-keys.json` — real `_quarto.yml` keys (project / website / book / format / execute / vars / ...)
- `notation.json` — 22 Q markdown notation items
- `templates/` — config & project presets (academic-paper / website-blog / revealjs-slides / parameterized-report / project-default / ci-github-pages)

Re-fetch the source with `pnpm extract-knowledge` (`scripts/extract-quarto-pe.ts`).

## Architecture

```
src/
  core/      Cordis core: append-only session log / capability seams (llm·shell·tools) / agent loop
  llm/       DeepSeek adapter (streaming, tool_calls accumulation)
  shell/     local shell (runs quarto CLI)
  tools/     quarto-render / quarto-lint / quarto-scan / quarto-project
  knowledge/ frozen dictionaries + templates
  cli/       CLI entry
  web/       zero-dependency HTTP server + single HTML UI
  lsp/       minimal LSP server (stdio)
  ci/        GitHub Actions config generation
```

## Documentation

- [Published site (LP + tutorials)](https://watanabe3tipapa.github.io/quarto-dsh/) — install, lint / scan / render / project / chat / web / LSP / CI guides
- [DEV-MEMO](DEV-MEMO.md) — development notes
- [CHANGELOG](CHANGELOG.md) — change history

## Tests

```sh
pnpm test        # 19 tests
pnpm typecheck
```

## License

Distributed under the MIT License — see the [LICENSE](LICENSE) file for details.

## Contact

GitHub: [https://github.com/watanabe3tipapa/quarto-dsh](https://github.com/watanabe3tipapa/quarto-dsh)

Published site: [https://watanabe3tipapa.github.io/quarto-dsh/](https://watanabe3tipapa.github.io/quarto-dsh/)