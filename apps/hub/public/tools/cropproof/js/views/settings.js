// The right-hand Settings panel (spec §18).

import { T, variants, setLanguage } from "../i18n.js";
import { frameHeight } from "../core/geometry.js";
import { visibleIn } from "../core/workflow.js";
import { state, currentTicket, capsOf, selectedParams, updateTicket, updateSettings } from "../state.js";
import { outputWidthOf } from "./output.js";
import { paintAspect } from "./editor.js";
import { $ } from "./common.js";

const DEFAULT_STAGE_COLOR = "#b03a5b";

const presets = () => Array.from(document.querySelectorAll(".stage-preset"));

/** Selected when both the wording (either language) and the color match. */
function presetMatches(button) {
  return state.settings.stageColor === button.dataset.color
    && variants(button.dataset.preset).includes(state.settings.stageText.trim());
}

function press(button, on) {
  button.classList.toggle("is-selected", on);
  button.setAttribute("aria-pressed", String(on));
}

export function renderSettings() {
  const { settings } = state;
  document.querySelectorAll("[data-lang]").forEach((b) => press(b, b.dataset.lang === settings.lang));
  if ($("stageInput").value !== settings.stageText) $("stageInput").value = settings.stageText;
  if ($("prefixInput").value !== settings.prefix) $("prefixInput").value = settings.prefix;
  $("stageColor").value = settings.stageColor;
  presets().forEach((b) => press(b, presetMatches(b)));

  document.body.dataset.directInput = settings.directInput ? "on" : "off";
  $("directToggle").classList.toggle("is-on", settings.directInput);
  $("directToggle").setAttribute("aria-checked", String(settings.directInput));
  $("directState").textContent = settings.directInput ? "ON" : "OFF";

  const ticket = currentTicket();
  // While a frozen ticket is open, its output settings cannot be changed (§6).
  const frozen = state.view === "item" && !!ticket && !capsOf(ticket).outputSettings;
  document.querySelectorAll(".bg-swatch").forEach((b) => {
    press(b, b.dataset.color === settings.background);
    b.disabled = frozen;
  });
  $("bgColor").value = settings.background;
  $("bgColor").disabled = frozen;

  // Aspect ratio and width belong to a ticket: the current one, as long as the
  // mode can see it. The queue shows them too (screenshots/desktop-queue.png).
  const shown = !!ticket && visibleIn(state.mode, ticket);
  $("widthCtl").hidden = !shown;
  $("aspectCtl").hidden = !shown;
  if (!shown) return;
  paintAspect(ticket);
  $("outW").value = String(ticket.outputWidth);
  $("outW").disabled = !capsOf(ticket).outputSettings;
  const width = outputWidthOf(ticket);
  $("outSize").textContent = `${width} × ${frameHeight(width, selectedParams(ticket).aspect)} px`;
}

export function initSettings() {
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.addEventListener("click", () => {
      setLanguage(button.dataset.lang);
      updateSettings({ lang: button.dataset.lang });
    });
  });
  $("stageInput").addEventListener("input", (e) => updateSettings({ stageText: e.target.value }));
  $("stageColor").addEventListener("input", (e) => updateSettings({ stageColor: e.target.value }));
  presets().forEach((button) => {
    button.addEventListener("click", () => {
      updateSettings(presetMatches(button)
        ? { stageText: "", stageColor: DEFAULT_STAGE_COLOR }
        : { stageText: T(button.dataset.preset), stageColor: button.dataset.color });
    });
  });
  document.querySelectorAll(".bg-swatch").forEach((button) => {
    button.addEventListener("click", () => updateSettings({ background: button.dataset.color }));
  });
  $("bgColor").addEventListener("input", (e) => updateSettings({ background: e.target.value }));
  $("directToggle").addEventListener("click", () => updateSettings({ directInput: !state.settings.directInput }));
  $("prefixInput").addEventListener("input", (e) => updateSettings({ prefix: e.target.value }));
  $("outW").addEventListener("change", (e) => {
    const value = e.target.value;
    updateTicket({ ...currentTicket(), outputWidth: value === "orig" ? value : Number(value) });
  });
}
