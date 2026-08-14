# CHANGELOG

## [0.1.0] - 2026-08-14

初期実装。

### Added
- **コア基盤**: Cordis(`@cordisjs/core`) を基盤にしたプラグイン構成。セッションログ(append-only JSONL・フォーク・復元)、能力シーム(`ctx.llm` / `ctx.shell` / `ctx.tools`)、`bootProfile` によるプラグイン合成。
- **知識層**: quarto-pe から取り込み・凍結した `yaml-keys.json`(実在キー辞書) / `notation.json`(Q markdown 記法) / テンプレート集。`scripts/extract-quarto-pe.ts` で出典管理。
- **ツール**: `quarto-render`(quarto CLI 実行) / `quarto-lint`(_quarto.yml・front matter の実在キー検証) / `quarto-scan`(callout・チャンクオプション・相互参照・Div 検査) / `quarto-project`(テンプレートからスキャフォールド)。
- **LLM**: DeepSeek アダプタ(streaming、tool_calls 引数のストリーム累積)。
- **エージェントループ**: step/turn 形式のループ。ツール実行をセッションログに記録。
- **CLI**: lint / scan / render / project / ci / chat / web / list-templates。
- **Web UI**: ゼロ依存 Node HTTP サーバー + lint/scan/render/chat の操作画面。
- **LSP**: stdio ミニマル LSP。補完(YAMLキー・記法)と診断(callout・チャンク・相互参照・実在しないキー)。
- **CI**: GitHub Pages 自動デプロイ用ワークフロー生成(`quarto-dsh ci`)。
- **テスト**: 19 tests(セッション / 知識 / 検証 / ツール)。

### Notes
- `project.type` は実在値のみ(default / website / book / manuscript)。旧 quarto-pe の誤記(article / blog / presentation)は収録しない。
- `quarto check project` / `quarto config` 等の実在しないコマンドは収録しない。