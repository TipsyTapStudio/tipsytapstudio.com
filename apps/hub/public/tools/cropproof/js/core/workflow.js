// Statuses, what each mode may do, and the transitions between them (spec §5, §6).

/**
 * @param mode   "production" | "review"
 * @param status "plan" | "proof" | "crop" | "done"
 */
export function capabilities(mode, status) {
  const production = mode === "production";
  const plan = status === "plan";
  const reviewing = status === "proof" && !production;
  const edit = (plan && production) || reviewing;
  return {
    edit, // parameters, comment, Conditional
    verdict: reviewing,
    // §10.3: the crop map only before the result is back.
    map: (plan && production) || reviewing,
    // Output Width and background stay fixed while the other side holds the ticket.
    outputSettings: !((status === "proof" && production) || (status === "crop" && !production)),
    // Title, Replace, Delete, intake and slot reordering (§2, §9).
    manage: plan && production,
  };
}

/** Review never sees Plan tickets (§6). */
export const visibleIn = (mode, ticket) => mode === "production" || ticket.status !== "plan";

/** The one forward action available, or null. */
export function primaryAction(mode, status) {
  if (mode === "production" && status === "plan") return "request";
  if (mode === "review" && status === "proof") return "complete-review";
  if (mode === "production" && status === "crop") return "complete";
  return null;
}

export const canRequestReview = (ticket) => !!ticket.image && ticket.slots.some(Boolean);

/** Filled slots still without a grade. */
export const unratedCount = (ticket) => ticket.slots.filter((s) => s && !s.grade).length;

const mapSlots = (ticket, fn) => ticket.slots.map((slot) => (slot ? fn(slot) : null));

/** Plan → Proof: the current values become the originals (§8.4). */
export function requestReview(ticket) {
  return { ...ticket, status: "proof", slots: mapSlots(ticket, (s) => ({ ...s, original: { ...s.params } })) };
}

export const completeReview = (ticket) => ({ ...ticket, status: "crop" });
export const complete = (ticket) => ({ ...ticket, status: "done" });

/** Proof → Plan: the review round is discarded and every slot returns to its original. */
export function sendBack(ticket) {
  const slots = mapSlots(ticket, (s) => ({
    params: { ...(s.original ?? s.params) },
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
