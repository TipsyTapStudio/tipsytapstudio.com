// The confirmation card and the image viewer / save modal (spec §10.4).

import { T } from "../i18n.js";
import { $ } from "./common.js";

let answer = null;

function closeConfirm(result) {
  $("confirmDialog").hidden = true;
  const resolve = answer;
  answer = null;
  resolve?.(result);
}

/** Resolves to true when the user presses the confirming button. */
export function confirmDialog({ message, detail, ok, danger = false }) {
  closeConfirm(false);
  $("confirmMsg").textContent = message;
  $("confirmSub").textContent = detail;
  $("confirmOk").textContent = ok;
  $("confirmOk").className = `btn ${danger ? "danger-fill" : "primary"}`;
  $("confirmDialog").hidden = false;
  (danger ? $("confirmCancel") : $("confirmOk")).focus();
  return new Promise((resolve) => { answer = resolve; });
}

const FORMATS = {
  jpeg: { mime: "image/jpeg", ext: "jpg" },
  png: { mime: "image/png", ext: "png" },
  webp: { mime: "image/webp", ext: "webp" },
};

const IOS = /iP(hone|ad|od)/.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function canEncodeWebP() {
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  return probe.toDataURL("image/webp").startsWith("data:image/webp");
}

let webp = true;
let saving = null; // { canvas, base, format, fixed, onFile }
let shareFile = null;

function toFile(dataURL, name, type) {
  const binary = atob(dataURL.slice(dataURL.indexOf(",") + 1));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new File([bytes], name, { type });
}

function encode() {
  const { canvas, base, fixed } = saving;
  const wanted = FORMATS[saving.format];
  const data = canvas.toDataURL(wanted.mime, 0.92);
  // What was actually written decides the extension; never a silent mismatch.
  const mime = data.slice(5, data.indexOf(";"));
  const [format, spec] = Object.entries(FORMATS).find(([, f]) => f.mime === mime) ?? [saving.format, wanted];
  saving.format = format;
  const fileName = `${base}.${spec.ext}`;

  $("lbImg").src = data;
  $("lbCap").textContent = fileName;
  $("lbFormat").hidden = !!fixed;
  document.querySelectorAll(".lb-fmt-btn").forEach((button) => {
    const unsupported = button.dataset.fmt === "webp" && !webp;
    const on = button.dataset.fmt === format && !unsupported;
    button.disabled = unsupported;
    button.title = unsupported ? T("lb.webpUnsupported") : "";
    button.classList.toggle("is-selected", on);
    button.setAttribute("aria-pressed", String(on));
  });

  const link = $("lbDownload");
  link.href = data;
  link.download = fileName;
  link.textContent = T(IOS ? "btn.saveImage" : "btn.download");
  const hint = IOS ? T("lb.saveHint") : ""; // the share sheet can fail there (§10.4)
  $("lbHint").textContent = hint;
  $("lbHint").hidden = !hint;
  shareFile = toFile(data, fileName, mime);
  saving.onFile?.(fileName);
}

function open(withSave) {
  $("lightbox").classList.toggle("has-save", withSave);
  $("lbActions").hidden = !withSave;
  $("lightbox").classList.add("open");
  $("lbClose").focus();
}

export function closeViewer() {
  $("lightbox").classList.remove("open", "has-save");
  saving = null;
  shareFile = null;
}

/** Enlarged view only. */
export function showImage(src, alt, caption) {
  saving = null;
  $("lbImg").src = src;
  $("lbImg").alt = alt;
  $("lbCap").textContent = caption + T("lb.tapClose");
  $("lbFormat").hidden = true;
  $("lbHint").hidden = true;
  open(false);
}

/** Preview with Download / Save; `fixed` keeps one format and hides the choice. */
export function saveImage({ canvas, base, alt, fixed, onFile }) {
  saving = { canvas, base, fixed, onFile, format: fixed ?? "jpeg" };
  $("lbImg").alt = alt;
  open(true);
  encode();
}

export function initDialogs() {
  webp = canEncodeWebP();
  $("confirmOk").addEventListener("click", () => closeConfirm(true));
  $("confirmCancel").addEventListener("click", () => closeConfirm(false));
  $("confirmDialog").addEventListener("click", (e) => {
    if (e.target === $("confirmDialog")) closeConfirm(false);
  });

  document.querySelectorAll(".lb-fmt-btn").forEach((button) => {
    button.addEventListener("click", () => {
      if (!saving) return;
      saving.format = button.dataset.fmt;
      encode();
    });
  });
  $("lbDownload").addEventListener("click", (e) => {
    if (IOS && shareFile && navigator.canShare?.({ files: [shareFile] })) {
      e.preventDefault();
      navigator.share({ files: [shareFile] }).catch(() => {}); // dismissed by the user
    }
  });
  $("lbClose").addEventListener("click", closeViewer);
  $("lightbox").addEventListener("click", (e) => {
    if (e.target === $("lightbox")) closeViewer();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    closeConfirm(false);
    closeViewer();
  });
}
