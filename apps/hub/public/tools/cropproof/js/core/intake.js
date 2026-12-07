// JSON intake (spec §9.3, §11.1). Pure: validates everything before anything changes.

import { clamp, normalizeAspect, LIMITS } from "./params.js";
import { createSlot, GRADES } from "./ticket.js";

const SLOT_KEYS = [["1", "A"], ["2", "B"], ["3", "C"]];
const JA_GRADES = { 完璧: "perfect", いい感じ: "good", おしい: "almost", だめ: "bad", 論外: "out" };
const PARAM_KEYS = ["zoom", "z", "rotate", "r", "x", "y"];

const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const first = (...values) => values.find((v) => v !== undefined && v !== null);

function gradeCode(value) {
  const raw = isObject(value) ? value.code || value.label : value;
  const s = String(raw ?? "").trim().toLowerCase();
  return GRADES.includes(s) ? s : JA_GRADES[s] ?? null;
}

const number = (v) => (v === undefined || v === null || v === "" ? NaN : Number(v));

/** "empty", "bad", or a seeded slot. */
function readSlot(raw) {
  if (raw === undefined || raw === null) return "empty";
  if (!isObject(raw)) return "bad";
  const nested = isObject(raw.params) && Object.keys(raw.params).length > 0;
  const p = nested ? raw.params : raw;
  if (!nested && !PARAM_KEYS.some((k) => raw[k] !== undefined && raw[k] !== null)) return "empty";

  const zoom = number(first(p.zoom, p.z));
  const rotate = number(first(p.rotate, p.r));
  const x = number(p.x);
  const y = number(p.y);
  if (![zoom, rotate, x, y].every(Number.isFinite)) return "bad";

  const flip = first(p.flip, p.f);
  const comment = typeof raw.comment === "string" ? raw.comment
    : typeof raw.condition === "string" ? raw.condition : "";

  return createSlot(
    {
      zoom: clamp(zoom, LIMITS.zoom.min, LIMITS.zoom.max),
      rotate: clamp(rotate, LIMITS.rotate.min, LIMITS.rotate.max),
      x,
      y,
      flip: flip === true || flip === 1 || flip === "1" ? 1 : 0,
      aspect: normalizeAspect(first(p.aspect, raw.aspect)),
    },
    {
      grade: gradeCode(first(raw.grade, raw.rank)),
      conditional: !!first(raw.conditional, raw.condFlag),
      comment,
    },
  );
}

const hasSlots = (e) => isObject(e) && (isObject(e.slots) || SLOT_KEYS.flat().some((k) => e[k] !== undefined));

/** Issue order, ignoring any prefix: the yyyymmdd-hhmmX tail of the number. */
const issued = (number) => /\d{8}-\d{4}[A-Z]$/.exec(number ?? "")?.[0] ?? "";
const newestFirst = (a, b) => issued(b.number).localeCompare(issued(a.number));

/** Pick the entry meant for this ticket: { entry } | { mismatch } | null. */
function findEntry(doc, ticket) {
  const candidate = (entry, key) => ({
    entry,
    number: entry.ticket != null ? String(entry.ticket) : key ?? null,
    title: entry.item != null ? String(entry.item) : null,
  });

  let candidates;
  if (doc.results && typeof doc.results === "object") {
    candidates = Object.entries(doc.results)
      .filter(([, e]) => isObject(e))
      .map(([key, e]) => candidate(e, Array.isArray(doc.results) ? null : key));
  } else if (hasSlots(doc) || doc.item != null || doc.ticket != null) {
    candidates = [candidate(doc, null)];
  } else {
    const keys = Object.keys(doc).filter((k) => hasSlots(doc[k]));
    if (keys.length !== 1) return null;
    candidates = [candidate(doc[keys[0]], keys[0])];
  }

  // The number wins over the title (a batch export may hold both); among
  // several entries with the title, the newest ticket number wins.
  const match = candidates.find((c) => c.number === ticket.id)
    ?? candidates.filter((c) => c.title === ticket.title).sort(newestFirst)[0];
  if (match) return { entry: match.entry };

  // A lone entry that names no ticket at all is taken as meant for this one.
  const only = candidates.length === 1 ? candidates[0] : null;
  if (only && only.number === null && only.title === null) return { entry: only.entry };

  const other = candidates.find((c) => c.number !== null || c.title !== null);
  return other ? { mismatch: other.number ?? other.title } : null;
}

/**
 * Parse pasted text for `ticket`.
 * Success: { slots: [slot|null ×3] }. The document's `stage` is never applied.
 * Failure: { error: "empty" | "parse" | "shape" | "mismatch", ... }
 */
export function parseIntake(text, ticket) {
  if (!String(text).trim()) return { error: "empty" };
  let doc;
  try {
    doc = JSON.parse(text);
  } catch (e) {
    return { error: "parse", message: e.message };
  }
  if (!isObject(doc)) return { error: "shape" };

  const found = findEntry(doc, ticket);
  if (!found) return { error: "shape" };
  if (found.mismatch !== undefined) return { error: "mismatch", other: found.mismatch };

  const raw = isObject(found.entry.slots) ? found.entry.slots : found.entry;
  const slots = SLOT_KEYS.map(([num, letter]) => readSlot(first(raw[num], raw[letter])));
  if (slots.includes("bad") || slots.every((s) => s === "empty")) return { error: "shape" };

  return { slots: slots.map((s) => (s === "empty" ? null : s)) };
}

/** New ticket value with the proposals replaced; slots absent from the paste become empty. */
export function applyIntake(ticket, result) {
  const slots = [...result.slots];
  return { ...ticket, slots, lastAspect: slots.find(Boolean)?.params.aspect ?? ticket.lastAspect };
}
