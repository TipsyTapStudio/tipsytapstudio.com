// The two side panels: docked and open from 1168px, drawers below (spec §15).

import { $ } from "./common.js";

const wide = matchMedia("(min-width: 1168px)");

const PANELS = {
  queue: { panel: "queuePanel", toggle: "queueToggle", close: "queueClose", backdrop: "queueBackdrop" },
  side: { panel: "sidePanel", toggle: "sideToggle", close: "sideClose", backdrop: "sideBackdrop" },
};

const open = { queue: wide.matches, side: wide.matches };

function sync(name) {
  const ids = PANELS[name];
  const isOpen = open[name];
  document.body.classList.toggle(`${name}-open`, isOpen);
  document.body.classList.toggle(`${name}-closed`, !isOpen);
  $(ids.toggle).setAttribute("aria-expanded", String(isOpen));
  $(ids.backdrop).hidden = !(isOpen && !wide.matches);
  // A closed drawer leaves the tree; a closed dock keeps its space.
  $(ids.panel).hidden = !isOpen && !wide.matches;
}

function set(name, value) {
  open[name] = value;
  // The two drawers exclude each other.
  if (value && !wide.matches) {
    const other = name === "queue" ? "side" : "queue";
    open[other] = false;
    sync(other);
  }
  sync(name);
}

export function closeDrawers() {
  if (wide.matches) return;
  set("queue", false);
  set("side", false);
}

export function initPanels() {
  for (const [name, ids] of Object.entries(PANELS)) {
    $(ids.toggle).addEventListener("click", () => set(name, !open[name]));
    $(ids.close).addEventListener("click", () => set(name, false));
    $(ids.backdrop).addEventListener("click", () => set(name, false));
    sync(name);
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDrawers();
  });
  wide.addEventListener("change", () => {
    open.queue = open.side = wide.matches;
    sync("queue");
    sync("side");
  });
}
