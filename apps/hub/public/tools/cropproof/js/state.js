// The in-memory workspace. Views read it; every change goes through here so it
// is saved (spec §16) and the screen is redrawn.

import { T } from "./i18n.js";
import { createHistories } from "./core/history.js";
import { capabilities } from "./core/workflow.js";
import { defaultParams } from "./core/params.js";

export const state = {
  store: null,
  settings: null,
  tickets: new Map(),
  mode: "production", // every session starts in Production (§2)
  view: "queue", // "queue" | "item"
  currentId: null, // last opened ticket
  slot: 0, // selected slot, not persisted (§3)
  locks: new Map(), // ticket id -> locked, for this session
};

export const histories = createHistories();

let redraw = () => {};
export const onChange = (fn) => { redraw = fn; };
export const refresh = () => redraw();

export const currentTicket = () => state.tickets.get(state.currentId) ?? null;
export const sortedTickets = () => [...state.tickets.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
export const statusLabel = (status) => T(`wf.${status}`);
export const capsOf = (ticket) => capabilities(state.mode, ticket.status);

/** What the selected slot shows. An empty slot previews the default framing. */
export const selectedParams = (ticket) => ticket.slots[state.slot]?.params ?? defaultParams(ticket.lastAspect);

/** Review starts locked; a side that may not edit is always locked (§16). */
export function isLocked(ticket) {
  if (!capsOf(ticket).edit) return true;
  return state.locks.get(ticket.id) ?? state.mode === "review";
}

const pending = new Map(); // ticket id -> timer of a delayed save

function save(ticket) {
  clearTimeout(pending.get(ticket.id));
  pending.delete(ticket.id);
  state.store.saveTicket(ticket);
}

/** Save now and redraw. */
export function updateTicket(ticket) {
  state.tickets.set(ticket.id, ticket);
  save(ticket);
  redraw();
}

/** A change in progress (drag, typing): keep it, save shortly after, no full redraw. */
export function liveTicket(ticket) {
  state.tickets.set(ticket.id, ticket);
  clearTimeout(pending.get(ticket.id));
  pending.set(ticket.id, setTimeout(() => save(state.tickets.get(ticket.id)), 400));
}

export function flushSaves() {
  for (const id of [...pending.keys()]) save(state.tickets.get(id));
}

export function removeTicket(id) {
  clearTimeout(pending.get(id));
  pending.delete(id);
  state.tickets.delete(id);
  histories.forget(id);
  if (state.currentId === id) state.currentId = null;
  state.store.deleteTicket(id);
}

export function updateSettings(changes) {
  Object.assign(state.settings, changes);
  state.store.saveSettings(state.settings);
  redraw();
}
