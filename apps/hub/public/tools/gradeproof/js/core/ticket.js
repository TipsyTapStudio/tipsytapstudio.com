// Ticket data model (spec §3) and ticket numbers (spec §4).

export const STATUSES = ["plan", "proof", "output", "done"];
export const GRADES = ["perfect", "good", "almost", "bad", "out"];
export const SLOT_COUNT = 3;

export function createTicket({ id, title, image, createdAt = Date.now() }) {
  return {
    id,
    title,
    createdAt,
    status: "plan",
    image, // { blob, width, height }
    slots: Array(SLOT_COUNT).fill(null), // null = empty slot
    outputWidth: 1280, // number or "orig"
  };
}

/** A slot holding a proposal recipe. `original` is fixed only at Request Review. */
export function createSlot(recipe, { grade = null, conditional = false, comment = "" } = {}) {
  return { recipe: { ...recipe }, original: null, grade, conditional, comment };
}

export const outputWidthOf = (ticket) => (ticket.outputWidth === "orig" ? ticket.image.width : ticket.outputWidth);
export const outputHeightOf = (ticket, width) => Math.round((width * ticket.image.height) / ticket.image.width);

const pad = (n) => String(n).padStart(2, "0");

export function minuteStamp(date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

/**
 * Next number for this prefix and minute. `counters` maps prefix+minute to the
 * count already issued, so deleted letters are never reused.
 * Returns { id, counters } or null once Z has been issued.
 */
export function issueNumber(counters, prefix, date, isTaken = () => false) {
  const base = prefix + minuteStamp(date);
  for (let n = counters[base] ?? 0; n < 26; n++) {
    const id = base + String.fromCharCode(65 + n);
    if (!isTaken(id)) return { id, counters: { ...counters, [base]: n + 1 } };
  }
  return null;
}
