// Every UI string goes through this dictionary (spec §1).
// Keys and wording follow the reference implementation; keys marked (new)
// belong to features the prototype did not have.

const STRINGS = {
  "ui.settings": ["Settings", "設定"],
  "ui.language": ["Language", "言語"],
  "ui.stage": ["Stage", "ステージ"],
  "stage.ph": ["Stage (optional)", "ステージ（任意）"],
  "stage.preset1": ["Generated-output review", "生成物レビュー"],
  "stage.preset2": ["Grading proposal review", "グレーディング案レビュー"],
  "stage.preset3": ["Finished-draft review", "仕上げ稿レビュー"],
  "ui.ticketPrefix": ["Ticket Prefix", "チケット接頭辞"],
  "ticket.ph": ["e.g. SS-", "例：SS-"],
  "side.thisImage": ["This image", "この画像"],
  "side.advanced": ["Advanced", "詳細設定"],

  "queue.title": ["Review Queue", "監修キュー"],
  "queue.overviewHeading": ["Overview", "一覧"],
  "queue.openTitle": ["Open", "未完了"],
  "queue.doneTitle": ["Done", "完了"],
  "queue.openItem": ["Open {name}", "{name} を開く"],
  "queue.noVerdict": ["No verdicts yet", "まだ判定がありません"],
  "queue.progress": ["Done <strong>{done}</strong> / {total} · Plan {plan} · Proof {proof} · Output {output}", "完了 <strong>{done}</strong> / {total} · 計画中 {plan} · 監修中 {proof} · 出力中 {output}"],
  "queue.navCount": ["{done} of {total} finished", "{total}件中 {done}件完了"],

  "wf.plan": ["Plan", "計画中"],
  "wf.proof": ["Proof", "監修中"],
  "wf.output": ["Output", "出力中"],
  "wf.done": ["Done", "完了"],
  "wf.short.plan": ["Plan", "計画"],
  "wf.short.proof": ["Proof", "監修"],
  "wf.short.output": ["Output", "出力"],
  "wf.short.done": ["Done", "完了"],

  "verdict.perfect": ["Perfect", "完璧"],
  "verdict.good": ["Good", "いい感じ"],
  "verdict.almost": ["Almost", "おしい"],
  "verdict.bad": ["Bad", "だめ"],
  "verdict.out": ["Out", "論外"],
  "badge.condSuffixMark": [" (conditional)", "（条件付き）"],

  "item.back": ["← Back to List", "← 一覧に戻る"],
  "item.backAria": ["Back to List", "一覧に戻る"],

  "intake.title": ["Intake", "入稿"],
  "intake.load": ["Load", "読み込む"],
  "intake.ph": ["Paste this ticket’s JSON here (its slots 1 / 2 / 3)", "このチケットの JSON をここに貼り付け（スロット 1 / 2 / 3 分）"],
  "intake.textLabel": ["This ticket’s JSON to load", "読み込むこのチケットの JSON"],
  "intake.note": ["Paste this ticket’s JSON (its entry from Export Results) and press Load to fill slots 1 / 2 / 3 from it.", "このチケットのJSON（結果を出力のこのチケット分）を貼って「読み込む」を押すと、スロット 1 / 2 / 3 に反映されます。"],
  "intake.loaded": ["Loaded", "読み込みました"],
  "intake.errEmpty": ["Nothing to load — paste this ticket’s JSON first.", "読み込む内容がありません — 先にこのチケットの JSON を貼り付けてください。"],
  "intake.errParse": ["Could not parse the JSON ({msg}). Nothing was changed.", "JSON を解析できませんでした（{msg}）。何も変更されていません。"],
  "intake.errShape": ["No usable data for this ticket — expected one ticket’s JSON (slots 1 / 2 / 3 with recipe), e.g. this ticket’s entry from Export Results. Nothing was changed.", "このチケットに使えるデータがありません — 1チケット分の JSON（recipe 入りスロット 1 / 2 / 3）、たとえば結果を出力のこのチケットのエントリが必要です。何も変更されていません。"],
  "intake.errMismatch": ["That JSON belongs to {other} — this screen is ticket {ticket}. Nothing was changed.", "その JSON は {other} のものです — この画面はチケット {ticket} です。何も変更されていません。"],
  "tip.help": ["Show explanation", "説明を表示"],

  "export.btn": ["Export Results", "結果を出力"],
  "export.noneReady": ["No finished items to export yet — Export Results covers Output and Done items only.", "出力できる完了アイテムがまだありません — 結果を出力の対象は出力中と完了のみです。"],
  "export.itemBtn": ["Export Result (JSON)", "結果を出力（JSON）"],
  "export.textLabel": ["Exported review results", "出力された監修結果"],
  "export.download": ["Download (.json)", "ダウンロード（.json）"],
  "export.downloaded": ["Downloaded {file}.", "{file} をダウンロードしました。"],

  "ctl.outputWidth": ["Width", "幅"],
  "ctl.matchWidth": ["Match Original Width", "元画像の幅に合わせる"], // (new) translation
  "status.loadFailed": ["Failed to load image.", "画像の読み込みに失敗しました。"],

  "aria.queueNav": ["Review queue navigation", "監修キューのナビゲーション"],
  "aria.closeQueue": ["Close queue panel", "キューパネルを閉じる"],
  "aria.closeSettings": ["Close settings panel", "設定パネルを閉じる"],
  "aria.settingsPanel": ["Settings panel", "設定パネル"],
  "aria.slotBar": ["Grading proposals — select a slot to edit it", "グレーディング案 — 編集するスロットを選択"],
  "aria.slotThumb": ["{name} slot {n} thumbnail", "{name} スロット {n} のサムネイル"],
  "aria.stagePresets": ["Stage sample presets", "ステージのサンプルプリセット"],
  "aria.outputWidth": ["Output Width", "出力幅"],

  // workflow (reference wording)
  "wf.request": ["Request Review", "監修依頼"],
  "wf.return": ["Complete Review", "監修完了"],
  "wf.complete": ["Complete", "完了"],
  "wf.sendback": ["Send Back", "差し戻し"],
  "overlay.proofing": ["[In Proofing]", "[監修中]"],
  "overlay.production": ["[In Production]", "[制作中]"],
  "mode.production": ["Production", "制作"],
  "mode.review": ["Review", "監修"],
  "mode.switchToProduction": ["Mode: Review — switch to Production", "モード：監修 — 制作に切り替える"],
  "mode.switchToReview": ["Mode: Production — switch to Review", "モード：制作 — 監修に切り替える"],
  "queue.progressReview": ["Done <strong>{done}</strong> / {total} · Proof {proof} · Output {output}", "完了 <strong>{done}</strong> / {total} · 監修中 {proof} · 出力中 {output}"],
  "queue.emptyReview": ["No items have been requested for review yet. Items appear here once Production requests a review.", "まだ監修依頼されたアイテムがありません。制作が監修依頼をすると、ここに表示されます。"],

  // editor (reference wording)
  "view.image": ["Image", "画像"],
  "view.blink": ["Blink", "点滅"],
  "btn.lock": ["Lock", "ロック"],
  "btn.unlock": ["Unlock", "ロック解除"],
  "btn.resetOriginal": ["Reset", "リセット"],
  "lock.titleLock": ["Tap to lock adjustments again", "タップで再びロック"],
  "lock.titleUnlock": ["Adjustments are locked — tap to enable editing", "調整はロック中 — タップで編集を有効化"],
  "lock.ariaLock": ["Lock: disable adjustment controls for this image", "ロック：この画像の調整を無効化"],
  "lock.ariaUnlock": ["Unlock to Edit: enable adjustment controls for this image", "編集のロック解除：この画像の調整を有効化"],
  "ui.direct": ["Direct Input", "直接入力"],
  "verdict.conditional": ["Conditional", "条件付き"],
  "comment.ph": ["Comment (optional)", "コメント（任意）"],
  "badge.condMark": ["Conditional", "条件付き"],
  "aria.stageView": ["Stage view", "ステージ表示"],
  "aria.verdictGroup": ["Review status for the selected slot", "選択中のスロットの監修ステータス"],
  "aria.comment": ["Comment for the selected slot (optional)", "選択中のスロットへのコメント（任意）"],
  "aria.undoDetail": ["Undo: back to the previous parameters for the selected slot", "元に戻す：選択中のスロットを前のパラメータに戻す"],
  "aria.redoDetail": ["Redo: forward to the next parameters for the selected slot", "やり直す：選択中のスロットを次のパラメータに進める"],

  // output (reference wording)
  "btn.downloadImage": ["Download this image — Slot {slot} ({fmt})", "この画像をダウンロード — スロット {slot}（{fmt}）"],
  "btn.cancel": ["Cancel", "キャンセル"],
  "btn.outputImage": ["Output Image", "画像を出力"],
  "btn.completeAnyway": ["Complete anyway", "このまま完了"],
  "btn.saveImage": ["Save Image", "画像を保存"],
  "btn.download": ["Download", "ダウンロード"],
  "dlg.unratedMsg": ["{n} of 3 slots have no grade yet — Complete Review anyway?", "3件中 {n} 件がまだ未評価です — このまま監修完了しますか？"],
  "dlg.unratedSub": ["Unrated slots move to Output without a grade. Grades never gate output, so they can still be output.", "未評価のスロットは評価なしのまま出力中へ進みます。評価で出力が止まることはないので、出力中でそのまま出力できます。"],
  "lb.formatLabel": ["Format", "形式"],
  "lb.saveHint": ["If saving fails, long-press the image", "保存できないときは画像を長押し"],
  "lb.webpUnsupported": ["WebP is not supported in this browser", "このブラウザでは WebP に対応していません"],
  "status.exportReady": ["Ready — {file}", "準備ができました — {file}"],
  "status.exportFailed": ["Export failed.", "書き出しに失敗しました。"],
  "status.notLoaded": ["Image not loaded yet.", "画像がまだ読み込まれていません。"],
  "aria.viewer": ["Image viewer", "画像ビューア"],
  "aria.closeViewer": ["Close viewer", "ビューアを閉じる"],

  // (new) parts the reference did not have — approved screen proposals 1–7
  "create.add": ["Add image", "画像を追加"],
  "create.close": ["Close", "閉じる"],
  "create.drop": ["Drop or paste an image", "画像をドロップ、または貼り付け"],
  "create.choose": ["Choose file", "ファイルを選択"],
  "create.urlLabel": ["Load from an image URL", "画像の URL から読み込む"],
  "create.urlLoad": ["Load", "読み込む"],
  "create.urlFailed": ["Could not load an image from this URL (its server may not allow loading from other sites).", "この URL の画像は読み込めませんでした（配信元が外部からの読み込みを許可していない可能性があります）。"],
  "create.exhausted": ["No more ticket numbers this minute (A–Z used). Try again in a minute.", "この1分の番号（A〜Z）を使い切りました。1分後にもう一度お試しください。"],
  "store.warning": ["Changes are not being saved in this browser. Closing the tab will lose your work — keep any results you need with Export Result (JSON).", "このブラウザには変更を保存できていません。タブを閉じると作業が消えます。必要な結果は「結果を出力（JSON）」で控えてください。"],
  "title.edit": ["Edit title", "タイトルを編集"],
  "manage.replace": ["Replace image", "画像を差し替え"],
  "manage.delete": ["Delete ticket", "チケットを削除"],
  "dlg.deleteMsg": ["Delete this ticket?", "チケットを削除しますか？"],
  "dlg.deleteSub": ["{name} ({ticket}) will be deleted. This cannot be undone, and the number will not be reused.", "{name}（{ticket}）を削除します。元に戻せません。この番号は再利用されません。"],
  "dlg.deleteOk": ["Delete", "削除する"],
  "dlg.replaceMsg": ["Replace the image?", "画像を差し替えますか？"],
  "dlg.replaceSub": ["The three slots, their grades, comments and edit history will be reset.", "3つのスロット・評価・コメント・操作履歴がリセットされます。"],
  "dlg.replaceOk": ["Replace", "差し替える"],
  "slot.empty": ["Empty", "空"],
  "aria.stageColor": ["Stage label color", "ステージラベルの色"],
  "aria.slotPick": ["Slot {n}", "スロット {n}"],
  // grading controls (spec §5, §6)
  "fold.basics": ["Basics", "基本"],
  "fold.extras": ["Extras", "追加"],
  "param.temp": ["Temperature", "色温度"],
  "param.sat": ["Saturation", "彩度"],
  "param.bri": ["Brightness", "明るさ"],
  "param.con": ["Contrast", "コントラスト"],
  "param.tin": ["Tint", "色かぶり補正"],
  "param.vib": ["Vibrance", "自然な彩度"],
  "param.hi": ["Highlights", "ハイライト"],
  "param.sh": ["Shadows", "シャドウ"],
  "param.glo": ["Glow", "グロー"],
  "param.gth": ["Glow Threshold", "グロー閾値"],
  "param.vig": ["Vignette", "周辺光量"],
  "aria.paramValue": ["{name} value", "{name}の値"],
  "aria.paramDec": ["Decrease {name} by {step}", "{name}を {step} 下げる"],
  "aria.paramInc": ["Increase {name} by {step}", "{name}を {step} 上げる"],
  "status.renderFailed": ["This browser could not render the image (it may be too large).", "このブラウザでは画像を描画できませんでした（大きすぎる可能性があります）。"],
};

let lang = "en";

export function T(key, vars = {}) {
  const entry = STRINGS[key];
  let s = entry ? entry[lang === "ja" ? 1 : 0] : key;
  for (const [name, value] of Object.entries(vars)) s = s.split(`{${name}}`).join(String(value));
  return s;
}

/** A string's wording in every language (to recognise preset labels). */
export const variants = (key) => STRINGS[key] ?? [];

/** Switch language and re-render every statically marked element. */
export function setLanguage(next) {
  lang = next === "ja" ? "ja" : "en";
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = T(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-ph]")) el.placeholder = T(el.dataset.i18nPh);
  for (const el of document.querySelectorAll("[data-i18n-aria]")) el.setAttribute("aria-label", T(el.dataset.i18nAria));
}
