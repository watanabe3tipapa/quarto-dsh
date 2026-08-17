# quarto-dsh

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-v0.1.4-blue.svg)](https://github.com/watanabe3tipapa/quarto-dsh/releases)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-live-blue.svg)](https://watanabe3tipapa.github.io/quarto-dsh/)
[![Issues](https://img.shields.io/github/issues/watanabe3tipapa/quarto-dsh.svg)](https://github.com/watanabe3tipapa/quarto-dsh/issues)
[![Build](https://img.shields.io/github/actions/workflow/status/watanabe3tipapa/quarto-dsh/deploy.yml?label=build)](https://github.com/watanabe3tipapa/quarto-dsh/actions)

**Quarto、自動化。正確に。**

quarto-dsh は、Quarto の編集・レンダリングを「正確に・自動で」支えるハーネスです。[quarto-pe](https://github.com/watanabe3tipapa/quarto-pe)（Quarto の正確な設定・記法知識）と [deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)（「Everything is a Plugin」のエージェント基盤）の技術エッセンスを融合しました。

実在キーだけを検証し、記法を検査し、レンダリングを自動化します。CLI / Web UI / LSP の 3 つの顔を持ちます。

[日本語](README.md) | [English](README_EN.md)

## コンセプト

### なぜ「dsh」なのか

「**d**eepseek-**s**eep-seek-**h**arness」に由来します。Quarto の設定や記法を「深く探索（seep-seek）」し、エージェント基盤（harness）として編集・レンダリングを遂行します。

Quarto は高機能な一方、`_quarto.yml` のキーは `project` / `format` / `website` / `book` / `execute` などに散在し、ネット上の情報には実在しない記法や誤ったコマンドも混ざっています。quarto-dsh はその罠を **公式仕様に基づく実在キー** で検証し、間違った設定を「その場で」指摘します。

| 営み | quarto-dsh の対応物 |
|---|---|
| 設定キーを検証する | `quarto-dsh lint` が `_quarto.yml` / front matter を実在キーで検証 |
| 本文の記法を検査する | `quarto-dsh scan` が callout 型・チャンクオプション・相互参照・Div を検査 |
| レンダリングを自動化する | `quarto-dsh render` が quarto render / preview を実行 |
| プロジェクトを作成する | `quarto-dsh project` がテンプレートから雛形を展開 |
| エージェントに依頼する | `quarto-dsh chat` が LLM で検証・修正・レンダリングを遂行 |
| エディタで補完・診断 | `quarto-dsh-lsp` が `.qmd` / `_quarto.yml` を支援 |
| 公開する | `quarto-dsh ci` が GitHub Actions による GitHub Pages 自動デプロイを生成 |

### 正確さが命

`project.type` は実在値のみ（default / website / book / manuscript）。旧 quarto-pe に含まれていた実在しない記法（article / blog / presentation など）や実在しないコマンド（`quarto check project` / `quarto config` など）は収録していません。

- **実在キーの検証** — 辞書は quarto-pe のリファレンスを基に凍結し独立管理
- **ゼロ依存の自動化** — レンダリング・検証を CLI / Web UI / LSP のすべてから実行
- **プラグイン型アーキテクチャ** — 実物の Cordis（`@cordisjs/core`）上に構築

## 特徴

- **lint（設定検証）**: `_quarto.yml` と front matter を実在キーで検証
- **scan（記法検査）**: callout 型・チャンクオプション・相互参照・Div の開閉を検査
- **render（レンダリング自動化）**: quarto render / preview を CLI・エージェント・CI から実行
- **project（プロジェクト生成）**: 5 種のテンプレートから雛形を展開
- **chat（LLM エージェント）**: DeepSeek で検証・修正・レンダリングを遂行
- **web（Web UI）**: ブラウザで lint / scan / render / preview / chat
- **LSP（エディタ連携）**: 補完と診断を `.qmd` / `_quarto.yml` で提供
- **CI 自動公開**: GitHub Actions のデプロイ設定をコマンド一発で生成

## インストール

### 前提条件

| ツール | 必要バージョン | 確認コマンド |
|---|---|---|
| [Quarto](https://quarto.org/docs/get-started/) | >= 1.3 | `quarto --version` |
| Node.js | >= 20 | `node --version` |
| pnpm | 任意 | `pnpm --version` |

macOS では `brew install quarto` で Quarto を揃えられます。

### 1. リポジトリを取得する

```bash
git clone https://github.com/watanabe3tipapa/quarto-dsh.git
cd quarto-dsh
```

### 2. ビルドする

```bash
pnpm install
pnpm build        # tsc + テンプレートコピー
```

### 3. 使う

```bash
quarto-dsh lint          # _quarto.yml を実在キーで検証
quarto-dsh scan index.qmd
quarto-dsh render        # quarto render を実行
```

LLM エージェントは `DEEPSEEK_API_KEY` を設定して:

```bash
export DEEPSEEK_API_KEY=sk-...
quarto-dsh chat "index.qmd を quarto lint で検証して修正して"
```

## CLI

```sh
quarto-dsh lint [dir]                        # _quarto.yml と qmd front matter を実在キーで検証
quarto-dsh scan <file.qmd> [dir]             # 記法検査 (callout/chunk オプション/相互参照/Div)
quarto-dsh render [target] [--profile P]     # quarto render を実行
quarto-dsh project <template> <name>         # テンプレートからプロジェクトを作成
quarto-dsh ci [--dir site]                   # GitHub Pages 自動デプロイ設定を生成
quarto-dsh chat "<task>"                     # LLM エージェントでタスクを遂行 (DEEPSEEK_API_KEY)
quarto-dsh web [--port 3080]                 # Web UI
quarto-dsh list-templates                    # テンプレート一覧
quarto-dsh help                              # このヘルプ
```

## LSP

`quarto-dsh-lsp` をエディタの LSP サーバーとして登録すると、`.qmd` と `_quarto.yml` で:

- **補完** — YAMLキー / Q markdown 記法 / チャンクオプション
- **診断** — callout 型・チャンクオプション・相互参照・Div の開閉・実在しないキー

## 知識層

`src/knowledge/` に quarto-pe の知識を辞書として凍結・独立管理しています。

- `yaml-keys.json` — `_quarto.yml` の実在キー（project / website / book / format / execute / vars / ...）
- `notation.json` — Q markdown 記法 22 種
- `templates/` — 設定・プロジェクト雛形（academic-paper / website-blog / revealjs-slides / parameterized-report / project-default / ci-github-pages）

出典の再取得は `pnpm extract-knowledge`（`scripts/extract-quarto-pe.ts`）で行います。

## アーキテクチャ

```
src/
  core/      Cordis 上の中核: セッションログ(append-only) / 能力シーム(llm・shell・tools) / エージェントループ
  llm/       DeepSeek アダプタ (streaming, tool_calls 累積)
  shell/     ローカルシェル (quarto CLI 実行)
  tools/     quarto-render / quarto-lint / quarto-scan / quarto-project
  knowledge/ 凍結辞書 + テンプレート
  cli/       CLI エントリ
  web/       ゼロ依存の HTTP サーバー + 単一 HTML UI
  lsp/       ミニマル LSP サーバー (stdio)
  ci/        GitHub Actions 設定生成
```

## ドキュメント

- [公開サイト（LP + チュートリアル）](https://watanabe3tipapa.github.io/quarto-dsh/) — インストール・lint / scan / render / project / chat / web / LSP / CI の使い方
- [DEV-MEMO](DEV-MEMO.md) — 開発メモ
- [CHANGELOG](CHANGELOG.md) — 変更履歴

## テスト

```sh
pnpm test        # 19 tests
pnpm typecheck
```

## ライセンス

MITライセンス — 詳細は [LICENSE](LICENSE) ファイルを参照してください。

## 連絡先

GitHub: [https://github.com/watanabe3tipapa/quarto-dsh](https://github.com/watanabe3tipapa/quarto-dsh)

公開サイト: [https://watanabe3tipapa.github.io/quarto-dsh/](https://watanabe3tipapa.github.io/quarto-dsh/)