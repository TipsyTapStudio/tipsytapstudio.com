// IndexedDB persistence (spec §17). The in-memory state stays the source of truth:
// when the database is unavailable or full, work continues. `onStatus(failing)`
// says whether anything is still waiting to be saved.

import { issueNumber } from "./core/ticket.js";

const DB_NAME = "gradeproof";
const DB_VERSION = 1;
const REOPEN_LIMIT_MS = 3000;

export const DEFAULT_SETTINGS = {
  lang: "en",
  prefix: "",
  stageText: "",
  stageColor: "#b03a5b",
  directInput: false,
  counters: {}, // ticket numbers issued per prefix+minute
  imageSeq: 0, // "Image N" titles for pasted / URL images
};

const request = (req) => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const committed = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error);
});

async function open() {
  const req = indexedDB.open(DB_NAME, DB_VERSION);
  // Future versions: add migration steps here, keyed on event.oldVersion,
  // so that existing tickets survive upgrades.
  req.onupgradeneeded = (event) => {
    if (event.oldVersion < 1) {
      req.result.createObjectStore("tickets", { keyPath: "id" });
      req.result.createObjectStore("settings");
    }
  };
  const db = await request(req);
  db.onversionchange = () => db.close();
  return db;
}

/** A reopen that never answers must count as a failed save, not as silence. */
const reopen = () => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("IndexedDB did not reopen")), REOPEN_LIMIT_MS);
  open().then(resolve, reject).finally(() => clearTimeout(timer));
});

export async function openStore(onStatus) {
  let db = null;
  let tickets = [];
  let settings = { ...DEFAULT_SETTINGS };
  const newest = new Map(); // record key -> its latest write
  const unsaved = new Map(); // record key -> a latest write that failed

  try {
    db = await open();
    const tx = db.transaction(["tickets", "settings"]);
    const [stored, main] = await Promise.all([
      request(tx.objectStore("tickets").getAll()),
      request(tx.objectStore("settings").get("main")),
    ]);
    tickets = stored;
    settings = { ...settings, ...main };
  } catch (error) {
    db = null; // nothing can be saved this session, so the warning stays
    console.error("GradeProof: not saved", error);
    onStatus(true);
  }

  async function transact({ storeName, action }) {
    const tx = db.transaction(storeName, "readwrite");
    action(tx.objectStore(storeName));
    await committed(tx);
  }

  /** Write once, and once more on a new connection. True when it is saved. */
  async function attempt(key, job) {
    newest.set(key, job);
    // A newer write of the same record makes this one irrelevant: writing it
    // late would put old data over new.
    const superseded = () => newest.get(key) !== job;
    try {
      try {
        await transact(job);
      } catch {
        // Safari can drop the connection, e.g. while the page is in the background.
        const next = await reopen();
        db.close();
        db = next;
        if (superseded()) return false;
        await transact(job);
      }
    } catch (error) {
      if (superseded()) return false;
      console.error("GradeProof: not saved", error);
      unsaved.set(key, job);
      onStatus(true);
      return false;
    }
    if (superseded()) return false;
    unsaved.delete(key);
    onStatus(unsaved.size > 0);
    return true;
  }

  /** Try again everything that is still waiting. */
  async function retry() {
    const waiting = [...unsaved].filter(([key, job]) => newest.get(key) === job);
    await Promise.all(waiting.map(([key, job]) => attempt(key, job)));
  }

  async function write(key, storeName, action) {
    if (!db) return;
    if (await attempt(key, { storeName, action })) await retry();
  }

  /** Merge into the settings record. */
  const mergeSettings = (key, changes) => write(key, "settings", (s) => {
    const read = s.get("main");
    read.onsuccess = () => s.put({ ...DEFAULT_SETTINGS, ...read.result, ...changes }, "main");
  });

  return {
    initialTickets: tickets,
    initialSettings: settings,
    retry,

    saveTicket: (ticket) => write(`ticket:${ticket.id}`, "tickets", (s) => s.put(ticket)),
    deleteTicket: (id) => write(`ticket:${id}`, "tickets", (s) => s.delete(id)),

    /** Saves the user's settings; the number counters are owned by issue(). */
    saveSettings: ({ counters, ...changes }) => mergeSettings("settings", changes),

    /**
     * Issue the next ticket number, or null when the minute is used up.
     * `memory` is the app's own view, used when the database does not answer.
     */
    async issue(prefix, date, memory) {
      const taken = new Set(memory.ids);
      if (db) {
        try {
          const tx = db.transaction(["tickets", "settings"], "readwrite");
          const done = committed(tx);
          const keys = await request(tx.objectStore("tickets").getAllKeys());
          const main = await request(tx.objectStore("settings").get("main"));
          keys.forEach((k) => taken.add(k));
          const counters = { ...main?.counters, ...memory.counters };
          const result = issueNumber(counters, prefix, date, (id) => taken.has(id));
          if (result) {
            tx.objectStore("settings").put({ ...DEFAULT_SETTINGS, ...main, counters: result.counters }, "main");
          }
          await done;
          return result;
        } catch (error) {
          console.error("GradeProof: ticket number issued from memory", error);
        }
      }
      const result = issueNumber(memory.counters, prefix, date, (id) => taken.has(id));
      // Saving the counter goes through the usual retry and warning.
      if (result) mergeSettings("counters", { counters: result.counters });
      return result;
    },
  };
}
