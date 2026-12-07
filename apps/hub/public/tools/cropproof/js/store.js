// IndexedDB persistence (spec §17). The in-memory state stays the source of truth:
// when the database is unavailable or full, work continues and `onFail` is told.

import { issueNumber } from "./core/ticket.js";

const DB_NAME = "cropproof";
const DB_VERSION = 1;

export const DEFAULT_SETTINGS = {
  lang: "en",
  prefix: "",
  stageText: "",
  stageColor: "#b03a5b",
  background: "#00ff00",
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

function open() {
  const req = indexedDB.open(DB_NAME, DB_VERSION);
  // Future versions: add migration steps here, keyed on event.oldVersion,
  // so that existing tickets survive upgrades.
  req.onupgradeneeded = (event) => {
    if (event.oldVersion < 1) {
      req.result.createObjectStore("tickets", { keyPath: "id" });
      req.result.createObjectStore("settings");
    }
  };
  return request(req);
}

export async function openStore(onFail) {
  let db = null;
  let tickets = [];
  let settings = { ...DEFAULT_SETTINGS };

  const fail = (error) => {
    console.error("CropProof: not saved", error);
    onFail();
  };

  try {
    db = await open();
    db.onversionchange = () => db.close();
    const tx = db.transaction(["tickets", "settings"]);
    const [stored, main] = await Promise.all([
      request(tx.objectStore("tickets").getAll()),
      request(tx.objectStore("settings").get("main")),
    ]);
    tickets = stored;
    settings = { ...settings, ...main };
  } catch (error) {
    db = null;
    fail(error);
  }

  async function write(storeName, action) {
    if (!db) return;
    try {
      const tx = db.transaction(storeName, "readwrite");
      action(tx.objectStore(storeName));
      await committed(tx);
    } catch (error) {
      fail(error);
    }
  }

  return {
    initialTickets: tickets,
    initialSettings: settings,

    saveTicket: (ticket) => write("tickets", (s) => s.put(ticket)),
    deleteTicket: (id) => write("tickets", (s) => s.delete(id)),

    /** Saves the user's settings; the number counters are owned by issue(). */
    saveSettings: ({ counters, ...changes }) => write("settings", (s) => {
      const read = s.get("main");
      read.onsuccess = () => s.put({ ...DEFAULT_SETTINGS, ...read.result, ...changes }, "main");
    }),

    /**
     * Issue the next ticket number, or null when the minute is used up.
     * `memory` is the app's own view, used when there is no database.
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
          fail(error);
        }
      }
      return issueNumber(memory.counters, prefix, date, (id) => taken.has(id));
    },
  };
}
