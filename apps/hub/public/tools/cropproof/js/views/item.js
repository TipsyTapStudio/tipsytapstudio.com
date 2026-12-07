// The item screen: title, intake, the editor, workflow actions and exports.

import { T } from "../i18n.js";
import { parseIntake, applyIntake } from "../core/intake.js";
import { buildDocument, singleFileName } from "../core/export.js";
import * as flow from "../core/workflow.js";
import {
  state, histories, currentTicket, sortedTickets, statusLabel, capsOf, updateTicket, removeTicket,
} from "../state.js";
import { replaceImage } from "../create.js";
import { $, paintSteps, paintStageChip } from "./common.js";
import { showExport, clearExport } from "./export-panel.js";
import { confirmDialog, closeViewer } from "./dialogs.js";
import { initEditor, paintEditor, resetEditor, withImage, commit } from "./editor.js";
import { initSlotBar, paintSlotBar } from "./slot-bar.js";
import { initReview, paintReview } from "./review.js";

let intakeMessage = null; // { key, vars, error }
let editingTitle = false;
let navigate = () => {};

function paintIntake(ticket) {
  const usable = capsOf(ticket).manage;
  $("intakeText").disabled = !usable;
  $("intakeLoad").disabled = !usable;
  const status = $("intakeStatus");
  status.textContent = intakeMessage ? T(intakeMessage.key, intakeMessage.vars) : "";
  status.classList.toggle("is-error", !!intakeMessage?.error);
  $("intakeText").classList.toggle("is-error", !!intakeMessage?.error);
}

function loadIntake() {
  const ticket = currentTicket();
  if (!capsOf(ticket).manage) return;
  const result = parseIntake($("intakeText").value, ticket);
  if (result.error) {
    const key = `intake.err${result.error[0].toUpperCase()}${result.error.slice(1)}`;
    intakeMessage = { key, vars: { msg: result.message, other: result.other, ticket: ticket.id }, error: true };
    paintIntake(ticket);
    return;
  }
  intakeMessage = { key: "intake.loaded" };
  state.slot = 0;
  histories.forget(ticket.id);
  clearExport($("itemExport"));
  updateTicket(applyIntake(ticket, result));
}

function paintTitle(ticket) {
  const manage = capsOf(ticket).manage;
  if (!manage) editingTitle = false;
  $("itemName").textContent = ticket.title;
  $("itemName").parentElement.hidden = editingTitle;
  $("titleEdit").hidden = !manage;
  $("titleInput").hidden = !editingTitle;
}

function startTitleEdit() {
  editingTitle = true;
  $("titleInput").value = currentTicket().title;
  paintTitle(currentTicket());
  $("titleInput").focus();
  $("titleInput").select();
}

/** Enter or leaving the field keeps the text; Escape or an empty field does not. */
function endTitleEdit(keep) {
  if (!editingTitle) return;
  editingTitle = false;
  const ticket = currentTicket();
  const title = $("titleInput").value.trim();
  if (keep && title && title !== ticket.title) updateTicket({ ...ticket, title });
  else paintTitle(ticket);
}

function paintWorkflow(ticket) {
  const action = flow.primaryAction(state.mode, ticket.status);
  const button = $("handoffBtn");
  button.hidden = !action;
  button.textContent = action ? T({ request: "wf.request", "complete-review": "wf.return", complete: "wf.complete" }[action]) : "";
  button.disabled = action === "request" && !flow.canRequestReview(ticket);
  $("sendBackBtn").hidden = ticket.status !== "proof";
  $("manageRow").hidden = !capsOf(ticket).manage;
}

/** Every transition returns to the queue (spec §5). */
function move(ticket) {
  state.locks.delete(ticket.id);
  updateTicket(ticket);
  navigate({ view: "queue" });
}

async function handoff() {
  commit();
  const ticket = currentTicket();
  const action = flow.primaryAction(state.mode, ticket.status);
  if (action === "request" && flow.canRequestReview(ticket)) {
    histories.forget(ticket.id);
    move(flow.requestReview(ticket));
  } else if (action === "complete-review") {
    const unrated = flow.unratedCount(ticket);
    if (unrated && !(await confirmDialog({
      message: T("dlg.unratedMsg", { n: unrated }),
      detail: T("dlg.unratedSub"),
      ok: T("btn.completeAnyway"),
    }))) return;
    move(flow.completeReview(currentTicket()));
  } else if (action === "complete") {
    move(flow.complete(ticket));
  }
}

function sendBack() {
  commit();
  const ticket = currentTicket();
  if (ticket.status !== "proof") return;
  histories.forget(ticket.id);
  move(flow.sendBack(ticket));
}

async function deleteTicket() {
  const ticket = currentTicket();
  const sure = await confirmDialog({
    message: T("dlg.deleteMsg"),
    detail: T("dlg.deleteSub", { name: ticket.title, ticket: ticket.id }),
    ok: T("dlg.deleteOk"),
    danger: true,
  });
  if (!sure) return;
  removeTicket(ticket.id);
  navigate({ view: "queue" }, { replace: true });
}

async function replaceTicketImage(file) {
  const ticket = currentTicket();
  if (!ticket.slots.some(Boolean) || await confirmDialog({
    message: T("dlg.replaceMsg"),
    detail: T("dlg.replaceSub"),
    ok: T("dlg.replaceOk"),
  })) {
    await replaceImage(ticket, file);
  }
}

export function renderItem() {
  const ticket = currentTicket();
  $("itemView").hidden = state.view !== "item" || !ticket;
  if ($("itemView").hidden) return;

  paintTitle(ticket);
  $("itemTicket").textContent = ticket.id;
  paintSteps($("itemSteps"), ticket.status);
  paintStageChip($("itemStageChip"), state.settings);
  paintIntake(ticket);
  paintWorkflow(ticket);
  paintReview();
  paintEditor();
  withImage(ticket, (img) => {
    paintSlotBar(img);
    paintEditor();
  });
}

/** Called every time a ticket is opened (spec §15: back to slot 1). */
export function openItem() {
  resetEditor();
  closeViewer();
  state.slot = 0;
  intakeMessage = null;
  editingTitle = false;
  $("intakeText").value = "";
  $("intake").open = currentTicket().status === "plan" && !matchMedia("(min-width: 1168px)").matches;
  clearExport($("itemExport"));
}

export function initItem(options) {
  navigate = options.navigate;
  initEditor();
  initReview();
  initSlotBar({
    onSelect: () => {
      $("commentInput").blur();
      renderItem();
    },
  });

  $("itemBack").addEventListener("click", () => navigate({ view: "queue" }));
  $("itemBackBottom").addEventListener("click", () => navigate({ view: "queue" }));
  $("intakeLoad").addEventListener("click", loadIntake);
  $("handoffBtn").addEventListener("click", handoff);
  $("sendBackBtn").addEventListener("click", sendBack);
  $("deleteBtn").addEventListener("click", deleteTicket);
  $("replaceBtn").addEventListener("click", () => $("replaceInput").click());
  $("replaceInput").addEventListener("change", () => {
    const [file] = $("replaceInput").files;
    $("replaceInput").value = "";
    if (file) replaceTicketImage(file);
  });

  $("titleEdit").addEventListener("click", startTitleEdit);
  $("titleInput").addEventListener("blur", () => endTitleEdit(true));
  $("titleInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) endTitleEdit(true);
    if (e.key === "Escape") endTitleEdit(false);
  });

  $("intakeTip").addEventListener("click", (event) => {
    event.preventDefault(); // do not toggle the <details>
    const pop = $("intakeTipPop");
    pop.hidden = !pop.hidden;
    $("intakeTip").setAttribute("aria-expanded", String(!pop.hidden));
  });
  document.addEventListener("click", (event) => {
    if (event.target === $("intakeTip")) return;
    $("intakeTipPop").hidden = true;
    $("intakeTip").setAttribute("aria-expanded", "false");
  });

  $("itemExportBtn").addEventListener("click", () => {
    commit();
    const ticket = currentTicket();
    const data = buildDocument(sortedTickets(), [ticket], { stage: state.settings.stageText.trim(), statusLabel });
    showExport($("itemExport"), data, singleFileName(ticket.id));
  });
}
