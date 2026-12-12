// Boot, navigation (History API), the mode switch and the one render pass.

import { T, setLanguage } from "./i18n.js";
import { visibleIn } from "./core/workflow.js";
import { openStore } from "./store.js";
import { state, onChange, refresh, flushSaves } from "./state.js";
import { initCreate, showNotice } from "./create.js";
import { initPanels, closeDrawers } from "./views/panels.js";
import { initQueue, renderNav, renderQueue, resetQueue } from "./views/queue.js";
import { initItem, openItem, renderItem } from "./views/item.js";
import { commit, stopBlink } from "./views/editor.js";
import { initSettings, renderSettings } from "./views/settings.js";
import { initDialogs } from "./views/dialogs.js";
import { buildAddPanel, initAddInput } from "./views/add-panel.js";
import { $ } from "./views/common.js";

function renderMode() {
  const production = state.mode === "production";
  document.body.dataset.mode = state.mode;
  $("modePillLabel").textContent = T(production ? "mode.production" : "mode.review");
  const label = T(production ? "mode.switchToReview" : "mode.switchToProduction");
  $("modePill").setAttribute("aria-label", label);
  $("modePill").title = label;
}

function render() {
  renderMode();
  renderNav();
  renderQueue();
  renderItem();
  renderSettings();
}

/** A ticket screen exists only for tickets the current mode can see (§6). */
function canOpen(route) {
  const ticket = route?.view === "item" ? state.tickets.get(route.id) : null;
  return !!ticket && visibleIn(state.mode, ticket);
}

/** Show a route: { view: "queue" } or { view: "item", id }. */
function show(route) {
  stopBlink({ repaint: false });
  commit();
  flushSaves();
  const toItem = canOpen(route);
  state.view = toItem ? "item" : "queue";
  showNotice(null);
  resetQueue();
  if (toItem) {
    state.currentId = route.id;
    openItem();
  } else {
    state.slot = 0; // the queue's per-image settings act on slot 1, which opens first (§15)
  }
  closeDrawers();
  refresh();
  $("main").scrollTop = 0;
  window.scrollTo(0, 0);
}

function navigate(route, { replace = false } = {}) {
  const same = history.state?.view === route.view && history.state?.id === route.id;
  history[same || replace ? "replaceState" : "pushState"](route, "");
  show(route);
}

async function boot() {
  // Shown only while something is not saved (§17).
  const warn = (failing) => { $("storeWarning").hidden = !failing; };
  state.store = await openStore(warn);
  state.settings = state.store.initialSettings;
  for (const ticket of state.store.initialTickets) state.tickets.set(ticket.id, ticket);

  buildAddPanel($("emptyState"));
  buildAddPanel($("queueAddPanel"));
  setLanguage(state.settings.lang);
  onChange(render);
  initPanels();
  initDialogs();
  initQueue({ navigate });
  initItem({ navigate });
  initSettings();
  initAddInput();
  initCreate({ navigate });
  $("queueNavHome").addEventListener("click", () => navigate({ view: "queue" }));
  // Switching modes always lands on that mode's queue (§2).
  $("modePill").addEventListener("click", () => {
    commit();
    state.mode = state.mode === "production" ? "review" : "production";
    state.locks.clear();
    navigate({ view: "queue" });
  });
  window.addEventListener("popstate", (e) => show(e.state));
  window.addEventListener("pagehide", () => {
    commit();
    flushSaves();
  });

  const route = history.state ?? { view: "queue" };
  history.replaceState(route, "");
  show(route);
}

boot();
