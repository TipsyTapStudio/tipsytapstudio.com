// Statuses, what each mode may do, and the transitions between them (spec §5, §6).

/**
 * @param mode   "production" | "review"
 * @param status "plan" | "proof" | "output" | "done"
 */
export function capabilities(mode, status) {
  const production = mode === "production";
  const plan = status === "plan";
  const reviewing = status === "proof" && !production;
  const edit = (plan && production) || reviewing;
  return {
    edit, // parameters, comment, Conditional
    verdict: reviewing,
    // Output Width stays fixed while the other side holds the ticket.
    outputSettings: !((status === "proof" && production) || (status === "output" && !production)),
    // Title, Replace, Delete, intake and slot reordering.
    manage: plan && production,
  };
}

/** Review never sees Plan tickets (§6). */
export const visibleIn = (mode, ticket) => mode === "production" || ticket.status !== "plan";

/** The one forward action available, or null. */
export function primaryAction(mode, status) {
  if (mode === "production" && status === "plan") return "request";
  if (mode === "review" && status === "proof") return "complete-review";
  if (mode === "production" && status === "output") return "complete";
  return null;
}

export const canRequestReview = (ticket) => !!ticket.image && ticket.slots.some(Boolean);

/** Filled slots still without a grade. */
export const unratedCount = (ticket) => ticket.slots.filter((s) => s && !s.grade).length;

const mapSlots = (ticket, fn) => ticket.slots.map((slot) => (slot ? fn(slot) : null));

/** Plan → Proof: the current recipes become the originals. */
export function requestReview(ticket) {
  return { ...ticket, status: "proof", slots: mapSlots(ticket, (s) => ({ ...s, original: { ...s.recipe } })) };
}

export const completeReview = (ticket) => ({ ...ticket, status: "output" });
export const complete = (ticket) => ({ ...ticket, status: "done" });

/**
 * One step back from any later phase (spec §3). Only Proof → Plan discards
 * anything: the review round goes and every slot returns to its original.
 */
export function sendBack(ticket) {
  if (ticket.status === "output") return { ...ticket, status: "proof" };
  if (ticket.status === "done") return { ...ticket, status: "output" };
  if (ticket.status !== "proof") return ticket;
  const slots = mapSlots(ticket, (s) => ({
    recipe: { ...(s.original ?? s.recipe) },
    original: null,
    grade: null,
    conditional: false,
    comment: "",
  }));
  return { ...ticket, status: "plan", slots };
}

/** Swap the whole content of two slots; the numbers stay with the positions (§2). */
export function swapSlots(ticket, a, b) {
  const slots = [...ticket.slots];
  [slots[a], slots[b]] = [slots[b], slots[a]];
  return { ...ticket, slots };
}
