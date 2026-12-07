// Result documents (spec §10.1, §11.2). The same shape intake accepts.

import { deltaParts, roundedParams } from "./params.js";
import { STATUSES } from "./ticket.js";

const GRADE_LABELS = { perfect: "Perfect", good: "Good", almost: "Almost", bad: "Bad", out: "Out" };

function slotOut(slot) {
  const delta = slot ? deltaParts(slot.params, slot.original).join(", ") : "";
  const comment = slot?.comment || null;
  return {
    grade: slot?.grade ? { code: slot.grade, label: GRADE_LABELS[slot.grade] } : null,
    conditional: !!slot?.conditional,
    condition: slot?.conditional ? comment : null,
    comment,
    modified: delta !== "",
    delta: delta || null,
    params: slot ? roundedParams(slot.params) : null,
  };
}

function entryOut(ticket, statusLabel) {
  const slots = Object.fromEntries(ticket.slots.map((s, i) => [String(i + 1), slotOut(s)]));
  return {
    item: ticket.title,
    ticket: ticket.id,
    status: ticket.status,
    statusLabel: statusLabel(ticket.status),
    hasVerdicts: Object.values(slots).some((s) => s.grade || s.conditional || s.modified || s.comment),
    slots,
  };
}

/**
 * @param all      every ticket in the workspace (for the summary)
 * @param selected the tickets to put into `results`
 */
export function buildDocument(all, selected, { stage, statusLabel, now = new Date() }) {
  const summary = { total: all.length };
  for (const status of STATUSES) summary[status] = all.filter((t) => t.status === status).length;
  const ordered = [...selected].sort((a, b) => (a.id < b.id ? -1 : 1));
  return {
    tool: "CropProof",
    version: 1,
    exportedAt: now.toISOString(),
    stage: stage || null,
    summary,
    results: Object.fromEntries(ordered.map((t) => [t.id, entryOut(t, statusLabel)])),
  };
}

export const returnedTickets = (all) => all.filter((t) => t.status === "crop" || t.status === "done");
export const singleFileName = (id) => `cropproof-result-${id}.json`;
export const BATCH_FILE_NAME = "cropproof-results.json";
