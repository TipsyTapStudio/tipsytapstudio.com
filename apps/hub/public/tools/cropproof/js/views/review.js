// Grade, Conditional and comment of the selected slot (spec §7).

import { state, currentTicket, capsOf, liveTicket, updateTicket, flushSaves } from "../state.js";
import { $ } from "./common.js";

function withSlot(ticket, changes) {
  const slots = [...ticket.slots];
  slots[state.slot] = { ...slots[state.slot], ...changes };
  return { ...ticket, slots };
}

export function paintReview() {
  const ticket = currentTicket();
  const slot = ticket.slots[state.slot];
  const caps = capsOf(ticket);
  document.querySelectorAll(".verdict-btn").forEach((button) => {
    const on = slot?.grade === button.dataset.verdict;
    button.setAttribute("aria-pressed", String(on));
    button.classList.toggle("is-selected", on);
    button.disabled = !caps.verdict || !slot;
  });
  $("condToggle").setAttribute("aria-pressed", String(!!slot?.conditional));
  $("condToggle").disabled = !caps.edit || !slot;
  const comment = $("commentInput");
  if (document.activeElement !== comment) comment.value = slot?.comment ?? "";
  comment.disabled = !caps.edit || !slot;
}

export function initReview() {
  document.querySelectorAll(".verdict-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const ticket = currentTicket();
      const grade = button.dataset.verdict;
      // Pressing the selected grade again clears it.
      updateTicket(withSlot(ticket, { grade: ticket.slots[state.slot].grade === grade ? null : grade }));
    });
  });
  $("condToggle").addEventListener("click", () => {
    const ticket = currentTicket();
    updateTicket(withSlot(ticket, { conditional: !ticket.slots[state.slot].conditional }));
  });
  $("commentInput").addEventListener("input", (e) => liveTicket(withSlot(currentTicket(), { comment: e.target.value })));
  $("commentInput").addEventListener("change", flushSaves);
}
