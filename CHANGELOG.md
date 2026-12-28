# CHANGELOG

## [0.1.5] - 2026-12-28

サイトのテーマを Quarto Editor PE のデザインへ寄せ、Brothers頁の版数表記を是正し、チュートリアル本文を能動態スタイルへ書き換えた。

### Changed

- **テーマ統一**: サイト全体のテーマを Quarto Editor PE のデザイン（ダークナビバー・青アクセント・方眼紙背景）へ寄せた
- **Brothers**: 版数表を実版数へ是正した（quarto-pe v0.0.10 / quarto-plus v0.3.5 / quarto-dsh v0.1.5）

### Fixed

- チュートリアルの受動表現を能動態へ書き換えた

## [0.1.4] - 2026-08-17

「Brothers」カテゴリーの新設（quarto 三兄弟の紹介）と、Kitesurf × Quarto 情報収集の解説記事。

### Added
- **Brothers カテゴリー**: ナビバーにトップレベル `Brothers` ドロップダウンを新設（`応用・連携 → REPORT → Brothers` の順）。`site/brothers/` 配下に紹介ページ群を配置。
- **`brothers/index.qmd`**: 三兄弟（quarto-pe=知る / quarto-plus=統合 / quarto-dsh=自動化）のコンセプト・比較表・使い分け指針・補完関係の解説ページ。各記事へのリンクカード 3 枚。
- **個別解説記事 3 本**: `quarto-pe.qmd`（リファレンス・特徴・長所短所）/ `quarto-plus.qmd`（多形式統合パイプライン・34 種テンプレート・長所短所・「調整中」の明記）/ `quarto-dsh.qmd`（コマンド群・長所短所・既存チュートリアルへの導線）。
- **LP に「Brothers」セクション**: `index.qmd` に 3 枚のリンクカード（KNOW / INTEGRATE / AUTOMATE）を追加。
- **`tutorial/kitesurf-quarto.qmd`**: Quarto × quarto-dsh × Kitesurf で情報収集を自動化する詳細解説記事（Quick Actions / CDP / MCP、lint / scan / chat、cron 定期収集の CI 例）。「応用・連携」メニューに追加。

### Changed
- ナビバーを再構成: `チュートリアル → 応用・連携 → REPORT → Brothers → GitHub`（REPORT と Brothers の位置を入れ替え）。

## [0.1.3] - 2026-08-17

REPORT カテゴリーの新設と Cloudflare Kitesurf 評価レポートの追加。

### Added
- **REPORT カテゴリー**: ナビバーにトップレベル `REPORT` ドロップダウンを新設。`site/report/` 配下にレポートページを配置する運用を開始。
- **`report/kitesurf.qmd`**: Cloudflare Kitesurf(ステートレス・サーバーレスブラウザ)の評価・考察レポート。主な特徴・LP 解析への活用手順・悪用可能性の考察・推奨対策を収録。LP(`index.qmd`)にもリンクカードを追加。
- **REPORT 運用規約**を DEV-MEMO に追記(冒頭免責・出典更新情報セクション・事実と考察の分離・未検証数値の「要検証」注記)。

### Changed
- レポートの数値・仕様を Cloudflare 公式情報(公式 Docs / Blog / Changelog)で裏付け(3〜7 倍の CPU・メモリ削減、235,000 超の WPT 合格、`browser=kitesurf`、video/WebGL/実 TLS 非対応、wall time 約 1.7〜1.8 倍遅い)。
- 「考察である」ことを冒頭の callout-note と脅威セクションの callout-warning で明示。

## [0.1.2] - 2026-08-15

サイトのチュートリアル拡充とナビ再構成。

### Added
- **チュートリアル 3 ページ追加**: `kimi3-harness.qmd`(Kimi K3 × Harness 統合) / `sakana-harness.qmd`(Sakana AI × Harness 統合) / `mcp-to-quarto.qmd`(行政手続データ MCP サーバー × Quarto)。
- 各ページは公式ドキュメントで裏付けし、実在しない仕様(API エンドポイント・モデル名・出力形式)を修正。「応用のヒント」としての位置づけと免責を明記。

### Changed
- ナビを再構成: Quarto navbar はサブメニュー(3 階層)非対応のため、「チュートリアル」(基本 9 件)と「応用・連携」(5 件)のトップレベル 2 ドロップダウンに分割。
- チュートリアル計 15 ページ。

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