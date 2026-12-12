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
let saving = null; // { canvas, base, onFile, format, files: Map<format, { file, url }> }
let shareFile = null; // the file on screen; null while it is being encoded

/** JPEG has no transparency; show it on white (spec §9). */
function onWhite(canvas) {
  const flat = document.createElement("canvas");
  flat.width = canvas.width;
  flat.height = canvas.height;
  const ctx = flat.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, flat.width, flat.height);
  ctx.drawImage(canvas, 0, 0);
  return flat;
}

/** Resolves once the current DOM state has been painted. */
const afterPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

function toBlob(canvas, format) {
  const source = format === "jpeg" ? onWhite(canvas) : canvas;
  return new Promise((resolve) => {
    source.toBlob((blob) => {
      if (source !== canvas) source.width = source.height = 0; // release the copy now
      resolve(blob);
    }, FORMATS[format].mime, 0.92);
  });
}

/** An empty picture of the output's size, so nothing moves when the preview arrives. */
const blank = ({ width, height }) => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"/>`,
);

function paintChoice() {
  document.querySelectorAll(".lb-fmt-btn").forEach((button) => {
    const unsupported = button.dataset.fmt === "webp" && !webp;
    const on = button.dataset.fmt === saving.format && !unsupported;
    button.disabled = unsupported;
    button.title = unsupported ? T("lb.webpUnsupported") : "";
    button.classList.toggle("is-selected", on);
    button.setAttribute("aria-pressed", String(on));
  });
}

/** Nothing can be saved until the chosen format's file exists. */
function holdSaving() {
  shareFile = null;
  const link = $("lbDownload");
  link.removeAttribute("href");
  link.removeAttribute("download");
  link.setAttribute("aria-disabled", "true");
  $("lbImg").classList.add("is-pending"); // the old preview must not be long-pressed
}

function present({ file, url }) {
  shareFile = file;
  $("lbImg").src = url;
  $("lbImg").classList.remove("is-pending");
  $("lbCap").textContent = file.name;
  const link = $("lbDownload");
  link.href = url;
  link.download = file.name;
  link.removeAttribute("aria-disabled");
  saving.onFile?.(file.name);
}

/** Shows the chosen format, encoding it first if this viewer has not yet. */
function show() {
  const { format, files } = saving;
  paintChoice();
  const entry = files.get(format);
  if (entry?.file) return present(entry);
  holdSaving();
  if (!entry) encode(saving, format);
}

async function encode(session, format) {
  session.files.set(format, {}); // under way
  await afterPaint(); // the choice must be on screen before the encoder starts
  // Closed, or tapped past before the work began: do not spend it.
  if (saving !== session || session.format !== format) {
    session.files.delete(format);
    return;
  }
  let blob = null;
  try {
    blob = await toBlob(session.canvas, format);
  } catch (error) {
    console.error("GradeProof: encoding failed", error);
  }
  if (saving !== session) return; // an older viewer's result
  if (!blob) {
    session.files.delete(format); // tapping the format again retries
    if (session.format === format) $("lbCap").textContent = T("status.exportFailed");
    return;
  }
  // What was actually written decides the extension; never a silent mismatch.
  const actual = Object.keys(FORMATS).find((key) => FORMATS[key].mime === blob.type) ?? format;
  const file = new File([blob], `${session.base}.${FORMATS[actual].ext}`, { type: blob.type });
  const entry = { file, url: URL.createObjectURL(file) };
  session.files.set(format, entry);
  if (session.format !== format) return; // kept for when it is chosen again
  if (actual !== format) {
    session.format = actual;
    session.files.set(actual, entry);
    paintChoice();
  }
  present(entry);
}

function release(session) {
  session?.files.forEach(({ url }) => { if (url) URL.revokeObjectURL(url); });
}

export function closeViewer() {
  $("lightbox").classList.remove("open", "has-save");
  if (!saving) return;
  release(saving);
  saving = null;
  holdSaving();
  $("lbImg").removeAttribute("src");
}

/** Preview with Download / Save. */
export function saveImage({ canvas, base, alt, onFile }) {
  release(saving);
  saving = { canvas, base, onFile, format: "jpeg", files: new Map() };
  holdSaving();
  $("lbImg").src = blank(canvas);
  $("lbImg").alt = alt;
  $("lbCap").textContent = "\u00a0";
  $("lbFormat").hidden = false;
  $("lbDownload").textContent = T(IOS ? "btn.saveImage" : "btn.download");
  const hint = IOS ? T("lb.saveHint") : ""; // the share sheet can fail there (§10.4)
  $("lbHint").textContent = hint;
  $("lbHint").hidden = !hint;
  $("lightbox").classList.add("has-save", "open");
  $("lbActions").hidden = false;
  $("lbClose").focus();
  show();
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
      show();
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
