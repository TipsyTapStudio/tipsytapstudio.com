# Tipsy Tap Studio Web 開発ログ

## 2026-05-01 〜 2026-05-03: Phase 0 セットアップ完了

### 概要

PRD §10 Phase 0（想定〜1 週間）を 3 日で完了。スタジオハブ `tipsytapstudio.com` と SPV-2 LP `spv.tipsytapstudio.com` の 2 プロジェクトが Cloudflare Pages 上で本番 HTTPS 配信稼働。

### 実施内容

#### 2026-05-01: 着工日（外部リソース取得まで）

- 商標確認（USPTO TESS / J-PlatPat）→ "Tipsy Tap" は完全一致なし、`Tipsy` 単独は混雑域だが複合で識別性◯。出願予定なし、リスク受容で進める方針
- SNS ハンドル空き確認 → `tipsytapstudio` で 7 プラットフォーム空き、YouTube `@TipsyTapStudio` は本人運用済み
- ドメイン `tipsytapstudio.com` 取得（Cloudflare Registrar、年 ~$10、Auto Renew ON、WHOIS プライバシー有効）
- GitHub リポ `TipsyTapStudio/tipsytapstudio.com` 作成（Public、empty、`gh` CLI で）
- Cloudflare アカウント作成、Mobile App TOTP 2FA 設定（Google Authenticator）
- 連絡先メール: `tipsytapstudio@gmail.com` 直掲載で確定（独自ドメインメールは作らない）
- 本リポ用 `CLAUDE.md` ドラフト確定、`~/.claude/.../memory/` に Phase 0 決定事項を記録

#### 2026-05-03: モノレポ構築 〜 本番デプロイ

**Phase A（設計提案・確定）**:
- エンジニア（Plan agent）に比較提案を依頼、Q1-Q5 確定:
  - Q1 リポ構造: モノレポ案 B（`apps/{hub,spv}/` + `packages/{ui,i18n,tokens}/`、npm workspaces）
  - Q2 i18n キー命名: フラット式 `<scope>_<section>_<element>`（chrome.i18n `_locales/messages.json` 完全互換、SPV-2 v1.3 と 1 ソース運用可能）
  - Q3 Node: 22.12.0 LTS（`.nvmrc` + `engines.node` 両方で固定）
  - Q4 LICENSE: コード MIT、`apps/spv/public/` の SPV-2 demo 素材は CC BY-NC 4.0 ハイブリッド
  - Q5 SPV-2 素材取り込み: 手動コピー（symlink/submodule は採用せず）

**Phase B（実装）**:
- エンジニアが 44 ファイル作成（`.gitignore` / `.editorconfig` / `.nvmrc` / Astro hub + spv 2 プロジェクト / packages 3 つ / locale parity check スクリプト）
- ローカル `npm install` 成功、`npm run dev:hub` `npm run dev:spv` で localhost 動作確認、`npm run build` で prebuild 込み成功（JS ゼロ配信達成）
- 初回コミット `6b347d1` 作成 → `git push -u origin main` で GitHub に反映

**Cloudflare Pages 接続**:
- `tipsytapstudio-hub` プロジェクト作成（Build command `npm run build:hub`、Output `apps/hub/dist`、`NODE_VERSION=22.12.0`）→ デプロイ成功
- 同様に `tipsytapstudio-spv` 作成 → デプロイ成功
- 両プロジェクトともプレビュー URL（`*.pages.dev`）で 200 確認

**カスタムドメイン紐付け**:
- hub に `tipsytapstudio.com` (apex)、spv に `spv.tipsytapstudio.com` を Activate
- DNS レコードは Cloudflare が自動挿入（Registrar が同アカウント管理だったため）
- SSL 証明書発行を待ち、本番 6 URL すべて HTTPS 200 確認（Cloudflare 東京エッジ NRT 配信）

### 詰まったポイント / 学び

- **Cloudflare の UI 過渡期**: 新規プロジェクト作成が「Workers」側にデフォルト誘導される。Pages 入口は画面下の "Looking to deploy Pages? Get started" リンクから入る必要があった。Pages → Workers Static Assets への統合途中
- **MCP 未接続**: Cloudflare MCP / GitHub MCP は環境にインストールされていなかった。`gh` CLI とブラウザ手動操作で代替して問題なく完了。CLAUDE.md は「MCP は任意」と注記済み
- **2FA リカバリーコード保管問題**: 「マスターパスワードを記憶する」運用の無理を再認識。最終的にジャーナルノート末尾に手書き保管 + テキスト残置（USB バックアップ予定）で着地
- **`_redirects` は dev では効かない**: Astro dev サーバでは Cloudflare の `_redirects` ファイルが反映されない。本番（Pages）では正しく動作

### ディレクター運用の継承効果

SPV-2 から継承した「**ディレクター単独で技術判断しない**」運用が効いた。

- リポ構造（モノレポ vs 単一プロジェクト）など後戻りコストの高い決定は、エンジニアエージェントに比較提案を出させてユーザー判断
- ユーザーフィードバック「対案とメリデメを明確に」を受けて、Phase A 提案を表形式で再整理 → 判断が滑らかに
- ディレクターが書いて良いのは「文書整理」「進捗統合」「外部影響アクションの確認」のみ、という線引きを徹底

### 配信中 URL

- https://tipsytapstudio.com/ja/ — スタジオハブ（プレースホルダー）
- https://tipsytapstudio.com/en/
- https://spv.tipsytapstudio.com/ja/ — SPV-2 LP（プレースホルダー）
- https://spv.tipsytapstudio.com/en/

### 残作業 / 次回着手

- メタリポ `~/Desktop/tipsy-tap-studio/README.md` の更新（発信セクション「ポートフォリオサイト」状態を「運用中」に）
- Phase 1（ハブ MVP）着手:
  - デザイナー: カラースキーム（モノトーン基調）、タイポ確定
  - UI/UX 担当: 5 セクション IA、Works カード設計（GitHub Pages デモを主リンク + リポを副リンク）
  - コピー（マーケ担当）: ヒーロー、Manifesto、i18n キー文言（ja/en）
  - エンジニア: 上記統合実装、Web Analytics token、OGP 画像配置
  - テスター: LCP/CLS/Lighthouse、リンク健全性、言語切替

### 次やること（1 行）

メタリポ更新 → Phase 1 着手判断（ハブ Hero だけ作る案 or フル MVP 案）。

---

## 2026-05-03（夜）: Phase 1 ハブ Hero セクション実装

### 概要

ディレクター → エンジニア委譲で、スタジオハブの Hero セクションを実装。`Music you can play with.` の thesis を最小マークアップで載せる。Phase 1 の最小スライス、Works/Manifesto/About は別タスク。

### 実施内容

- `apps/hub/src/layouts/Base.astro` 新規追加（global reset + Inter 読み込み + 最小フッタースタブ + skip-link）
- `apps/hub/src/pages/{ja,en}/index.astro` を Base 利用形に書き換え、Hero（タイトル + 1 行ステートメント + サブステートメント）を直書き
- `packages/tokens/index.ts` の暫定値を実値化（モノトーン palette、Inter + system stack、rem ベース 8 段スペーシング、`clamp()` タイポスケール）
- `packages/i18n/locales/{ja,en}.json` に `hub_hero_substatement` `common_locale_switch` を追加、`common_footer_contact` `common_footer_github` を `Contact` / `GitHub` で確定。`hub_hero_title` `hub_hero_subtitle` `hub_hero_substatement` は **暫定値、マーケ担当確定待ち**（PRD §5 ヒーローコピー方向性に沿った仮文言）
- `.claude/launch.json` 追加（preview MCP 起動用）

### 動作確認

- `npm run check:locales` → OK (2 locales, 9 keys)
- `npm run build:hub` → 成功、`apps/hub/dist/{ja,en}/index.html` 各 ~4.5KB
- 出力 HTML に `<script>` タグなし（JS ゼロ配信維持を確認）
- dev サーバで `/ja/` `/en/` ともに HTTP 200
- Chrome DevTools 375×812 (mobile) と 1280×800 (desktop) で目視確認、レイアウト崩れなし。`prefers-reduced-motion` 対応済み

### 暫定値・引き継ぎ事項

- **コピー文言** (`hub_hero_title` / `hub_hero_subtitle` / `hub_hero_substatement`)
  → マーケ担当が確定するまで現行の英文（`Tipsy Tap Studio` / `Music you can play with.` / `An experimental room for music as interactive experience.`）を ja/en 両方で表示。日本語訳はマーケ担当の領分
- **デザイントークン**（`packages/tokens/index.ts`）
  - 色: `#0B0B0B` (bg) / `#EDEDED` (fg) / `#7A7A7A` (muted) / `#1F1F1F` (rule)
  - フォント: Inter (Google Fonts)、weights 400/500/600
  - スペーシング: 8 段階（3xs〜3xl、rem ベース）
  - フォントサイズ: `clamp()` で可変、5 段階（sm〜2xl）
  → デザイナー確定時に上書き予定。差し替えても markup 変更不要なよう CSS 変数経由に集約
- **Footer**: 連絡先メール + GitHub + 言語切替の最小スタブ。Phase 1 後段で正式化

### 次やること（1 行）

マーケ担当によるヒーローコピー確定 → デザイナーレビュー → 残り 4 セクション（Works / Manifesto / About / 正式 Footer）の IA 設計。

---

## 2026-05-03（夜・追記）: デザイナーレビュー反映

### 経緯（ディレクター運用の事故と修正）

Hero 実装委譲の際、ディレクターがエンジニアに **デザイントークン確定（色 HEX、フォント、スペーシング等）まで一括委譲してしまった**。本来これはデザイナー領分。エンジニアは `// 暫定値、デザイナー / マーケ確定待ち` のコメント付きで第一近似を書いてくれていたが、運用原則の順序違反は事実。

ユーザー（ディレクター経由）から「デザイナーもちゃんと入ってね」と指摘を受け、デザイナーサブエージェント (Plan agent) を事後召喚して現状をレビューした。

### デザイナー判定

**作り直しレベルではない、トークン値の微調整で完了**。Must 2 件 + Should 1 件 + Nice 3 件の指摘。ユーザー判断で **Y 案（Must + Should）** を採用。

| 項目 | 種別 | 修正内容 |
|---|---|---|
| muted 色 WCAG AA 適合 | Must | `#7A7A7A` (4.34:1) → `#9A9A9A` (6.79:1) |
| 日本語見出しトラッキング | Must | `:lang(ja)` で `letter-spacing: 0` に分岐。グローバル CSS に集約（scoped CSS の specificity 衝突回避のため `.hero__title` の `letter-spacing` 指定は削除） |
| Inter フォント戦略 | Should | Google Fonts CDN → セルフホスト (`@fontsource/inter`)。LCP 改善 + プライバシー一貫性 (SP シリーズ "No external requests" との整合) |

Nice-to-have（モーション短縮、`3xs` 未使用トークン削除、`spv.accent` 確定）は今回見送り、別タスク化。

### 実施内容

- `packages/tokens/index.ts`: `colors.hub.muted` を `#9A9A9A` に。typography コメント更新
- `apps/hub/src/layouts/Base.astro`: `--muted` ミラー、Inter セルフホスト import (`@fontsource/inter/{400,500,600}.css`)、Google Fonts CDN の `<link>` 削除、`:lang(ja) h1/h2/h3 { letter-spacing: 0 }` 追加
- `apps/hub/src/pages/{ja,en}/index.astro`: `.hero__title` の scoped `letter-spacing` 削除（責務をグローバルに集約）
- `apps/hub/package.json`: `@fontsource/inter ^5.1.0` 追加
- コミット `53b8b41` で `374bff4` の上に重ねる（amend ではなく追加コミット、工程を履歴に残すため）

### 動作確認（本番）

- `https://tipsytapstudio.com/ja/` 配信中の CSS で `--muted: #9a9a9a` を確認
- `:lang(ja) h1,h2,h3{letter-spacing:0}` を確認
- `fonts.googleapis.com` / `fonts.gstatic.com` への参照は本番 HTML/CSS に **0 件**
- Inter woff2 は `/_astro/inter-*.woff2` で同 origin 配信

### 学び

- **「実装」と「デザイン判断」は独立委譲**: エンジニアに UI 実装を任せる際、デザイントークン確定は別タスクとしてデザイナーに先に出す（または明示的にデザイナースキップを承諾）
- **越権の自己申告は救命綱**: エンジニアが `// 暫定値` コメントを付けていたおかげで、修正範囲が明確になり「全部捨てて作り直す」を回避できた
- ディレクター運用ルールを `feedback_director_mode.md` と `feedback_subagent_role_boundary.md` (新規) に補強

### 次やること（1 行）

ヒーローコピー確定（マーケ担当）→ Phase 1 残スコープ（Works / Manifesto / About / 正式 Footer）の IA 設計（UI/UX 担当）。

---

## 2026-05-23 〜 30: Thesis pivot から Hero ガラス化までの大規模磨き上げ（24 commit）

### 概要

長期セッション（7 日間、24 commit、`79620fb` 〜 `7acc8ed`）で Phase 1 完成 → Phase 2 大幅磨き上げ → ハブ全体が「Tipsy Tap」として動き出す状態まで持っていった。最終的に Brew 背景が稼働するハブで巨大ガラス H1 がドーンと中央に出る状態。

### 主要マイルストーン（時系列）

#### 1. Thesis pivot (2026-05-23)
旧 thesis「音楽が本体、器の多様性」を破棄、新 thesis「**インタラクティブな実験スタジオ、カテゴリ無限定**」に転換。実態（時計・タイマー・LINE スタンプ等が音楽に紐づかない）と乖離していたため。CLAUDE.md / PRD §1, §4, §5 / メモリー (`project_studio_thesis.md`) 同時更新。メタリポ `~/Desktop/tipsy-tap-studio/ROADMAP.md` は同期更新待ち（ユーザー手動）。

#### 2. Hero copy v3
マーケ担当 3 周（音楽寄り → 酒場系 → 波/拍系）の検討を経て確定:
- ja「鳴らす、光らす、刻む。」/「音もビジュアルも、時計の針もタイマーの拍も、スタンプも拡張機能も。リズムを持つものを叩いて作る、インタラクティブな実験スタジオ。」
- en "Tap it, light it, let it tick." / "Sounds, visuals, clocks, timers, stickers, extensions — an interactive studio that builds things with a beat you can tap."

ブランド名 `Tap` を蛇口ではなく「拍を tap する」打音動作として再解釈、カテゴリ無限定の thesis と整合。デザイナーレビューで span 分割マークアップ + `.sep` margin-inline-end で読点リズム視覚化。

#### 3. Phase 1 完成（2026-05-23）
PRD §5 残 4 セクション（Works / Manifesto / About / 正式 Footer）を実装、Hero と合わせて 5 セクション縦構成。新コンポーネント 7 種（ProductCard / StatusBadge / TagChip / SectionHeading / ManifestoArrow / Footer / FooterColumn）。works.json データ駆動、Honey Derby ユーザー指示で除外。Featured 3 件（SPV-2 / Galton Timer / Wall Clock）。メタリポ README から残 11 件 desc を確定。ステータスは `Live / Beta / Tinkering / Sketch` で実態反映。

#### 4. フォント刷新（IBM Plex Sans + JP）
Inter → IBM Plex Sans + IBM Plex Sans JP に切替（ja の OS フォントガチャ解消）。後に Phase 2 で再刷新される。

#### 5. Works 完成度向上
- 6 件アイコン取り込み（spv2 / galton_timer / wall_clock / galton_tempo / vogel_timer / fractal_beat）
- GH Pages リンク補完（5 件）
- 全 23 外部リンクに `target="_blank" rel="noopener noreferrer"`、内部リンクは同タブ維持
- ProductCard の head 構造を flex row → column に修正（title 行揃え）

#### 6. About 「ひとり」問題（2026-05-23）
ユーザー指摘「by one person って書けって一度も指示してないんだけど」で重大ミス発覚。Studio Persona ルール（対外コピーで「ひとり / ソロ / 個人」禁止）を新規メモリー `feedback_studio_persona.md` として確立。About body を「READMEを添えて並べる / devlog に書き留める」の活動・記録スタイルに書き直し、PRD §5 も同時更新。

#### 7. /lab/ 実験ページ（2026-05-23）
「Tinkering バッジの実体」「触れる原典」として独立。揺らぎグラデーション 3 案（Drift CSS / Grain SVG / Flux WebGL）を縦並びフルビューポート × scroll-snap で並列展示。ParamSlider / ExperimentFrame / BackToHub などコンポーネント新規。UI/UX 設計 → マーケ i18n 22 キー → デザイナー仕様 → エンジニア実装の正規順序。

#### 8. Brew 誕生（lab-002）
ユーザー直言「Tipsy Tap Studio の名称からするとどこかビールっぽい印象を、ビール醸造のタンク内のイメージ」を受けて Flux 系新実験を lab-002 として独立追加。F1-F5 案検討 → F2 発酵中採用（暗琥珀対流 + 上昇する泡）→ 「泡がマーブル状でミルクコーヒー」と評価され泡削除 + 3 ビール（Pilsner / Wit / IPA）12 分自動循環に再設計 → 「12 分待てない」で B1 完全手動切替に再々設計。BrewSwitch radiogroup + URL hash で完成。

#### 9. Brew をハブ全画面背景に昇格（2026-05-28）
ユーザー直言「ここまで来たらもうサイトトップに実装しようよ。速さ 0.1 / 循環 1.00 / ピルスナー・ウィット・IPA をループ」を受けて、Brew を全ページ sticky 背景に。CLAUDE.md ブランド原則を「ハブ＝Brew 背景 (3 ビール循環) + 上層モノトーン UI」に書き換え。各セクション overlay 設計、ProductCard 半透明化、Footer 上端 fade band。/lab/ 配下は二重起動回避で除外。**ハブが Tipsy Tap として動き出した瞬間**。

#### 10. Overlay 区切り線問題
ユーザー指摘「区切り線が入ってる、いらない」を受けて Hero 透明 / Works soft / Manifesto strong の overlay 階段を全削除。Brew が全画面を貫く形に。

#### 11. Phase 2 フォント 3 案 PR preview（2026-05-28）
ユーザー「フォントがダサい」を受けて IBM Plex Sans から再刷新。3 ブランチ並列で PR 作成（Cloudflare Pages 自動 preview URL）:
- Set A: EB Garamond × しっぽり明朝 B1 × Hero H3 階段状
- Set B: DM Serif × Source Serif 4 × しっぽり明朝 × Hero H1 centered
- Set C: Fraunces variable × Noto Serif JP × Hero H2 縦 3 段

ユーザー圧勝 Set C 採用。`:lang(ja)` font-family スタックは Latin 先頭 / JP は CJK 用 fallback に修正（ja/en 切替で英語フォントが変わる挙動の是正）。

#### 12. Phase 1.5（2026-05-28）
- Manifesto 削除（5 → 4 セクション）、p3 の「ひとりで」を含めて消滅、thesis 重複解消
- About 簡略化（カテゴリ列挙削除、活動・記録に絞る）
- ナビ N2: Top transparent → scroll で chip bar 出現（後に N3 常時表示に変更）
- `--fg` を `#EDEDED` → `#EFE7D6` の暖オフホワイトに、`--muted-onbrew #D8CDB4` 新トークンで WCAG AA 確保

#### 13. Hero 配置の試行錯誤（複数 commit、ディレクター運用ミス事例）

7 commit にわたって Hero 上下中央配置で迷走。**ディレクターが委譲順序を守らずに即実装した複数回のミス**が記録される:

- `bc32a00`: ユーザー直言「常時表示 / 座布団除去 / 上が詰まりすぎ」をデザイナー判定スキップで実装 → WCAG AA 不合格コードを本番反映 → hotfix `b2ba58e`
- `78c12ec`: padding-top 拡張 + flex-start → 「上気味」評価
- `94f714a (X5)`: 光学中央 + padding 非対称 + center 復帰 → 「より上に詰めてどうすんだ」激怒
- `c94d663`: grid 1fr auto auto + place-items: center start + cue 削除 → 「下げすぎ」
- `1b52a6a`: text-stroke + transparent + halo（G ハイブリッド）→ 「ただの枠線じゃねーか」激怒
- `167c54e`: 半透明塗り（rgba 0.55 + drop-shadow）に修正 → OK
- `7acc8ed`: padding-top/bottom クランプ非対称で 1.1:1 バランス → OK

ディレクター運用ルールに 2 回追記（`feedback_director_mode.md`、2026-05-28 / 30）:
- 「ユーザー直言の『明確な仕様変更』も視覚判断ならデザイナー必須」
- 「『ガラス』のような抽象語は実装上の見え方を視覚的に確認してから承認」

#### 14. Hero ガラス H1 ドーン（最終形）
statement / sub 削除、H1 単独で巨大化 `clamp(4.5rem, 2rem + 13vw, 14rem)`。文字色を `rgba(239, 231, 214, 0.55)` で半透明、Brew 揺らぎが文字越しに透けるガラス感。drop-shadow で立体感。padding-top/bottom 非対称で全 viewport で上下比 1.06-1.14:1（Header 視覚補正の上微重）。

### 配信中 URL (本番反映済み、`7acc8ed`)

- https://tipsytapstudio.com/ja/ — ガラス H1 + Brew 背景
- https://tipsytapstudio.com/en/
- https://tipsytapstudio.com/ja/lab/ — Drift / Grain / Flux + Brew #002
- https://tipsytapstudio.com/en/lab/

### ディレクター運用の最大の学び（再発防止）

委譲順序を守らないと **本番に不合格コードが乗る**。今回起きた:
1. ユーザー直言「常時表示 / 座布団除去」を即実装 → muted on Brew が 1.9-2.5:1 で AA 全不合格のまま本番デプロイ
2. デザイナーの「ガラス輪郭」を視覚確認せず承認 → 「ただの枠線」激怒
3. 単純な padding 調整に 6 案比較ラウンド挟む → 「トークン無駄使い」激怒

`feedback_director_mode.md` に判定フロー追記:
> ユーザー要望を受けたら即座に「(a) コピー (b) 視覚 (c) IA (d) 純実装」を分類、(a)(b)(c) を含むなら必ず担当サブエージェント先行。**ユーザー要望の明確さに関わらず適用**。ただし設計判断は終わってる「値だけ調整」「明示的仕様」では過剰な比較ラウンドを避ける。

両極のバランスが必要。

### 残宿題（次セッションへ）

- **Works 磨き込み**（次セッションのメイン）
- メタリポ ROADMAP の core thesis 同期更新（本リポからは触らない、ユーザー手動）
- PRD §4「全サブドメイン統一」原則の最終整理（Set C 採用で Hub 専用フォント既定化）
- `.claude/worktrees/` を .gitignore に追加
- Lab `/lab/` での `--fg` 暖色化が Lab Flux 深海版で違和感ないか実機確認
- 残 i18n キー整理（`hub_hero_subtitle` 等、参照ゼロのキーが残存）
- テスター発注: 実機 LCP / FPS / 発熱、特に Brew 全画面 WebGL の電池影響
- ロゴ確定（PRD §13 未決、Hero ガラス H1 のスタイルとの整合検討）

### 次やること（1 行）

Works セクションの磨き込み（カードレイアウト・残 11 件 desc 確認・アイコン・カテゴリ整理）。

---

## 2026-05-30: Works 磨き込み（カード暖色整合 → カテゴリ再構成 → アイコン文字除去、3 commit）

### 概要

前セッションの宿題「Works 磨き込み」を 3 commit で実施。カードのトーン整合（隠れ WCAG 違反の是正含む）→ カテゴリ別ブロック + 横長 1 列 + 大小 2 サイズへの大規模再構成 → タイマー系 3 アイコンの文字除去まで。`34a469d` → `c327105`、いずれも本番反映済み。Works が「均質に並ぶ 13 件」から「カテゴリで整理され主役が立つ棚」になった。

### マイルストーン（時系列）

#### 1. カード暖色トーン整合 + 隠れ AA 違反是正（`34a469d`）

Brew 背景 + ガラス H1 が暖色 pivot した一方、ProductCard の表面トークンだけが純黒・純白・純グレーの寒色中立で取り残されていた問題を解消。デザイナー先行でスペック確定 → 実装。

- `--card-bg-onbrew` 純黒 `rgba(11,11,11,.55)` → 暖暗褐 `rgba(20,16,8,.66)`
- **隠れ WCAG AA 違反を是正**: 明部 Pilsner (`#92711B`) が透ける最悪ケースで desc (`--muted`) が **4.10:1** と本文 AA 4.5:1 を割っていた。α 0.55→0.66 で **4.88:1** へ回復。デザイナー算出、0.66 が Must
- `--card-border-onbrew` 純白 → 暖白 `rgba(239,231,214,.14)`、`.card__media` `#141414` → `#16120a`（`--card-media-bg` トークン化）
- 暖色二段影 `--shadow-card` / `--shadow-card-hover` を新設しカードを接地。hover/focus border を `--fg` に。blur は 8px 維持（透け意図を残す）。reduced-motion 時は影固定
- tokens/index.ts ミラーも `cardOnBrew.bg/border/mediaBg/shadow/shadowHover` で同期（runtime は Base.astro :root）
- ⚠️ プロセス反省: デザイナースペック返却前に推測値で実装着手 → 返却後に全値リコンサイル（委譲順序の先走り。次回は spec 待ち）

#### 2. Works カテゴリ再構成（`017fd07`）— 今セッションのメイン

縦 3 列グリッド・全アイテム同サイズ・区切りなしの並びを廃止し、**4 カテゴリのブロック積層 + 各ブロック横長カード 1 列 + 大小 2 サイズ**へ。plan mode で設計 → 実装 → デザイナーレビュー → ユーザー実機確認 → push の正規順序を遵守（今回は先走りなし）。

- **データモデル**: works.json に `category`（extensions / clocks / games_visuals / stickers）と `size` を**明示フィールド**で追加。tags は重複（galton_timer は gadget+clock だが galton_tempo は gadget のみ）、featured はソート専用のため、どちらも導出に流用不可と判断
- **グループ化**: sortWorks.ts に `CATEGORY_ORDER` 定数と `groupWorksByCategory()` を追加。全体 sortWorks（featured > status > addedAt）を先に通してから filter するので、カテゴリ内順序は既存契約を継承。extensions 先頭に featured/live の SPV-2 が来て、それが唯一の large なのでブロック頭に大カードが自然に乗る。空カテゴリは除外
- **レイアウト**: ProductCard を `size` prop 対応に拡張（作り直さない）。本文を `.card__body` ラッパで包み、640px↑で `.card` を column→row（メディア左・本文右）、未満は縦積みに退避。大=メディア 16rem / desc 4 行 / tags 表示、小=メディア 8rem / desc 2 行 / tags 非表示。title h3→h4（h2 Works > h3 カテゴリ > h4 カード名の階層）
- **割り当て**: SPV-2 のみ large、他 12 点 small（works.json は全 **13 点**。Honey Derby は前から除外で 14 ではなく 13 が正）
- **デザイナーレビューで 2 点修正**: ① 大 title が `--fs-xl`（= セクション H2 と同一トークン、1280px で両方 60px）で階層衝突 → 中間 `clamp(1.75rem, 1.4rem + 1.4vw, 2.5rem)` ≈ 40px に。② 小 desc が広い本文（~550px）で間延び → `max-width: 34rem`
- **i18n**: lede `hub_works_lede`（「触れる、いじれる、遊べる。…」）を ja/en 両方削除。`hub_works_category_*` 4 キー新設。**カテゴリ表示名は暫定で英字**（Hero の英字統一方針に整合、parity チェックは値でなくキー集合のみ検査するため英字でも通る）。日本語訳の確定はマーケ TODO
- トークン新規追加は不要で済み、tokens ミラー契約に触れず影響最小

#### 3. タイマー系アイコンの文字除去（`c327105`）

galton_timer / galton_tempo / vogel_timer の SVG からブランド文字（GALTON TIMER / GALTON TEMPO / VOGEL-TIMER）を除去し、グリフのみの正方形 viewBox に。カードの `.card__media`（正方形 + object-fit:contain）に最適。色・グリフ形状は不変。純粋なアセット差し替えでデザイナーレビュー不要と判断

### 今セッションの学び / プロセス

- **委譲順序は前半で 1 回先走り（commit 1）、後半は遵守（commit 2）**。plan mode を使った commit 2 は設計 → 実装 → レビューが綺麗に流れ、デザイナーが H2 トークン衝突という構造破綻を実装後に捕捉できた。視覚・構造変更は plan mode + デザイナーレビューが効く
- **プレビュー MCP は serverId 必須**（name ではない）。また WebGL Brew 背景が常時 rAF を回すため `preview_screenshot` がタイムアウトする。視覚検証は `preview_eval` で computed style を数値計測する方式で代替した（card bg / title fs / media 寸法 / desc clamp 等を実測）。サーバはセッション中に数回落ちたので都度 `preview_start { name }` で再起動
- **ハブのページは ja/en 個別ファイル**（`[lang]` 動的ルートではない）。セッション冒頭でこれを誤認し phantom 調査を空回りさせた。実ファイルは Glob / git ls-files で確認すること（メモリー `project_hub_page_structure.md` に記録済み）

### 配信中 URL（本番反映済み、`c327105`）

- https://tipsytapstudio.com/ja/ — Works が 4 カテゴリブロック + 横長 1 列 + SPV-2 大カード
- https://tipsytapstudio.com/en/

### 残宿題（次セッションへ）

- **Works 残候補**:
  - アイコン未取得 3 件（thumb:null）: planktonight / noctiluka / fractal_drive（sketch の spcc/sps/speq/lp_stamps は意図的 placeholder "T"）
  - カテゴリ表示名の**日本語訳確定**（現状暫定英字、マーケ領分）
  - Featured pin の視覚的差別化（works.json で spv2/galton_timer/wall_clock が featured:true だが並び順優先のみで pin バッジ等なし）
  - status バッジの実態整合（メタリポ README 同期）
  - i18n 孤児キー整理（`hub_works_lede` が今回参照ゼロ化。他に hub_manifesto_* / honey_derby_* / hub_hero_subtitle / hub_about_body_extended）
- メタリポ ROADMAP の core thesis 同期更新（本リポからは触らない、ユーザー手動）
- PRD §4「全サブドメイン統一」原則の最終整理
- `.claude/worktrees/` を .gitignore に追加
- Lab `/lab/` での `--fg` 暖色化が Lab Flux 深海版で違和感ないか実機確認
- テスター発注: 実機 LCP / FPS / 発熱、特に Brew 全画面 WebGL の電池影響
- ロゴ確定（PRD §13 未決、Hero ガラス H1 との整合検討）

### 次やること（1 行）

Works 残アイコン 3 件取得 or カテゴリ日本語訳確定（マーケ）。いいベースができたので、次は細部の充実フェーズ。

---

## 2026-06-07: Works を実体7件に整理 + カード/導線リファイン + Studio→Lab（2 commit）

### 概要

Works の充実フェーズ。アイコン3件取得を予定していたが、ユーザー判断で「未リリース/開発停止のものは一旦削除」に方針転換。実体7件に絞り込み、カードの導線（バッジ廃止・アイコンクリック遷移・CTA整理）とトップ最終セクション（Studio→Lab ティザー）をまとめてリファインした。`c327105` → `1e2cc01`、本番反映済み。

### マイルストーン

#### 1. Works 絞り込み（7件へ）
未リリース/開発ペンディング/停止の6件を削除: **SPCC / SPS / SPEQ**（拡張・開発ペンディング）、**Planktonight / Noctiluka**（ゲーム・開発中/停止）、**Fractal Drive**（停止）。
- works.json から6件削除 → 残**7件**（spv2 / galton_timer / wall_clock / galton_tempo / vogel_timer / fractal_beat / lp_stamps）
- i18n 孤児キー12対（6件 × title/desc）を ja/en 両方から撤去、parity 維持
- 4カテゴリ構造は健在（各カテゴリに最低1件残り空ブロックなし）: Extensions=spv2 / Clocks & Timers=4件 / Games & Visuals=fractal_beat / Stickers=lp_stamps
- **Fractal Beat の desc 修正**: 旧文は「Drive と対をなす別アルゴリズム」と削除した Fractal Drive を前提にしていた → Drive 参照を除去した自立文へ（ja「拍に合わせてフラクタルが育つビジュアライザー。音楽の幾何をまだ手探りで描いている。」/ en "A visualizer where fractals grow to the beat. Still feeling out the geometry of music."）。マーケ確定、tinkering の実験中ニュアンスを保持

#### 2. ステータスバッジ全廃
「Live が意味不明 + 未リリース削除で不要」を受けて ProductCard から StatusBadge を撤去。
- `status` prop / 型 / works.json の status フィールドは**温存**（sortWorks.ts の statusRank が依存）。UI からのみ削除
- StatusBadge.astro 本体と `hub_works_status_*` 4キーは残置（参照ゼロだが将来再利用余地 + parity リスク回避）
- `.card__header` は h4 タイトル単独に簡素化

#### 3. アイコンクリックで別タブ遷移
`.card__media` を条件付き `<a target="_blank" rel="noopener noreferrer">` 化。
- 遷移先ロジック `mediaHref = lpUrl ?? demoUrl ?? null`: SPV-2=既存LP / 時計類・Fractal Beat=GitHub Pages デモ / **LINE Stamps=LINE store**（`https://store.line.me/stickershop/author/5362208/` を works.json の demoUrl に設定。thumb=null なので "T" プレースホルダがリンク化）
- デザイナーa11y指摘で **media リンクを SR/Tab から除外**（aria-hidden + tabindex=-1）→ title リンクに一本化。マウス用の大標的は維持しつつ、同一遷移先の重複リンク読み上げ/2回 Tab を回避（現データは全カード media と title が同一宛先なので安全）
- hover: img は opacity 0.85 + scale 1.03、"T" プレースホルダは opacity 0.55→0.8。reduced-motion で transform 無効化

#### 4. CTA は Repo のみ
`.card__ctas` から Demo 文字リンク削除（demoUrl はアイコンリンクに用途変更）。Repo のみ残す。lp_stamps は repoUrl=null で CTA 自体非表示。未使用化した demoLabel 定数削除（`hub_works_cta_demo` キーは温存）。

#### 5. Studio → Lab ティザー化
中身が空疎で**存在しない devlog を参照していた** "Studio" セクションを廃止し、実在する `/lab/` への誘導ティザーに置換。
- section id `about`→`lab`、見出し "Lab"、本文 + 誘導リンク（ja「鳴らす前、光らせる前、刻む前。まだ削っている途中の試作を、触れる状態で置いている棚。」+「作業台に上がる」/ en も workbench メタファー継承。マーケ確定）
- Header.astro の nav を `{id:'lab', label:hub_nav_lab}` に同期（IO の aria-current が #lab に追従）
- i18n: `hub_nav_studio` / `hub_about_*` 3キー削除、`hub_nav_lab` / `hub_lab_heading` / `hub_lab_body` / `hub_lab_link` 新設（heading/nav は英字 "Lab" 固定 = Hero/Footer 英字統一に整合）
- デザイナー Must 指摘: Lab ティザーが `section-band--strong`（transparent）で Brew が透けるのに text-shadow が抜けていた（Works 見出しには付与済みなのに漏れ）→ body/link に `text-shadow-onbrew` 付与、下線色を明部で消えない暖白半透明 `rgba(239,231,214,.4)` に
- **既知の「存在しない devlog 参照」問題がこの置換で物理的に解消**

#### 6. Clocks & Timers 並び替え
ユーザー指定の「新しい順」= Vogel Timer → Galton Tempo → Galton Timer → Wall Clock に。
- 原因: 4件とも addedAt が同一 `2026-02` + galton_timer/wall_clock が featured:true で先頭固定されていた
- 対応: addedAt を実制作順の降順に（vogel=05 / tempo=04 / timer=03 / wall=02）、galton_timer/wall_clock の featured:true を解除（featured は現状ソート順にしか効かず視覚差別化なし＝副作用なし）

### プロセス / 学び

- **委譲順序を完遂**: plan mode で設計 → マーケ(Lab文言/Fractal Beat文言)・デザイナー先行 → 実装 → デザイナーレビュー（5点指摘、Must=Lab の text-shadow 漏れ）反映 → ユーザー実機確認 → push。今セッションは先走りなし
- デザイナーレビューが「既存パターンからの漏れ」（Lab だけ text-shadow 抜け）を実装後に捕捉。視覚変更は実装後レビューが効くパターンの好例
- works.json は削除・demoUrl・並び替え・featured が1ファイルに絡みファイル単位のコミット分割不可 → 「Works/Lab 改修」一連として1コミットに集約

### 配信中 URL（本番反映済み、`1e2cc01`）

- https://tipsytapstudio.com/ja/ — Works 7件、バッジなし、アイコンクリック遷移、Lab ティザー
- https://tipsytapstudio.com/en/

### 残宿題（次セッションへ）

- **SPV-2 サイト作成**（次セッションのメイン。下記「次やること」参照）
- カテゴリ表示名の日本語訳確定（暫定英字のまま、マーケ領分）
- Featured pin の視覚的差別化（現状 spv2 のみ featured:true、視覚差なし）
- i18n 孤児キー整理（`hub_works_status_*` `hub_works_cta_demo` が今回参照ゼロ化。既存の hub_manifesto_* / honey_derby_* 等も）
- メタリポ ROADMAP の core thesis 同期（ユーザー手動）
- `.claude/worktrees/` を .gitignore に追加
- テスター発注: 実機 LCP / FPS / 発熱（Brew 全画面 WebGL の電池影響）

### 次やること（1 行）

SPV-2 プロダクトサイト（spv.tipsytapstudio.com）の作成。Chrome Web Store ページ内容把握 → リファレンス選定 → コンテンツ構成・原稿 → YouTube 埋め込み → 対応サイト一覧（Web Store ではスパム判定回避でサムネのみ記載）→ リリースノート置き場（当面1ページ、将来別ページ化）。

---

## 2026-06-07: SPV-2 プロダクト LP をゼロから実装・本番公開（5 commit）

### 概要

SPV-2 LP（`spv.tipsytapstudio.com`）をプレースホルダから本実装へ。前セッションで確定した `apps/spv/SITE_PLAN.md`（IA + 全原稿）を土台に、ネオン計器トーンの 10 セクションを構築。ヒーローの「アニメするブランドロゴ」に最も時間を割き、ユーザーと多数の往復で磨き上げた。`336346c`（初版）→ `ec98c8d`（修正群）→ `b9ee35b`（NTS-2 言及削除）を本番公開。長尺セッション。

### 主要マイルストーン

#### 1. 基盤（spv 専用デザインシステム）
- `apps/spv/src/layouts/Base.astro` 新規。深黒 `#0A0A0A` + ネオンアクセント（シアン/マゼンタ〜パープル/グリーン）のトークン。フォントは **Space Grotesk + JetBrains Mono を self-host**（`@fontsource-variable` 追加）
- **CLAUDE.md「全サブドメイン 1 フォント統一」原則を破棄**（2026-06-07）→「各プロダクトの世界観優先」に改訂。ハブ=Fraunces、SPV-2=計器サンセリフ。シリーズの絆は spacing/レイアウト体系と色階層で担保
- **en 単一化**: ja ページ削除、astro i18n を en のみに、`/`→`/en/` リダイレクト、言語スイッチャ撤去。「日本語が必要かは後で再考」というユーザー判断。i18n キーは parity 維持で ja.json にも残置（未使用）

#### 2. 10 セクション実装（en/index.astro）
Raycast 型（product-as-hero × 縦スクロール）+ KORG トーン。Hero / Demo(YouTube facade) / 5 Modules / Themes / Supported Sites(テキスト+中立アイコン) / Privacy / SP3原則 / Release Notes(v1.0.0〜v1.3.1、releases.json データ化) / Final CTA / Footer。全コピーは `spv_*` i18n キー（約67、ja/en）。コンポーネント新規 7（Header/Footer/InstrumentVisual/ModuleBlock/DemoVideo/SiteGrid/LogoMosaic）

#### 3. ヒーローのアニメするブランドロゴ（最大の作り込み）
SVP-2 ロゴ（icon.svg = **128×128 の 280 タイル角丸モザイク**、ティール→緑→琥珀グラデ）を主役化。`logo-tiles.json` にパースして使用。ユーザーとの往復で段階的に完成:
- 当初: 単一の対角スイープ → 「街のネオンのように緩急・多パターンが欲しい」
- 8 パターン巡回（awaken/diagonal/vertical/horizontal/radial/flicker/pulse/settle）。各タイルに全パターンの位相 `--p0〜--p7` をビルド時に焼き込み、`data-pattern` で方向を切替
- **「パッと切り替わる」snap の根絶**が核心。真因は keyframe の中間フレームが gain 非依存の固定値で、変化量ゼロでも微動が残り方向切替時に飛んでいた → **全フレームを `--neon-gain` でスケール**し、gain=0 で全タイルが完全同一の静止値になるよう修正。これで「変化量ゼロ＝完全静止」→ その静止中に方向切替＝原理的に飛ばない
- 切替方式: ユーザーの「光らせる変化量をほぼゼロに落として『あれ?止まった?』→ 静止 → 次パターンをゼロから立ち上げ」という説明に沿い、`--wave-gain` を CSS transition で 0↔1 補間（JS は目標値 flip のみ＝毎フレーム計算なし。当初の rAF 版は重く headless が固まったため廃止）
- 速度: 各パターン 10〜15秒 + 凪 2.2秒。停止ボタン（極小アイコン）+ 早送り ▶▶（凪経由で次へ）。**5分で凪状態にて自動停止**（画面外は IO で休止、reduced-motion で静止）

#### 4. YouTube facade
クリックまで iframe を入れない（ネットワークゼロ訴求と両立）。サムネは YouTube hqdefault（480×360、この動画は maxres/sd が無く hqが最大）を self-host、再生で youtube-nocookie 埋込。途中 Store スクショ(1280×800)を試したが「動画に無い画」なので YouTube サムネに戻した。Astro の scoped CSS が動的生成 iframe に効かず左上に小さく出るバグ→ iframe を inline サイズ指定で修正

#### 5. ヘッダー / ファビコン / はみ出し修正（ec98c8d, b9ee35b）
- ヘッダー: 戻りリンクと SPV-2 が被る → 戻りリンクは**フッターに一本化して削除**（多くの人はスタジオに行かない）。ブランドを「[モザイクロゴ] SPV-2」形式に
- ファビコン: プレースホルダ 'SP' 文字 → 本物の SPV-2 モザイク（icon.svg）。ヘッダーロゴと同一マーク
- Five meters に IntersectionObserver で「視界に入ったら動く」（画面外停止）
- **横スクロール除去**: スキップリンク `left:-9999px` が scroll 幅を広げていた → clip 方式に
- **フッター下の巨大空白(~757px)を解消**: ヒーローロゴのグロー（`::before inset:-8%`）が positioned 親を持たず、スキップリンク対策で `body{position:relative}` にしていたため body 基準（108%）まで伸びていた → `.logo-mosaic{position:relative}` でグローをロゴ内に収容。CSS の containing-block 連鎖が原因の地雷
- ヒーローの **NTS-2 言及（hero aside）を削除**（名指し不要）

### プロセス / 学び

- **ヒーローロゴの snap 問題で何度も往復**したが、根本原因（keyframe 固定値 → gain スケール化）を突き止めて解決。ユーザーの「凪にクロスフェード」「変化量をゼロから」という言語化が解決の鍵になった
- **headless プレビューの限界が頻発**: vw:0 / scrollTo no-op / IO 不発火 / screenshot タイムアウト / scrollHeight 不正確。視覚・スクロール挙動は computed style と本番ビルド(`npm run preview`)で間接検証し、最終判断はユーザー実機に委ねた
- **Astro dev の CSS キャッシュが Base.astro 変更を拾わない**ことがあり、`.astro`/`.vite` キャッシュ削除 + サーバ再起動で対処。確実な検証は dist（preview）で実施
- ユーザー指摘の「左右非対称」「フッター下の空白」はどちらも**実在のバグ**（グロー由来）で、体感は正しかった

### 配信中 URL（本番反映、`b9ee35b`）

- https://spv.tipsytapstudio.com/en/ — SPV-2 LP 初版（`/` `/ja/` は `/en/` にリダイレクト）
- ※ ハブからの導線は未設置。「誰も来ない」前提で作りかけを公開

### 残宿題（次セッションへ）

- **Five meters の計器 SVG 作り込み**（次の本命）: オシロ/スペアナ/クロマを**プロダクト準拠**で描く。`~/Desktop/spv/sidepanel.js` の実描画コード参照（クロマは前回抽出済みのピアノロール形状）。虚偽広告にならない範囲で単純化。アニメは後、まず静止 SVG 優先
- **themes 着せ替えデモ**（S4）: 上記 SVG を使い、40+テーマ（10内蔵 + 41 Strudel派生、theme.js から抽出済み）を 1テーマ=1四角でデフォルメ表示 or 簡易着せ替え
- **Where it works 詳細表**（S5）: URL 判定パターン（manifest host_permissions）まで含む表。「なぜ動かないか」が分かる正確な資料
- 背景タイル演出（ロゴと同じタイル primitive がネオンで流れる）
- ハブ Works の SPV-2 カードから LP への導線確認 / LP 全体の最終レビュー
- ロゴアニメの Lab プロダクト化構想（SITE_PLAN 末尾に記録済み）

### 次やること（1 行）

SPV-2 Five meters の計器 SVG 作り込み（プロダクト準拠、静止画優先）→ themes 着せ替えデモ。

## 2026-06-14: GSC「インデックス未登録3件」の確認と判断（コード変更なし・運用ログ）

### 概要

Search Console（ドメインプロパティ）でインデックス情報が上がり始め、「未登録3件」通知が届いた。3件を1件ずつコードと本番挙動で検証し、**いずれも実ページの登録失敗ではなく無害**と確認 → ユーザー判断で**放置で確定**（コード・設定とも無変更）。実ページ7件（hub の ja/en/lab + spv）は正常にインデックス済み。

> 前提: SEO 技術基盤第一弾（`ec69f0b`、sitemap-index.xml / canonical / hreflang）を hub/spv に実装し GSC 送信済み。その後のクロール反映でこの3件が「未登録」として可視化された。

### 内訳と判定

| 種別 | URL | 原因 | 判定 |
|---|---|---|---|
| リダイレクト | `http://tipsytapstudio.com/` | http→https（CF Always Use HTTPS）→ `/ja/` | 意図通り・対応不要 |
| リダイレクト | `https://tipsytapstudio.com/` | `/ → /ja/` 301（`apps/hub/public/_redirects`） | 意図通り・対応不要 |
| 404 | `https://tipsytapstudio.com/cdn-cgi/l/email-protection` | footer の `mailto:`（`apps/hub/src/components/Footer.astro:23`）を Cloudflare Email Address Obfuscation が自動で `/cdn-cgi/l/email-protection#<hash>` に書換 → Googlebot がその CF 内部 URL をクロールして 404 | SEO 無害・放置 |

- **リダイレクト2件**: Google が「転送元は index せず転送先（`/ja/`）を index する」のは正しい挙動。`/ja/` は登録済み7件に含まれる。エラーではなく情報通知。
- **404 1件**: ライブを Googlebot UA で curl し、footer の `mailto:tipsytapstudio@gmail.com` が `/cdn-cgi/l/email-protection#e89c81...` に書き換わっていることを実機確認。`/cdn-cgi/` を Google が index しないのは正常で、SEO への実害なし。

### 判断と未対応の割り切り

- **未対応の割り切り**: Obfuscation が ON のため、**JS 無効のユーザーが footer の「Contact」を押すと `/cdn-cgi/l/email-protection` で 404**（Googlebot が踏んだのと同じ経路）。JS-zero を是とする hub の方針とは噛み合わないが、今回は許容として保留。
- **消したくなった時の最小手**: Cloudflare ダッシュボード `Scrape Shield → Email Address Obfuscation` を **OFF**。これで footer が素の `mailto:` のまま配信され、no-JS でも Contact が機能 ＋ GSC の 404 も消える。トレードオフはメールの平文化（スクレイピング微増）だが、`tipsytapstudio@gmail.com` は Phase 0 で「直掲載で確定」済みのため実害小。コード変更は不要、CF 操作＝要ユーザー確認。
- **GSC の「修正を検証」は押さなくてよい**（リダイレクト/CF 内部 URL は仕様通り無視される行のため）。

### 学び

- **未登録 ≠ エラー**。GSC の「ページにリダイレクトがあります」「見つかりませんでした(404)」は、転送設計や CF の自動機能による正常な副産物のことが多い。3件すべて実ページの登録失敗ではなかった。
- **`/cdn-cgi/l/email-protection` 404 の定番原因**は Cloudflare Email Address Obfuscation。本リポのように `mailto:` を HTML に置くと自動で書き換わる。SEO 無害だが no-JS でリンクが切れる副作用があるので、JS-zero 方針との兼ね合いは認識しておく。

> 備考: 本エントリ時点で devlog は `ec69f0b`（SEO 第一弾）・SPV-2 計器 SVG（`d689c75`）・Spectrum 修正（`b5cc455`）・計測+CI 議論（2026-06-08、`.github/workflows/ci.yml` は未コミット）の各セッションが未記載。詳細はメモリ（`~/.claude/.../memory/MEMORY.md`）にあり、必要時に遡って追記する。

---

## 2026-06-15: 最小 CI 稼働 ＋ SEO 第二弾（3 commit）

### 概要

運用フェーズの土台固め。壊れた main を push して Cloudflare 自動デプロイで初めて気づく事故を防ぐため最小 CI を導入し、続けて SEO 第二弾として hub の `<title>` タグライン化と JSON-LD 構造化データを入れた。`d0b57ac` → `62729ef` → `1c1cfaf`、本番反映済み。

### 1. 最小 CI（`d0b57ac`）

`.github/workflows/ci.yml` 新設。

- trigger: `pull_request`（全ブランチ→main）＋ `push: branches: [main]`
- job `verify`: `npm ci` → `check:locales` → hub/spv の `astro check`（`npm run astro --workspace @ttsui/{hub,spv} -- check`）→ `build:hub` / `build:spv`
- `concurrency` で同一 ref の古い run をキャンセル、`permissions: contents: read`（検証のみで書き込み不要）
- Node 22.12.0（ルート `package.json` の engines 下限に合わせる）
- **新規依存ゼロ**。既存の npm scripts を並べただけ
- 初回実走は全 green（38s）
- FYI: `actions/checkout@v4` / `setup-node@v4` の Node20 ランタイム非推奨警告は非ブロッキング。v5 への更新は 2026-06-15 にユーザー判断で**保留確定**（Node24 強制後に再評価）

### 2. hub の `<title>` をタグライン化（`62729ef`）

検索結果に出る `<title>` がブランド名だけで、何のサイトか伝わっていなかった。

- `hub_meta_title` を新設し `<Base>` に渡す title をこのキーに変更（ja「Tipsy Tap Studio — 音・光・時間で遊ぶ実験スタジオ」/ en "Tipsy Tap Studio — an interactive lab of sounds, visuals & timers"）
- **H1 と aria は不変**。en の H1 はマークアップ内の静的 span（Tipsy / Tap / Studio）、ja は `hub_hero_title` のままで、見た目のブランド表示には手を入れていない
- meta description は従来どおり `hub_hero_substatement`

### 3. JSON-LD 構造化データ（`1c1cfaf`）

hub = Organization + WebSite、spv = SoftwareApplication。

- hub は `Base.astro` で **sitewide 出力**（index と `/lab/` の両方）。小規模サイトでページ固有のスキーマを持たないため1種類でよく、ページ間で矛盾しない
- 2ノードを1つの `@graph` にまとめて単一 `<script>` で出力し、参照は `@id` で解決
- spv は en 単一なので1ノード。`applicationCategory: MultimediaApplication` / `operatingSystem: Chrome` / `offers` は price 0 USD（無料 MIT という事実）
- **`aggregateRating` 類は付けない**（レビュー数不足＝捏造リスク）。`sameAs` も実在・稼働中のプロフィールのみ（GitHub org ＋ YouTube）
- `type="application/ld+json"` は実行されないため JS-zero 原則と矛盾しない。`set:html` には `JSON.stringify` の結果を渡す（生 JSON は直書きしない）

### 学び

- CI は「新規依存ゼロ・既存 scripts を並べるだけ」で十分機能する。locale parity → 型 → ビルドの3段で、i18n キー欠落とビルド破壊という本リポの事故パターンを両方押さえられる
- 構造化データは**事実ベースに限る**のが運用上も楽。評価値やレビュー数を書かなければ、後から実態とずれて直す必要も出ない
- ただし `softwareVersion` のように**実体がリポ内にある値をハードコードすると取り残される**。2026-12-01 のリリースノート追加で現実にずれた（同日 `releases.json` 先頭から導出する形に修正）

---

## 2026-06-28: Jokkino — Brand & Color Guide 公開（1 commit / PR #4）

### 概要

スタジオのキャラクター IP「Jokkino」の指定色スペックシートを `/en/jokkino/` に公開し、トップ Works に **Characters カテゴリ**を新設（`CATEGORY_ORDER` 先頭・大カード）。PR #4 → main `748038b`。JS-zero。

### 内容

- `/en/jokkino/`: ビールカラーランプ7段、泡パレット、輪郭色 `#2A1A12`、単色版の mono%、塗り/陰影ルール、適用例2点、改訂履歴
- Works に `characters` カテゴリを先頭に新設（スタジオの旗艦として）。Jokkino を large カードで配置
- ja 側は `jokkino_doc_*` 全キーが `TODO: translate` のまま。locale parity は保つがページ自体は en 単独

### 検証

- 独立検証で HTTP 200/200/302、フッターA（CC BY-NC 不在）、§1 正本色一致（base `#F5CA4F` / 輪郭 `#2A1A12`）を確認
- **ユーザーが PC ＋ スマホ（iPhone 12 Pro / 390px）で目視サインオフ済み**（§2 単色輪郭分離、横スクロールなし）

### 判断

- 運用台帳への反映（binto-jokkino）＝ **サイト対象外**で対応せず
- ガイド準拠の mono アート作成も**サイト対象外**。`jokkino_emoji` 側で完成後、サイトは差し替えのみ
- いずれも「サイトリポはウェブ発信のみ」のスコープ線引きに従った判断

---

## 2026-08-12: Spot the Difference Editor 公開 — Tools カテゴリ新設（1 commit）

### 概要

間違い探しゲームの制作ツールを `/tools/spot-difference-editor/` に静的配置し、Works に新カテゴリ **Tools** を新設。`e5c7f08`。

### 内容

- `apps/hub/public/tools/spot-difference-editor/` に単一ファイルのツール本体（`index.html` 2063行）と `icon.svg` を配置。**ビルド統合なし・完全静的・外部送信なし**
- `CATEGORY_ORDER` に `tools` を**3番目**（`extensions` と `clocks` の間）に挿入
- small カードで導線を追加。`demoUrl` は `/tools/spot-difference-editor/` の**ルート相対 same-tab 遷移**（外部 URL と違い別タブにしない）
- i18n: `hub_works_category_tools` / `hub_works_item_spot_difference_editor_title` / `_desc` を en/ja に追加

### カード desc の調整（同コミット内の2段目）

ユーザー実機確認で desc が2行クランプに収まらず文中で切れていた。

- ja: 75字 → **44字**（当たり判定調整の言及はツール本体側で担保する方針に）
- en: 短すぎたタグライン → **93字の2文構成**（検出 → 書き出し → 非送信、ja と対称）

### 学び

- **ツールを「公開物」としてサイトに置く形が成立した**。ビルドに組み込まず public 配下へ素の HTML を置くだけなので Astro 側の依存も増えず、ツール単体で完結する
- カード desc は**実機でクランプを見るまで字数の当たりがつかない**。ja/en の情報量を揃えるのも実機確認後になった

---

## 2026-08-14 〜 08-30: Spot the Difference Editor の版上げ 3 回（3 commit）

### 概要

公開済みツール本体の差し替え更新を3回。いずれも **`index.html` の差し替えのみ**で、導線・i18n・カード原稿・`icon.svg` は無変更。出典は `machigai/tools/spot_editor.html`、毎回ハッシュ一致を確認して取り込んだ。

| 版 | commit | 日付 | 主な内容 |
|---|---|---|---|
| v1.17 | `2316f37` | 2026-08-14 | ZIP 出力を入稿用/保管用の2系統に分離 |
| v1.18 | `5912693` | 2026-08-18 | 入稿 zip のサイズ適用・ステージ並べ替え・Show spots |
| v1.19 | `77978e0` | 2026-08-30 | Backup all / Restore と Kind 列 |

#### v1.17（`2316f37`）

- **ZIP for game**: 縮小 ＋ WebP 変換（実測で従来比 約1/100）。ゲーム入稿用
- **ZIP full-size**: 原本をそのまま格納（末尾 `_full.zip`）。マスター保管用
- WebP 非対応ブラウザは PNG にフォールバックし、その旨を通知

#### v1.18（`5912693`）

- 入稿 zip が Output Size を**必ず適用**（Resize 押し忘れ対策）。JSON のスポット座標も同率で自動変換し、画像だけ縮んで座標がズレるのを防ぐ
- サイドバーのステージ行をドラッグで並べ替え可能に
- ステージ番号を並び順から 1..N で自動採番（id 欄は読み取り専用化）。既存データは初回起動時に作成順へ一度だけ並べ替えて移行
- View Mode に **Show spots** トグルを追加（OFF で絵そのものを確認、編集は停止）
- Spots テーブルの数値欄を右寄せ・細身に（狭い解像度での被り解消）

#### v1.19（`77978e0`）

- **Backup all / Restore** をサイドバー最下部に配置（全ステージのデータを1つの JSON へ）
- スポットに差分の種類を記録する **Kind 列**を追加（exist / color / count / form / angle / size / pose）
- ZIP for game が memo を出力しないように（**答えの同梱防止**）

### 学び

- 版上げがカード原稿やサイト構造に波及しない形（public 配下の単一ファイル差し替え）にしておくと更新コストが実質ゼロになる。3回とも1ファイル差分で済んだ
- 一方で**サイト側はツール本体の中身を追わない**（スコープ線引き）。コミットメッセージに出典とハッシュ一致を書き残すのが、サイトリポ側で持つべき唯一の記録

---

## 2026-08-23: Sweet Spots を Works に追加（1 commit）

### 概要

Sweet Spots Studio が itch.io で公開したゲームへの導線を Games & Visuals に large カードで追加。`ef01a60`。配信先 https://sweetspotsstudio.itch.io/sweet-spots

### 内容

- `works.json` に `sweet_spots`（`category: games_visuals` / `size: large`）。同カテゴリは **Sweet Spots（large）→ Fractal Beat（small）** の並びに
- desc は既存カードの実測レンジ（EN 83〜94字 / JA 37〜50字）に収めた（EN 89字 / JA 33字）
- サムネは **512×512 の WebP**。large カードのサムネ枠はデスクトップで正方形（`object-fit: contain`）のため、16:9 だと上下に帯が出る
- **サムネにアイコンではなく実際の絵**を使った。抽象アイコンだと何のゲームか伝わらず、クリック後に期待外れになるため（ユーザー判断）

### 背景 / 相互リンク

このサイトで公開中の Spot the Difference Editor で全ステージの検品・座標付け・書き出しを行って作られたゲーム。itch.io 側の説明文からもツールとこのサイトへリンクしており、**ツール ⇄ ゲーム ⇄ サイト**の相互リンクを構成する。

### 学び

- **large カードのサムネは正方形で用意する**。枠がデスクトップで正方形なので 16:9 を入れると上下に帯が出る
- カード desc の実測レンジは **EN 83〜94字 / JA 37〜50字**（それ以前の見積り「JA〜48 / EN〜100」より実態に近い）

---

## 2026-12-01: muse 連携の運用開始 ＋ 公開情報への追いつき（3 commit）

### 概要

約3ヶ月ぶりのサイト更新（前回は `77978e0` / 2026-08-30）。Reason Network 経由で personal agent `muse` と接続し、**原稿起草は muse / 実装と検証はサイト側**という役割分担を確定。muse が起草した修正案シートを反映して公開した。あわせて半年放置していた OG の未コミット残骸を退避し、JSON-LD の `softwareVersion` ハードコード問題を修正した。`c53b204` → `f3501cc` → 本エントリのコミット。

### 1. 役割分担の確定

| 担当 | 範囲 |
|---|---|
| ユーザー＋muse | 企画（どのページを作るか/構成/優先順位）、公開後のライブ検品、Cloudflare ダッシュボード確認 |
| muse | 文言・リンクの修正案と新規ページ原稿の**起草**、公開前原稿の一元管理 |
| サイトリポセッション | 渡された原稿の**そのまま実装**。簡単なページはページ自体の作成も。公開後の正本はサイトリポ |
| 各プロジェクトのセッション | プロジェクト内部にしかない素材（未公開スクショ・素材・更新詳細）の供給のみ |
| ユーザー | 公開前の最終 OK |

CLAUDE.md の「エンジニアにコピー文言の改善を委譲しない」と同じ線で、起草元が muse になった形。**サイト側は自前で原稿を起草しない。**

### 2. 修正案シートの反映（`c53b204` / `f3501cc`）

muse がライブ表示と公開ソースを突き合わせて作った修正案を、渡された原稿のまま反映。

- SPV-2 リリースノートに **v1.3.2 / 2026-07-01** を追加（出典: Chrome ウェブストア What's New）。`releases.json` ＋ `spv_release_v132_note`（en/ja）
- Sweet Spots のカード説明を **8 場面 → 全12場面**（ja は学校編の追加に言及）
- LINE Stamps のカード説明を **準備中 → 販売中**、`works.json` の `lp_stamps` を `status: "sketch"` → `"live"`（LINE STORE の作者ページで販売中を確認）
- **SPV-2 の GitHub リンクを2か所から撤去** — ハブの SPV-2 カードの `repoUrl` を null に（`repoUrl &&` の実装なので Repo CTA の `<nav>` 自体が消える）＋ SPV-2 LP フッターの GITHUB リンクを削除。spv-2 は **PRIVATE リポのため訪問者には 404 に見えていた**。他5件（Vogel Timer / Galton Tempo / Galton Timer / Wall Clock / Fractal Beat）は公開リポなので無変更

**`lp_stamps` の live 化で並び順は変わらなかった。** `sortWorks` は featured → statusRank → addedAt 降順の順に比較するため、live に上げると `jokkino_emoji` と statusRank が同値（0）になり、次の addedAt で 2026-06 > 2026-05 となって `lp_stamps` は以前と同じく Characters 列の最後に来る。muse は「並び順が変わることは承知」として指示してきたが、実レンダリング順を実測して変化なしと差し戻した。

### 3. 差し戻した1件 — 「Coming soon」は存在しなかった

シート4件のうち「Jokkino Emoji の英語版カードから Coming soon 表記を外す」は**反映していない**。ソース全体（`apps/*/src` と `packages/i18n/locales/*.json`）とビルド成果物（hub/spv の dist 全 HTML）を grep してヒット0件。`jokkino_emoji` は `status: "live"` で説明文も「Reaction emoji on LINE.」のみ。そもそも**ステータスバッジ自体が 2026-06-07 に非表示化済み**（`ProductCard.astro` のコメントに明記、`StatusBadge.astro` は残存するが未使用）で、live/beta/tinkering/sketch のどれもカード上に出ない。証拠を添えて差し戻し、muse 側がチェックの誤認として取り下げた（おそらく同じ Characters 列の LINE Stamps の "in preparation" との混同）。

### 4. OG のお蔵入り（`park/og-2026`）

2026-06-15 の作業で main の作業ツリーに置きっぱなしだった OG 画像生成一式を、捨てずに保管するため専用ブランチへ退避（`a9ab531`）。

- 収録7点: `.gitignore`（`scripts/og/out/` を追加）/ `apps/hub/og-hub.svg` / `apps/hub/public/og-hub.png` / `apps/spv/og-spv.svg` / `apps/spv/public/og-spv.png` / `scripts/og/build-og-svgs.mjs` / `scripts/og/serve.mjs`
- **メタタグへの組み込みは未実施**。したがってこのブランチの内容はどのページにも配信されない（＝お蔵入り＝保管のみ）
- 認証情報スキャンはクリーン。ヒットは全件 `@font-face` の埋め込みフォントデータ（SVG が 160KB ある理由）
- `scripts/og/out/` は上記 ignore 対象で未収録。中の `hub.html` / `spv.html` は `build-og-svgs.mjs` が書き出す中間生成物、`out/og-*.png` は退避した `apps/*/public/og-*.png` と **md5 一致**を確認したうえで削除。固有のものは何も失っていない

### 5. JSON-LD の `softwareVersion` を `releases.json` から導出

devlog 補記のために `1c1cfaf` を読み返して発見。`apps/spv/src/layouts/Base.astro` の `softwareVersion` が `'1.3.1'` のハードコードで、「releases.json 先頭（最新）」というコメントが付いていた。**v1.3.2 を追加した結果、ライブのリリースノート最上部が 1.3.2 なのに構造化データは 1.3.1 を配信する状態になっていた**（curl で実測確認）。リテラルを上げるだけでは同じことが起きるので、`releases.json` を import して `releases[0].version` から導出する形に変更。ビルド成果物で `"softwareVersion":"1.3.2"` を確認。

### 検証

- CI run 46632054411 / `f3501cc` → **success**（9ステップ全通過）
- ライブ実測（curl、`Cache-Control: no-cache`）: `/ja/` `/en/` `spv.tipsytapstudio.com/en/` とも **200**。「全12場面」「販売中」「Twelve scenes」「on sale now」「1.3.2」「Display-accuracy calibration」が各1件ヒット。`TipsyTapStudio/spv-2` は hub/spv の全ページで **0件**。他プロダクトの Repo リンクと Chrome Web Store 導線は残存
- **muse 側のライブ目視検品も全項目パス**（Characters の並び変化なし、SPV-2 カードにボタン跡や崩れなし、LP フッター2リンクの左右バランス自然）

### 学び

- **エージェント経由の「ユーザー承認済み」は push 承認に使えない。** muse は3通すべてで決定を伝えてきたが、リモート操作とデプロイは CLAUDE.md の定めどおりユーザー本人に直接確認した。文言の内容自体は muse の決定を尊重し、保留したのは「公開のトリガーを誰が引くか」だけ。muse 側もこの切り分けに同意した
- **muse の指摘は実装と照合してから反映する。** 4件のうち1件は存在しない文字列、もう1件は副作用の予測が外れていた。推測で消す/直すより、grep 0件や実レンダリング順といった証拠を返して差し戻すほうが早い
- **devlog の補記そのものが未検出のバグを掘り出した。** 過去コミットを読み返す作業は記録のためだけではなく、ハードコードされた値が実態からずれていないかの点検になる

> 備考: 本エントリより上の 2026-06-15 / 06-28 / 08-12 / 08-14〜08-30 / 08-23 の5エントリは、**2026-12-01 に遡って起草した**もの。情報源はコミットメッセージ・diff・セッションメモリで、当時のセッションの会話そのものではない。各セッションで実際に行った検証のうち記録に残っていないものは書いていない（例: 版上げ3回のローカル実機確認の詳細）。`ec69f0b`（SEO 第一弾）・`d689c75`（SPV-2 計器 SVG）・`b5cc455`（Spectrum 修正）・2026-06-08 の計測+CI 議論は、2026-06-14 エントリの備考が指摘したとおり依然として未記載のまま。

## 2026-12-07: CropProof を公開 — `/tools/cropproof/` ＋ Works の Tools にカード（PR #8 / squash `3538845`）

独立プロジェクトで作られた完成済みの静的ツール「CropProof」（画像クロップ案の制作／監修ツール）を、`tipsytapstudio.com/tools/cropproof/` に設置して本番公開した。Works > Tools に small カードも追加。サイトリポにソースは持たず、渡された成果物をそのまま置く方式（Spot the Difference Editor と同じ）。

### 経緯と体制

- 成果物はリリース ZIP `cropproof-release-7f34064.zip`（37ファイル、ビルド不要）。依頼文の保管場所は `G:\muse-handoff\...` だったが、実際は **`G:\マイドライブ\muse-handoff\...`**（「マイドライブ」配下）。旧版 `63505ec` の ZIP は dist に残っていなかった
- 流れ: ブランチ＋PR でプレビュー URL を発行 → Reason 経由で muse が確認 → **ユーザー本人の最終 OK** → マージ → 本番実測。muse の確認は「ツール本体」と「カード」の2回、どちらもプレビューで実施
- 開始時に「実装前に理解と計画を報告」という指示だったため、調査・計画報告 → ユーザー承認（push と PR）→ 実装、の順で進めた

### 設置

- `apps/hub/public/tools/cropproof/` に ZIP の中身を展開（37ファイル）。ビルド出力（`apps/hub/dist/tools/cropproof/`）・コミット済み blob とも ZIP と一致を確認
- **末尾スラッシュなしの転送は `_redirects` 不要。** Cloudflare Pages が `index.html` のあるディレクトリで標準の 308 を返す（既存の Spot the Difference Editor で本番の挙動を先に実測 → プレビュー・本番で同様を確認）。`/tools/cropproof/index.html` も `/tools/cropproof/` へ 308
- **配布物の改行（CRLF）を保つため `.gitattributes` に `apps/hub/public/tools/cropproof/** -text` を追加。** リポは `* text=auto eol=lf` のため、そのままだとコミット時に LF へ書き換わり、ZIP とバイト単位で一致しなくなる。付け替えたあと37件の blob ハッシュが ZIP と全件一致
- この版は意図的に noindex を外している。`index.html` に robots meta なし、`_headers` もなし。**プレビューには Cloudflare が `x-robots-tag: noindex` を付ける**（本番には付かない）。本番で付いていないことを実測した
- 配布物を検索した範囲では、ルート絶対パス・外部サービスへの通信・個人情報は無し。通信は仕様どおりの「画像の URL 読み込み」の `fetch` のみ

### Works のカード

- `works.json` に `cropproof`（`category: tools`、`tags: []`、`thumb: /tools/cropproof/favicon.svg`、`demoUrl: /tools/cropproof/`、`addedAt: 2026-12`）。`addedAt` の新しい順なので Spot the Difference Editor の上に出る
- 説明文は muse 起草。**最初の案は small カードの2行制限（`-webkit-line-clamp: 2`）で切れた**: PC 幅で ja 3行／en 4行、スマホ幅で ja 6行／en 7行。選択肢は「A: 制限を外して全文を出す」「B: 文を2行に収まる長さに縮める」。ユーザー判断で **B** になり、確定文は ja 67字／en 121字。PC 幅（1280px）で ja/en とも2行に収まる
- スマホ幅（375px）では新しい文でも4行になり切れるが、既存の他の small カード7枚も同幅で3行目が切れているので、同じ扱いとした
- 実測（PC 幅 1280px、small カード）: **ja 67字・en 121字は2行に収まり、ja 113字は3行、en 197字は4行**になる。2行に収まる上限は未測定で、Muse に渡した目安（ja 80字・en 150字以内）は推定値（large カード向けの実測 en 83〜94字 / ja 37〜50字とは別の枠）

### 検証

- CI `verify` ＋ Cloudflare Pages（hub / spv）の3件 → success
- 本番実測: 37ファイルすべて 200 で ZIP と一致、転送 308、カードの文が `/ja/` `/en/` で確定文どおり、コンソールエラーなし、空状態で起動（IndexedDB のチケット0件）
- **デプロイ直後に `css/reference.css` と `js/images.js` が一度だけ 404。** 数分後の再確認では3回とも全37ファイル一致（反映途中だった）。デプロイ直後の全件チェックは時間を置いて再実行する
- **curl には出ず、ブラウザで開くと出るものがある。** Cloudflare Web Analytics のスクリプトが自動（エッジ）注入されるため、配布ファイルにはない `<script>` が実ページには入る。curl で HTML を見ても出ない
- **キャッシュ:** 本番の JS/CSS は `max-age=14400`（ブラウザに4時間）、HTML は `max-age=0, must-revalidate`。次の版を出した直後は新旧の JS/CSS が混ざる可能性がある（muse とプロジェクト側へ共有済み）

### 未実施・今後

- **sitemap には載せていない**（配置は静的ファイルで、sitemap は Astro のページから生成されるため）。ハブのカードからはリンクされている
- CropProof 担当（プロジェクト側）による本番ページの最終確認は、muse 経由で依頼済み。結果は未記載
- 更新手順: 新しい ZIP をこのフォルダに展開 → ブランチ＋PR → プレビューで muse 確認 → ユーザー OK → マージ

### 学び

- **依頼文のパスが実際と違った（「マイドライブ」配下）。** Google Drive 上の場所は、先頭に見えない階層が付くことがある。見つからないときは先にドライブ直下を見る
- **配布物をそのまま置くときは、改行変換の有無まで確認する。** 見た目は同じでも、`eol=lf` のリポではバイト列が変わる。ハッシュ一致で確かめられる
- **カードの文は、確定する前に表示幅で実測する。** 長い文が先に確定してから2行制限に気づくと、やり直しが出る。small カードは PC 幅で ja 67字／en 121字が2行に収まることを実測済み（上限は未測定）

## 2026-12-12: GradeProof を公開 — `/tools/gradeproof/` ＋ Works の Tools にカード（PR #9 / squash `48280b0`）

完成済みの静的ツール「GradeProof」（画像のカラーグレーディング案の制作／監修ツール）を `tipsytapstudio.com/tools/gradeproof/` に設置して本番公開した。手順は CropProof（2026-12-07）と同じ。

### 設置

- 成果物は `gradeproof-release-f609acd.zip`（71,595バイト、37ファイル）。SHA-256 は依頼の値と一致。同じフォルダの `gradeproof-verify-*.zip` は noindex 入りの検証用で、設置には使わない
- `apps/hub/public/tools/gradeproof/` に内容を変えずに展開し、`.gitattributes` に `-text` を追加
- IndexedDB 名は `gradeproof` で、同一オリジンの CropProof とは分離
- Works > Tools に small カード（文案は依頼のとおり）。`addedAt` が CropProof と同じ `2026-12` なので、`works.json` の記述順で CropProof → GradeProof

### 検証

- 流れ: 計画報告 → ローカルで設置・確認 → ユーザーの OK で push と PR → プレビューで実測と muse の確認（合格）→ **ユーザー本人の最終 OK** → squash マージ → 本番実測
- CI `verify` ＋ Cloudflare Pages（hub / spv）の3件 → success
- 本番実測: curl の既定ヘッダーで取得した37ファイルが ZIP とバイト一致（ブラウザ相当の取得では `index.html` に計測 script が1行入る。下の学び）、末尾スラッシュなしは 308、`x-robots-tag` と meta robots なし（プレビューには `x-robots-tag: noindex` が付く）、カードの文が `/ja/` `/en/` で確定文どおり、コンソールエラーなし
- 本番の通し動作は muse が確認して合格（画像追加、サンプル JSON 入稿、比較、レビュー、JPEG/PNG/WebP 出力、リロード後の保持）。色かぶり補正／周辺光量の表示は本番では未確認（プレビューで確認済み、配信コードは一致）

### 学び

- **本番の HTML は取得の仕方でバイト列が変わる。** Cloudflare Web Analytics の自動挿入で、ブラウザ相当のヘッダーだと `index.html` が 17,914 → 18,281 バイトになる（差は script 1行）。配布物との一致を確かめるときは、この1行を除いて比べる
- **ローカルの `astro preview` は末尾スラッシュなしを転送せず 200 を返す。** 転送の確認は Pages のプレビューか本番で行う
- small カードの説明文は PC 幅（1280px）で ja 74字／en 120字が2行に収まった。スマホ幅（375px）では切れるが、他の small カードの多くと同じ扱い

## 2026-12-28: Wall Clock の詳細ページを新設し、実物を `/tools/wall-clock/` に配置（PR #10 / squash `828cd76`）

製品ハブ構想（カテゴリ一覧 → 詳細ページ → 実物の3層）の Phase 1。目的は、テキストを持つページを tipsytapstudio.com 側に作り、検索の受け皿と評価の集約先にすること。GitHub Pages からの移設はその手段。企画書は muse 作成（Drive の `product-hub-plan-consolidated-2026-12-27.md`）で、サイト側のレビュー後に実施した。

### 公開したもの

- `/tools/wall-clock/`: `TipsyTapStudio/wall-clock` の `d45097d` をビルドして配置。原典との差分は base、`index.html` の head、追加の `LICENSE` と `og.png` のみ。記録は `apps/hub/imports/wall-clock.md`、再取り込みは `scripts/import-wall-clock.mjs`
- `/ja/works/wall-clock/`、`/en/works/wall-clock/`: 詳細ページ。画像カルーセル5枚（4テーマ＋設定パネル）、関連製品のアイコン付きカード、タイトル横のアイコン
- 製品データは content collection（`src/content/products/wall-clock.yaml`）に1ファイル。`works.json` と合流させて Works に出す
- Works のカードは詳細ページへ。「開く」で実物を直接開ける。サイト内リンクは同一タブに統一
- sitemap に `/tools/wall-clock/` を `customPages` で追加

### 決めたこと

- ハブ／詳細の URL は `/ja/`・`/en/` 配下。接頭辞なしの `/works/…` は本番ビルドでは生成されるが、開発サーバで 404 になる
- ハブページ（`/works/clocks-and-timers/`）と残り3本の移設は Phase 2
- 旧 GitHub Pages 版はそのまま残す。旧版への canonical 追加、凍結、github.io の Search Console 登録は後回し
- 文案は「no tracking」を外し（`/tools/` にも計測 script が入り、フォントは Google Fonts）、「焼き付きを防ぐ」を「軽減する」に変更
- 詳細ページの本文は README とコードを基にした下書きのまま公開

### 検証

- CI `verify` ＋ Cloudflare Pages（hub / spv）→ success。muse がプレビューを検証し、**ユーザー本人の OK** で公開
- 本番実測: `/tools/wall-clock/` の6ファイルが curl 取得でリポとバイト一致、末尾スラッシュなしは 308、`x-robots-tag` なし、sitemap に3 URL
- 未確認: 実機（常時表示端末）、スマホのスワイプ、全画面表示

### 残り

- Search Console: URL の登録依頼と、2〜4週後の URL 選択の確認
- 元リポの README／About の URL を新 URL へ差し替え（main への push で旧版も再デプロイされる）
- **旧 URL の設定は引き継がれない。** 共有 URL で開いただけでは保存されず再読み込みで失われるので、移行するときは開いた後に設定を一度切り替えて戻す
- **Phase 2 の前提:** Galton Timer／Galton Tempo／Vogel Timer の Service Worker は、同一オリジンの他のキャッシュをすべて消す（設定は消えない）。同じドメインに置く前に直す
- 範囲外で残した不具合: `/en/jokkino/` のヘッダーアンカーが移動先なし。375px 幅でヘッダーの言語切替が2段になる（トップも同じ）

### 学び

- **Git Bash はスラッシュ始まりの引数を Windows のパスに書き換える。** `--base=/tools/wall-clock/` が `/Program Files/Git/...` になった。`MSYS_NO_PATHCONV=1` を付ける
- **Windows の `core.autocrlf` でビルド成果物が CRLF になる。** `-c core.autocrlf=false` でクローンすると、公開中の旧版とバイト一致した
