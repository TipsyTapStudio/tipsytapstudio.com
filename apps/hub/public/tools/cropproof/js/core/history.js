// Undo / Redo per slot (spec §8.4): parameters only, at most 100 entries,
// kept for the session and never persisted.

const LIMIT = 100;

const same = (a, b) => a.zoom === b.zoom && a.rotate === b.rotate && a.x === b.x && a.y === b.y
  && a.flip === b.flip && a.aspect === b.aspect;

export function createHistories() {
  const map = new Map(); // ticket id -> [history per slot]

  const get = (id, slot) => map.get(id)?.[slot] ?? null;

  return {
    /** One committed change from `before` to `after`. */
    record(id, slot, before, after) {
      if (same(before, after)) return;
      if (!map.has(id)) map.set(id, []);
      const h = get(id, slot) ?? (map.get(id)[slot] = { entries: [{ ...before }], index: 0 });
      h.entries.length = h.index + 1;
      h.entries.push({ ...after });
      if (h.entries.length > LIMIT) h.entries.shift();
      h.index = h.entries.length - 1;
    },
    canUndo: (id, slot) => (get(id, slot)?.index ?? 0) > 0,
    canRedo: (id, slot) => {
      const h = get(id, slot);
      return !!h && h.index < h.entries.length - 1;
    },
    /** Move by -1 or +1 and return the parameters there, or null at the end. */
    step(id, slot, direction) {
      const h = get(id, slot);
      const next = h ? h.entries[h.index + direction] : undefined;
      if (!next) return null;
      h.index += direction;
      return { ...next };
    },
    /** Reordering moves the history with the content. */
    swap(id, a, b) {
      const list = map.get(id);
      if (list) [list[a], list[b]] = [list[b], list[a]];
    },
    forget: (id) => { map.delete(id); },
  };
}
