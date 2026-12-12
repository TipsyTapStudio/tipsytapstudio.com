// The image output of the selected slot (spec §9): grade at the source
// resolution, then resize to the ticket's Output Width.

import { T } from "../i18n.js";
import { isModified } from "../core/recipe.js";
import { outputWidthOf, outputHeightOf } from "../core/ticket.js";
import { state, currentTicket, selectedRecipe } from "../state.js";
import { decoded, sourcePixels } from "../images.js";
import { renderGraded } from "../render.js";
import { saveImage } from "./dialogs.js";
import { $ } from "./common.js";

const status = (key, vars) => { $("itemStatus").textContent = key ? T(key, vars) : ""; };

function resized(graded, width, height) {
  if (graded.width === width && graded.height === height) return graded;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(graded, 0, 0, width, height);
  return canvas;
}

export async function exportImage() {
  const ticket = currentTicket();
  const index = state.slot;
  const recipe = { ...selectedRecipe(ticket) };
  let img;
  try {
    img = await decoded(ticket.image.blob);
  } catch {
    status("status.notLoaded");
    return;
  }

  let canvas;
  try {
    const graded = document.createElement("canvas");
    renderGraded(graded, sourcePixels(ticket.image.blob, img), recipe);
    const width = outputWidthOf(ticket);
    canvas = resized(graded, width, outputHeightOf(ticket, width));
  } catch (error) {
    console.error("GradeProof: export failed", error);
    status("status.exportFailed");
    return;
  }

  const mod = isModified(ticket.slots[index]) ? "-mod" : "";
  saveImage({
    canvas,
    base: `${ticket.id}-slot${index + 1}${mod}`,
    alt: T("btn.downloadImage", { slot: index + 1, fmt: "JPEG / PNG / WebP" }),
    onFile: (file) => status("status.exportReady", { file }),
  });
}
