// The one place images come in: drop / paste, file picker, URL (spec §9.1).

import { addImages, addFromURL } from "../create.js";
import { $, element } from "./common.js";

let serial = 0;

function label(tag, className, key) {
  const el = element(tag, className);
  el.dataset.i18n = key;
  return el;
}

export function buildAddPanel(container) {
  const panel = element("div", "add-panel");
  const choose = label("button", "btn primary add-choose", "create.choose");
  choose.type = "button";
  choose.addEventListener("click", () => $("fileInput").click());

  const form = element("form", "add-url");
  const input = element("input");
  input.type = "url";
  input.id = `addUrl${++serial}`;
  input.placeholder = "https://…";
  input.autocomplete = "off";
  const caption = label("label", "", "create.urlLabel");
  caption.htmlFor = input.id;
  const load = label("button", "btn", "create.urlLoad");
  load.type = "submit";
  const row = element("div", "add-url-row");
  row.append(input, load);
  const error = label("p", "add-error", "create.urlFailed");
  error.setAttribute("role", "alert");
  error.hidden = true;
  form.append(caption, row, error);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = input.value.trim();
    if (!url) return;
    error.hidden = true;
    load.disabled = true;
    const ok = await addFromURL(url);
    load.disabled = false;
    if (ok) input.value = "";
    else error.hidden = false;
  });

  panel.append(label("p", "add-title", "create.drop"), choose, form);
  container.append(panel);
}

export function initAddInput() {
  const input = $("fileInput");
  input.addEventListener("change", () => {
    addImages(input.files);
    input.value = "";
  });
}
