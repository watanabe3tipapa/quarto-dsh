# quarto-dsh

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-v0.1.4-blue.svg)](https://github.com/watanabe3tipapa/quarto-dsh/releases)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-live-blue.svg)](https://watanabe3tipapa.github.io/quarto-dsh/)
[![Issues](https://img.shields.io/github/issues/watanabe3tipapa/quarto-dsh.svg)](https://github.com/watanabe3tipapa/quarto-dsh/issues)
[![Build](https://img.shields.io/github/actions/workflow/status/watanabe3tipapa/quarto-dsh/deploy.yml?label=build)](https://github.com/watanabe3tipapa/quarto-dsh/actions)

**Quarto、自動化。正確に。**

quarto-dsh は、Quarto の編集・レンダリングを「正確に・自動で」支えるハーネスです。quarto-pe（Quarto の正確な設定・記法知識）と deepseek-harness（エージェント基盤）の技術要素を統合し、設定キーと記法を公式仕様に基づいて検証・修正し、レンダリングを自動化するためのツール群を提供します。CLI、Web UI、LSP の三つのインターフェースを備えます。

[日本語](README.md) | [English](README_EN.md)

概要・主な用途

- _quarto.yml と front matter の実在キー検証（lint）_
- Q Markdown 記法・チャンク・相互参照・Div の検査（scan）
- quarto render / preview の自動化（render）
- テンプレートからのプロジェクト生成（project）
- DeepSeek ベースのエージェントによる検証・修正・レンダリング（chat）
- Web ブラウザでの操作（web）
- エディタ連携用の LSP（quarto-dsh-lsp）

コンセプト

Quarto の設定キーや記法は公式仕様がある一方で、ネット上には実在しないキーや誤った例が混在します。quarto-dsh は実在するキーだけを辞書化して検証し、誤った設定をその場で指摘・修正支援します。知識層は quarto-pe のリファレンスに基づき凍結・独立管理されています。

主な機能（概要）

- lint: `_quarto.yml` と front matter を実在キーで検証
- scan: callout 型、チャンクオプション、相互参照、Div の開閉などの本文記法検査
- render: Quarto の render / preview を自動実行（CLI・エージェント・CI から利用可能）
- project: 複数テンプレートからプロジェクト雛形を生成
- chat: DeepSeek エージェントで検証・修正・レンダリングを実行（DEEPSEEK_API_KEY を利用）
- web: ブラウザベースの UI で lint/scan/render/preview/chat を操作
- LSP: `.qmd` / `_quarto.yml` の補完と診断を提供
- CI: GitHub Actions による GitHub Pages 自動デプロイ設定の生成

インストールと開始（事実に基づく手順）

前提条件

| ツール | 必要バージョン | 確認コマンド |
|---|---:|---|
| Quarto | >= 1.3 | `quarto --version` |
| Node.js | >= 20 | `node --version` |
| pnpm | 任意 | `pnpm --version` |

（注）macOS では `brew install quarto` で Quarto を入手できます（公式手順を参照してください）。

取得とビルド

リポジトリをクローンしてビルドします。

```bash
git clone https://github.com/watanabe3tipapa/quarto-dsh.git
cd quarto-dsh
pnpm install
pnpm build        # tsc + テンプレートコピー
```

基本的な利用例

```bash
quarto-dsh lint          # _quarto.yml を実在キーで検証
quarto-dsh scan index.qmd
quarto-dsh render        # quarto render を実行
```

DeepSeek を使う chat 機能は環境変数で API キーを与えて実行します（環境変数名は README に示されています）。

CLI（コマンド一覧、README に記載の通り）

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

LSP（エディタ連携）

`quarto-dsh-lsp` をエディタの LSP サーバーとして登録すると、`.qmd` と `_quarto.yml` に対して以下を提供します：

- 補完 — YAMLキー / Q Markdown 記法 / チャンクオプション
- 診断 — callout 型・チャンクオプション・相互参照・Div の開閉・実在しないキー

知識層とテンプレート

src/knowledge/ に quarto-pe の知識を辞書として凍結・独立管理しています。主な内容（ファイル名はリポジトリの記載に基づく）：

- yaml-keys.json — `_quarto.yml` の実在キー
- notation.json — Q Markdown 記法の定義
- templates/ — プロジェクト雛形（複数テンプレートを含む）

知識の再取得は提供されているスクリプトで行えます（package.json の scripts を参照）。

アーキテクチャ（概略）

主なディレクトリと役割（リポジトリ内の構成を要約）：

- src/core/      — Cordis 上の中核（セッションログ、能力シーム、エージェントループ）
- src/llm/       — DeepSeek アダプタ
- src/shell/     — ローカルシェル（Quarto CLI 実行）
- src/tools/     — 渡された機能（quarto-render / quarto-lint / quarto-scan / quarto-project 等）
- src/knowledge/ — 凍結辞書とテンプレート
- src/cli/       — CLI エントリ
- src/web/       — 単一 HTML の Web UI と HTTP サーバー
- src/lsp/       — ミニマル LSP サーバー
- src/ci/        — GitHub Actions 設定生成

ドキュメント

- 公開サイト（LP + チュートリアル）: https://watanabe3tipapa.github.io/quarto-dsh/ — インストールや各機能のより詳細な使い方
- 開発メモ: DEV-MEMO.md
- 変更履歴: CHANGELOG.md

テストと型チェック

リポジトリにはテストと型チェック用のスクリプトが用意されています（package.json に記載）。

```sh
pnpm test        # テストを実行
pnpm typecheck   # 型チェック
```

開発状態

- バージョンはパッケージ定義とバッジに基づき v0.1.4（リリースやタグはリポジトリ参照）
- Node.js >= 20 を想定したビルド・実行環境

ライセンス

MIT ライセンス（詳細は LICENSE ファイルを参照してください）。

連絡先・関連リンク

- リポジトリ: https://github.com/watanabe3tipapa/quarto-dsh
- 公開サイト: https://watanabe3tipapa.github.io/quarto-dsh/
- quarto-pe（知識元）: https://github.com/watanabe3tipapa/quarto-pe
- deepseek-harness（エージェント基盤の参照先）: https://github.com/deepseek-ai/deepseek-harness
