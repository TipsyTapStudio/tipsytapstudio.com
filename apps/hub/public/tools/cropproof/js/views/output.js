// Image outputs of the selected slot: the crop (§10.2) and the crop map (§10.3).

import { T } from "../i18n.js";
import { frameHeight, drawCrop, overflowPct } from "../core/geometry.js";
import { isModified } from "../core/params.js";
import { drawCropMap, paramsLabel } from "../core/crop-map.js";
import { state, currentTicket, selectedParams } from "../state.js";
import { decoded } from "../images.js";
import { confirmDialog, saveImage } from "./dialogs.js";
import { $ } from "./common.js";

export const outputWidthOf = (ticket) => (ticket.outputWidth === "orig" ? ticket.image.width : ticket.outputWidth);

const status = (key, vars) => { $("itemStatus").textContent = key ? T(key, vars) : ""; };

/** The ticket, slot number and loaded image the button was pressed on. */
async function target() {
  const ticket = currentTicket();
  const index = state.slot;
  try {
    return { ticket, index, img: await decoded(ticket.image.blob), params: { ...selectedParams(ticket) } };
  } catch {
    status("status.notLoaded");
    return null;
  }
}

export async function exportImage() {
  const at = await target();
  if (!at) return;
  const { ticket, index, img, params } = at;

  const pct = overflowPct(img.naturalWidth, img.naturalHeight, params);
  if (pct >= 0.05) {
    const go = await confirmDialog({
      message: T("dlg.overflowMsg", { pct: pct.toFixed(1) }),
      detail: T("dlg.overflowSub"),
      ok: T("btn.exportAnyway"),
    });
    if (!go) return status("status.exportCancelled", { pct: pct.toFixed(1) });
  }

  const canvas = document.createElement("canvas");
  canvas.width = outputWidthOf(ticket);
  canvas.height = frameHeight(canvas.width, params.aspect);
  drawCrop(canvas.getContext("2d"), img, img.naturalWidth, img.naturalHeight,
    canvas.width, canvas.height, params, state.settings.background);

  const mod = isModified(ticket.slots[index]) ? "-mod" : "";
  saveImage({
    canvas,
    base: `${ticket.id}-slot${index + 1}${mod}`,
    alt: T("btn.downloadImage", { slot: index + 1, fmt: "JPEG / PNG / WebP" }),
    onFile: (file) => status("status.exportReady", { file }),
  });
}

/** The map at the original's own size, with the parameters along the bottom. */
function fullMap({ ticket, img, params }) {
  const canvas = document.createElement("canvas");
  drawCropMap(canvas, img, img.naturalWidth, img.naturalHeight, params, img.naturalWidth,
    `${ticket.title}  ${paramsLabel(params)}`);
  return canvas;
}

export async function exportMap() {
  const at = await target();
  if (!at) return;
  saveImage({
    canvas: fullMap(at),
    base: `${at.ticket.id}-slot${at.index + 1}-map`,
    alt: T("nav.alt"),
    fixed: "png",
    onFile: (file) => status("status.mapExported", { file, params: paramsLabel(at.params) }),
  });
}

export async function enlargedMap() {
  const at = await target();
  if (!at) return null;
  return { src: fullMap(at).toDataURL("image/png"), title: T("nav.title", { name: at.ticket.title }) };
}
