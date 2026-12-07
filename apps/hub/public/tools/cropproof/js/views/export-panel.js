// Preview of a result document with Download (spec §10.1).
// A snapshot: it shows what the workspace held when the button was pressed.

import { T } from "../i18n.js";

function button(key, className) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = className;
  el.dataset.i18n = key;
  el.textContent = T(key);
  return el;
}

function download(text, fileName) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function showExport(container, data, fileName) {
  const textarea = document.createElement("textarea");
  textarea.className = "export-text";
  textarea.rows = 14;
  textarea.spellcheck = false;
  textarea.readOnly = true;
  textarea.dataset.i18nAria = "export.textLabel";
  textarea.setAttribute("aria-label", T("export.textLabel"));
  textarea.value = JSON.stringify(data, null, 2);

  const status = document.createElement("span");
  status.className = "export-status";
  status.setAttribute("role", "status");

  const downloadButton = button("export.download", "btn primary");
  downloadButton.addEventListener("click", () => {
    download(textarea.value, fileName);
    status.textContent = T("export.downloaded", { file: fileName });
  });

  const actions = document.createElement("div");
  actions.className = "export-results-actions";
  actions.append(downloadButton, status);

  container.replaceChildren(textarea, actions);
  container.hidden = false;
}

export function clearExport(container) {
  container.replaceChildren();
  container.hidden = true;
}
