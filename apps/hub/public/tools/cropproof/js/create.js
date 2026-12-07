// Making tickets out of images and replacing an image (spec §9.1, §9.2).

import { T } from "./i18n.js";
import { createTicket } from "./core/ticket.js";
import { state, histories, updateTicket, updateSettings } from "./state.js";
import { decoded } from "./images.js";
import { $ } from "./views/common.js";

let navigate = () => {};
let queue = Promise.resolve(); // one batch at a time, so numbers stay in order

export function showNotice(key) {
  $("appNotice").textContent = key ? T(key) : "";
  $("appNotice").hidden = !key;
}

async function create(items) {
  const created = [];
  let problem = null;
  for (const { file, numbered } of items) {
    let img;
    try {
      img = await decoded(file);
    } catch {
      problem = "status.loadFailed";
      continue;
    }
    const issued = await state.store.issue(state.settings.prefix, new Date(), {
      ids: [...state.tickets.keys()],
      counters: state.settings.counters,
    });
    if (!issued) {
      problem = "create.exhausted";
      break;
    }
    state.settings.counters = issued.counters;

    // Pasted and URL images have no file name of their own: "Image N".
    let title = file.name?.replace(/\.[^.]+$/, "");
    if (numbered) {
      updateSettings({ imageSeq: state.settings.imageSeq + 1 });
      title = `Image ${state.settings.imageSeq}`;
    }
    const ticket = createTicket({
      id: issued.id,
      title,
      image: { blob: file, width: img.naturalWidth, height: img.naturalHeight },
    });
    state.tickets.set(ticket.id, ticket);
    await state.store.saveTicket(ticket);
    created.push(ticket);
  }

  // One image opens straight away (§9.2); several land on the queue.
  if (created.length === 1) navigate({ view: "item", id: created[0].id });
  else navigate({ view: "queue" });
  if (problem) showNotice(problem);
}

function enqueue(items) {
  if (state.mode !== "production" || !items.length) return;
  queue = queue.then(() => create(items)).catch((e) => console.error(e));
}

export const addImages = (files, { numbered = false } = {}) => enqueue([...files].map((file) => ({ file, numbered })));

/** Resolves to false, changing nothing, when no image can be had from the URL. */
export async function addFromURL(url) {
  let blob;
  try {
    const response = await fetch(url);
    if (!response.ok) return false;
    blob = await response.blob();
    await decoded(blob);
  } catch {
    return false;
  }
  enqueue([{ file: blob, numbered: true }]);
  return true;
}

/** Same ticket, new image: the slots start over (§9.2). */
export async function replaceImage(ticket, file) {
  let img;
  try {
    img = await decoded(file);
  } catch {
    showNotice("status.loadFailed");
    return;
  }
  histories.forget(ticket.id);
  state.slot = 0;
  updateTicket({
    ...ticket,
    image: { blob: file, width: img.naturalWidth, height: img.naturalHeight },
    slots: ticket.slots.map(() => null),
    lastAspect: "16:9",
  });
}

export function initCreate(options) {
  navigate = options.navigate;

  // Dropping and pasting make tickets on the queue and empty screens only,
  // so an item screen can never be overwritten by accident.
  const carriesFiles = (e) => e.dataTransfer?.types.includes("Files");
  const accepting = () => state.view === "queue" && state.mode === "production";
  document.addEventListener("dragover", (e) => {
    if (!carriesFiles(e)) return;
    e.preventDefault(); // otherwise the browser navigates to the file
    document.body.classList.toggle("is-dragging", accepting());
  });
  document.addEventListener("dragleave", (e) => {
    if (!e.relatedTarget) document.body.classList.remove("is-dragging");
  });
  document.addEventListener("drop", (e) => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    document.body.classList.remove("is-dragging");
    if (accepting()) addImages(e.dataTransfer.files);
  });
  document.addEventListener("paste", (e) => {
    const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
    if (!files.length || !accepting()) return;
    e.preventDefault();
    addImages(files, { numbered: true });
  });
}
