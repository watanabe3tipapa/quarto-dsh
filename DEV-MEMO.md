# DEV-MEMO

quarto-dsh 開発メモ。

## 方針

- quarto-pe と deepseek-harness の技術エッセンスを融合した、Quarto 編集・レンダリング強化ツール。
- deepseek-harness のモノレポは採用せず、プラグインアーキテクチャの思想のみ借用。
- プラグイン基盤は実物の Cordis を npm 依存として使用。
- LLM は DeepSeek 固定アダプタ。
- 知識層（YAMLキー辞書・記法辞書・テンプレート）は quarto-pe から取り込み・凍結し、独立管理する。
- インターフェースは CLI / Web UI / LSP すべてを実装。

## 実装ログ

### 2026-08-14

- PLAN.md を削除し、本 DEV-MEMO.md を新規作成。
- Phase 1 完了:
  - `package.json` / `tsconfig.json` 初期化。pnpm + TypeScript(ESM, strict)。
  - 依存: `@cordisjs/core@3.18.1`(プラグイン基盤), `cosmokit`。dev: `typescript`, `tsx`, `vitest`。
  - `src/core/brand.ts` — ブランド型(`SessionId`, `ToolId`)。
  - `src/core/session.ts` — append-only セッションログ(JSONL永続化・フォーク・復元)。
  - `src/core/llm.ts` — `LlmService` 能力シーム(抽象Service, `ctx.llm`)。
  - `src/core/shell.ts` — `ShellService` 能力シーム(抽象Service, `ctx.shell`)。
  - `src/core/tools.ts` — `ToolRegistry`(能力シーム `ctx.tools`) + `tools/pre-execute` / `tools/post-execute` イベント宣言。
  - `src/core/context.ts` — `AppContext`(llm / shell / tools / sessions を型付き公開)。
  - `src/core/boot.ts` — `core` プラグイン(サービス初期化) + `bootProfile`(profile合成)。
  - `tests/session.test.ts` — セッションログの追加・フォーク・復元を検証(3 passed)。
  - `pnpm typecheck` / `pnpm test` 通過。

次: Phase 2(知識層 辞書JSON生成)。

### Phase 2 完了

- `src/knowledge/yaml-keys.json` — `_quarto.yml` 実在キー辞書(topLevel / commonMetadata / formats / execute / chunkOptions / commands / projectTypes / calloutTypes)。quarto-pe reference.qmd を基に凍結。
  - `project.type` は実在値のみ(default/website/book/manuscript)。誤記(article/blog/presentation)は収録しない。
- `src/knowledge/notation.json` — Q markdown 記法辞書(22記法, callouts, crossReferences, layoutClasses, latexMath)。
- `src/knowledge/templates/` — テンプレート集(academic-paper / website-blog / revealjs-slides / parameterized-report / project-default)。
- `src/knowledge/index.ts` — 知識ベースローダ + 検証ヘルパ(isKnownTopLevelKey 等)。JSON import は `with { type: 'json' }`。
- `scripts/extract-quarto-pe.ts` — 出典ソース取得スクリプト(provenance 管理)。
- `tests/knowledge.test.ts` — キー検証・凍結値の妥当性を検証(4 passed)。
- `pnpm build` で JSON が lib/ にコピーされることを確認。

次: Phase 3(DeepSeekアダプタ + shell + ツール4種)。

### Phase 3 完了

- `src/llm/deepseek.ts` — DeepSeek `chat/completions` ストリーミングアダプタ。tool_calls の引数を index 単位で累積し、finish 時に確定。`DEEPSEEK_API_KEY` / `DEEPSEEK_BASE_URL` 対応。
- `src/shell/local.ts` — ローカルシェル(`LocalShell`)で quarto CLI を spawn。
- `src/tools/validate.ts` — `_quarto.yml` / front matter の実在キー検証。enum 値・未知キー・YAML パースエラーを検出。
- `src/tools/quarto-render.ts` — `quarto render` / `quarto preview` 実行。
- `src/tools/quarto-lint.ts` — 辞書を使った YAML 検証 + qmd front matter スキャン。
- `src/tools/quarto-scan.ts` — callout 型・チャンクオプション・相互参照・Div 開閉の検査。
- `src/tools/quarto-project.ts` — テンプレートからのスキャフォールド(`resolve` で絶対パス修正済み)。
- `src/core/agent.ts` — step/turn 型エージェントループ。`agent/step` / `agent/tool` をセッションログへ記録。
- `src/llm/plugin.ts` / `src/shell/plugin.ts` — サービスを `ctx.set` で登録するプラグイン。
- `src/app.ts` — `createApp()` で core/shell/tools/llm を一括配線。`buildSystemPrompt()` が知識を注入。
- **重要**: Cordis の Service は `new Service(ctx)` だけでは `ctx.<name>` に登録されない。`ctx.set('name', instance)` が必須。
- テスト: validate(7) / tools(5) 追加。

### Phase 4 完了

- `src/cli/index.ts` — `quarto-dsh lint/scan/render/project/ci/chat/web/list-templates/help`。`--port` 対応。
- `src/web/index.ts` — ゼロ依存 Node HTTP サーバー + 単一 HTML UI。`/api/lint|scan|render|preview|chat`。
- `src/lsp/index.ts` — stdio ミニマル LSP。Content-Length ヘッダー解析、completionProvider(YAMLキー/記法)、didOpen/didChange → publishDiagnostics。openDocs で文書状態を管理。
- 動作確認: CLI lint/scan/project、web(lint API)、LSP(initialize / completion / diagnostics)。

### Phase 5 完了

- `src/knowledge/templates/ci/` — GitHub Pages 自動デプロイ用ワークフロー(GitHub Actions)テンプレート。
- `src/ci/gh-actions.ts` — `scaffoldCi()` が `.github/workflows/deploy.yml` を生成。CLI の `quarto-dsh ci` から呼出。
- `package.json` — `bin` に `quarto-dsh` / `quarto-dsh-lsp` を登録。`build` は `tsc && node scripts/copy-templates.mjs`(テンプレートを lib へコピー)。
- `README.md` / `CHANGELOG.md` 作成。
- 最終確認: `pnpm test` 19 passed / `pnpm typecheck` 通過 / `pnpm build` 成功 / ビルド済み CLI で lint・ci 動作確認。

### 完了

全フェーズ(1〜5)完了。クリーンアップ・追加機能は今後追録する。

### 2026-08-14 追加: サイト公開準備

- `site/` を追加 — LP(`index.qmd`) + チュートリアル9ページ(`tutorial/install|lint|scan|project|render|chat|web|lsp|ci.qmd`)。Neo-brutalism テーマ(`site/theme.scss` + `site/styles.css`、quarto-pe の思想を拝借)。
- `src/ci/gh-actions.ts` — `scaffoldCi(cwd, { projectDir })` に `--dir` 対応を追加。テンプレートに `{{RENDER_TARGET}}` / `{{SITE_PATH}}` トークンを導入し置換。
- `src/cli/index.ts` — `parseArgs` が `--flag value` のスペース区切り値を取るよう修正(従来は `--dir site` が `flags.dir=true` 化していた)。`ci` コマンドに `--dir` フラグ追加。
- `.github/workflows/deploy.yml` — `quarto-dsh ci --dir site` で生成。`quarto render site` → `site/_site` を Pages へ upload。
- `quarto render site` 検証OK(scan.qmd のインラインコード内 `:::` 起因の fenced div 警告を表現修正で解消)。
- `README.md` — quarto-pe 様式で書き直し(バッジ / コンセプト表 / v0.1.0)。
- テスト: 19 passed(変更なし) / typecheck / build 通過。

### 2026-08-14 追加: GitHub Pages 公開

- git init(main) → コミット → `gh repo create watanabe3tipapa/quarto-dsh --public` → push。Pages を `build_type: workflow` で設定。
- CI 失敗→修正の流れ:
  1. scan.qmd の例示 R チャンク(`{r}`)が CI(Quarto 1.6.40)で実行され `rmarkdown` 不足で失敗。`site/_quarto.yml` に `execute.eval: false` を追加。
  2. それでも失敗 → ネストした `{r}` チャンクを text フェンスへ → さらに `{r}` チャンク構造自体を排除(`#|` オプションのみの例示に)。
  3. ワークフローの `version: '1.6.40'` 固定を削除(最新 Quarto を使用)。
- デプロイ成功: https://watanabe3tipapa.github.io/quarto-dsh/ (LP) / tutorial/ci.html 等 200 確認。

### 2026-08-15 追加: チュートリアル拡充とナビ再構成

- チュートリアル3ページ追加（`site/tutorial/`）:
  - `kimi3-harness.qmd` — Kimi K3 を Harness パイプラインから呼び出す手順。
    - 裏付け調査で誤りを修正: ベースURL `api.kimi.ai`→`api.moonshot.ai/v1`(国際)、`kimi-3`→`kimi-k3`、`/v1/completions`→`/v1/chat/completions`、env は `MOONSHOT_API_KEY`。
    - kimi-k3 は `temperature` 等が固定・非対応のため `reasoning_effort` / `max_completion_tokens` に置換。
    - 根拠不明の記述(トークンローテーション1h/30日・60rpm)は削除。「応用のヒント」という位置づけを冒頭に明記。
  - `sakana-harness.qmd` — Sakana AI(Fugu / Namazu)を Harness パイプラインから呼び出す手順。
    - 公式仕様(console.sakana.ai): `api.sakana.ai/v1`・`fugu`/`fugu-ultra`/`sakana-namazu`・`reasoning.effort`・`SAKANA_API_KEY`。
    - 料金・レートリミット等の数値は明記せず注記に留める。
  - `mcp-to-quarto.qmd` — デジタル庁 administrative-procedures-mcp(apcli)と Quarto の統合。
    - 公式仕様に基づき修正: apcli の CSV 出力は非公式 → **Parquet 直接読み込み方式**(`pl.read_parquet()`)を推奨。「別府県」→「別の府県」に言い換え。
    - 初版レビューで課題を検出し修正:
      - CI ワークフローが apcli リポジトリを取得していない不備 → `actions/checkout` で `admin-procedures/` に取得し `working-directory` + `ADMIN_PROCEDURES_DATA_DIR` 指定。
      - `quarto-actions/publish@v2` の誤用(`path: _site` / 再レンダリング重複 / `_publish.yml`・`GITHUB_TOKEN` 欠落) → `configure-pages`+`upload-pages-artifact`+`deploy-pages` に変更(ci.qmd と整合)。
      - ローカル時の2リポジトリ構成(ディレクトリ配置)とデータパス、`polars`/`altair` 依存を明記。
- ナビ再構成(`site/_quarto.yml`): チュートリアルが15ページに達したため整理。
  - Quarto navbar はサブメニュー(3階層)非対応(`"基本" menu: this menu does not support sub-menus`)を確認。
  - 「チュートリアル」(基本9件) と「応用・連携」(5件) の**トップレベル2ドロップダウン**構成に変更。
- 各ページ追加時に `quarto render site` で 15 ページ正常ビルドを確認。

### 2026-08-17 追加: REPORT カテゴリーと kitesurf レポート

- `site/report/kitesurf.qmd` を新規追加 — Cloudflare Kitesurf（ステートレス・サーバーレスブラウザ）の評価・考察レポート。
  - `site/_quarto.yml` の navbar にトップレベル `REPORT` ドロップダウンを追加。
  - `site/index.qmd` の LP に「レポート」セクション + kitesurf へのリンクカードを追加。
  - 元のルート `kitesurf_report.html` は削除（スタンドアロン HTML は残さない）。
- 裏取り作業: 数値を Cloudflare 公式情報で検証（3〜7倍のCPU/メモリ削減、235,000超のWPT合格、`browser=kitesurf`、video/WebGL/実TLS非対応、wall time 約1.7〜1.8倍遅い）。出典: docs/changelog/blog。
- REPORT 運用規約（以降のレポート追加時の必須事項）:
  1. 冒頭に `callout-note` で「評価・考察レポートであること、公式見解ではないこと、更新日時点」を明記。
  2. 文末に「出典・更新情報」セクション（出典URL・更新日・検証状況）。
  3. 事実（公式情報）と考察（著者の見解）を分節。脅威/リスク節は `callout-warning` で「考察＝シナリオ分析であり、非難・断定ではない」ことを明示。
  4. 未検証の数値・主張は「要検証」と注記。

### 2026-08-17 追加: Kitesurf × Quarto 情報収集の解説記事

- `site/tutorial/kitesurf-quarto.qmd` を新規追加 —「応用・連携」メニューに `Kitesurf × Quarto 情報収集` として登録。
  - 内容: Kitesurf（収集・抽出）→ quarto-dsh（検証・整形）→ Quarto（整理・公開）の情報収集ループ。Quick Actions（/content /markdown /screenshot）の curl 例、CDP / MCP 接続、`.qmd` 整形、lint/scan/chat、GitHub Actions schedule による定期収集の CI 例。
  - 裏取りで発見した **公式ドキュメントの表記ゆれ** を記事内に明記: Kitesurf ドキュメントは `browser-run/` パス + `?browser=kitesurf`、Quick Actions API リファレンスは `browser-rendering/` パス（リネーム移行中と推察。404 時は他方を試す旨を記載）。
  - バージョンは据え置き（v0.1.3、記事のみの追加）。

### 2026-08-17 追加: Brothers カテゴリーと v0.1.4

- `site/brothers/` を新規追加 — 兄弟リポジトリ（quarto-pe / quarto-plus / quarto-dsh）の紹介カテゴリー。
  - `index.qmd`: 三兄弟コンセプト（知る / 統合 / 自動化）・比較表・使い分け指針・補完関係。リンクカード 3 枚（KNOW / INTEGRATE / AUTOMATE）。
  - `quarto-pe.qmd` / `quarto-plus.qmd` / `quarto-dsh.qmd`: 各ツールの概要・特徴・使い方・長所・短所・適用例。
  - `_quarto.yml` にトップレベル `Brothers` ドロップダウンを追加。配置順は `応用・連携 → REPORT → Brothers → GitHub`（REPORT と Brothers を入れ替え）。
  - LP `index.qmd` に「Brothers」セクション（カード 3 枚）を追加。
- 情報の裏取り: quarto-pe（v0.4.0）・quarto-plus（v0.3.0・「調整中」）は GitHub の README を出典に概要・特徴・前提をまとめ、quarto-dsh は本リポジトリの実装・README を出典とした。
- バージョン: v0.1.3 → **v0.1.4** にバンプ（package.json / README×2 / CHANGELOG）。Release 作成は別途。
