// Left-panel overview and the detailed review queue (spec §15).

import { T } from "../i18n.js";
import { isModified } from "../core/params.js";
import { visibleIn } from "../core/workflow.js";
import { buildDocument, returnedTickets, BATCH_FILE_NAME } from "../core/export.js";
import { state, sortedTickets, statusLabel } from "../state.js";
import { sourceURL } from "../images.js";
import { $, element, paintSteps, paintStageChip } from "./common.js";
import { showExport, clearExport } from "./export-panel.js";

let closedOpen = false;
let adding = false;
let navigate = () => {};

/** "n: label[′][（条件付き）]" joined by " · " (spec §15). */
function summaryText(ticket) {
  const parts = ticket.slots.flatMap((slot, i) => {
    if (!slot?.grade) return [];
    const prime = isModified(slot) ? "′" : "";
    const conditional = slot.conditional ? T("badge.condSuffixMark") : "";
    return [`${i + 1}: ${T(`verdict.${slot.grade}`)}${prime}${conditional}`];
  });
  return parts.length ? parts.join(" · ") : T("queue.noVerdict");
}

const visibleTickets = () => sortedTickets().filter((t) => visibleIn(state.mode, t));

function thumbnail(ticket, className) {
  const img = element("img", className);
  img.src = sourceURL(ticket.image.blob);
  img.alt = "";
  img.draggable = false;
  return img;
}

function openButton(ticket, className) {
  const btn = element("button", className);
  btn.type = "button";
  btn.setAttribute("aria-label", T("queue.openItem", { name: ticket.title }));
  btn.addEventListener("click", () => navigate({ view: "item", id: ticket.id }));
  return btn;
}

function row(ticket) {
  const btn = openButton(ticket, "queue-row-btn");
  const main = element("div", "queue-main");
  const name = element("div", "queue-name", ticket.title);
  name.title = ticket.title;
  const number = element("div", "queue-ticket");
  number.append(element("span", "ticket-value", ticket.id));
  main.append(name, number, element("div", "queue-sum", summaryText(ticket)));
  const steps = element("span", "wf-steps");
  paintSteps(steps, ticket.status);
  btn.append(thumbnail(ticket, "queue-thumb"), main, steps);

  const li = element("li");
  li.classList.toggle("is-current", ticket.id === state.currentId);
  li.append(btn);
  return li;
}

function navRow(ticket) {
  const btn = openButton(ticket, "queue-nav-btn");
  btn.classList.toggle("is-current", state.view === "item" && ticket.id === state.currentId);
  const dot = element("span", `queue-nav-dot is-${ticket.status}`);
  dot.setAttribute("aria-hidden", "true");
  btn.append(
    thumbnail(ticket, "queue-nav-thumb"),
    element("span", "queue-nav-name", ticket.title),
    dot,
    element("span", "queue-nav-status", statusLabel(ticket.status)),
  );
  const li = element("li");
  li.append(btn);
  return li;
}

export function renderNav() {
  const tickets = visibleTickets();
  $("queueNavList").replaceChildren(...tickets.map(navRow));
  $("queueNavEmpty").hidden = !(state.mode === "review" && !tickets.length);
  $("queueNavHome").classList.toggle("is-current", state.view === "queue");
  const done = tickets.filter((t) => t.status === "done").length;
  $("queueNavProgress").textContent = tickets.length ? T("queue.navCount", { done, total: tickets.length }) : "";
}

export function renderQueue() {
  const tickets = visibleTickets();
  const review = state.mode === "review";
  // With no tickets at all, Production sees only the way to add one (§15).
  const empty = !state.tickets.size && !review;
  $("emptyState").hidden = state.view !== "queue" || !empty;
  $("queueView").hidden = state.view !== "queue" || empty;
  if ($("queueView").hidden) return;

  paintStageChip($("queueStageChip"), state.settings);
  const count = (status) => tickets.filter((t) => t.status === status).length;
  // The templates carry <strong>; every value is a number.
  $("queueProgress").innerHTML = T(review ? "queue.progressReview" : "queue.progress", {
    done: count("done"), total: tickets.length, plan: count("plan"), proof: count("proof"), crop: count("crop"),
  });

  $("queueAdd").hidden = review;
  if (review) adding = false;
  $("queueAdd").textContent = adding ? "×" : "+";
  $("queueAdd").setAttribute("aria-expanded", String(adding));
  $("queueAdd").setAttribute("aria-label", T(adding ? "create.close" : "create.add"));
  $("queueAddPanel").hidden = !adding;

  const done = tickets.filter((t) => t.status === "done");
  $("queueList").replaceChildren(...tickets.filter((t) => t.status !== "done").map(row));
  $("queueEmptyReview").hidden = !(review && !tickets.length);
  $("queueClosedList").replaceChildren(...done.map(row));
  $("queueClosedWrap").hidden = done.length === 0;
  $("queueClosedWrap").classList.toggle("is-open", closedOpen);
  $("queueClosedToggle").setAttribute("aria-expanded", String(closedOpen));
  $("queueClosedList").hidden = !closedOpen;
  $("queueClosedCount").textContent = `(${done.length})`;
}

/** Leaving or re-entering the queue drops the export snapshot and the add panel. */
export function resetQueue() {
  adding = false;
  clearExport($("batchExport"));
  $("exportReadyStatus").textContent = "";
}

export function initQueue(options) {
  navigate = options.navigate;
  $("queueClosedToggle").addEventListener("click", () => {
    closedOpen = !closedOpen;
    renderQueue();
  });
  $("queueAdd").addEventListener("click", () => {
    adding = !adding;
    renderQueue();
  });
  $("exportResultsBtn").addEventListener("click", () => {
    clearExport($("batchExport"));
    $("exportReadyStatus").textContent = "";
    const all = sortedTickets();
    const returned = returnedTickets(all);
    if (!returned.length) {
      $("exportReadyStatus").textContent = T("export.noneReady");
      return;
    }
    const data = buildDocument(all, returned, { stage: state.settings.stageText.trim(), statusLabel });
    showExport($("batchExport"), data, BATCH_FILE_NAME);
  });
}
