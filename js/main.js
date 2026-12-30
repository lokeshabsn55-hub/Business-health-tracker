// Starts the app and connects user actions to it. The flow is always:
// inputs -> assess() -> render the sections.
import { EXAMPLES } from "./data/examples.js";
import { FIELD_IDS, NUMBER_IDS, PLANNER_IDS } from "./data/fields.js";
import { assess } from "./core/assessment.js";
import { byId, setText } from "./ui/dom.js";
import * as form from "./ui/form.js";
import { loadState, saveState } from "./ui/storage.js";
import { renderSummary } from "./ui/sections/summary.js";
import { renderActionPlan, watchActionPlan } from "./ui/sections/action-plan.js";
import { renderCashCycle } from "./ui/sections/cash-cycle.js";
import { renderCashBridge } from "./ui/sections/cash-bridge.js";
import { renderPlanner } from "./ui/sections/planner.js";
import { renderRatios } from "./ui/sections/ratios.js";
import { renderStatements } from "./ui/sections/statements.js";

const presetButtons = document.querySelectorAll("[data-preset]");
const viewButtons = document.querySelectorAll("[data-show]");

let example = ""; // key of the example on screen, or "" for the user's own numbers
let undoState = null; // the inputs before the last preset was loaded
let report = "";

const snapshot = () => ({ ...form.readControls(), _ex: example });

function restore(state) {
  example = state._ex ?? "";
  form.writeControls(state);
}

function update() {
  saveState(snapshot());

  const assessment = assess({ values: form.readValues(), ...form.readSettings() });
  report = assessment.report;

  form.renderFormTotals(assessment);
  renderSummary(assessment);
  renderActionPlan(assessment);
  renderCashCycle(assessment);
  renderCashBridge(assessment);
  renderPlanner(assessment, form.readPlan());
  renderRatios(assessment);
  renderStatements(assessment);

  for (const button of presetButtons) button.setAttribute("aria-pressed", button.dataset.preset === example);
  byId("undo").disabled = !undoState;
  setText(
    "source",
    EXAMPLES[example]
      ? `Example numbers: ${EXAMPLES[example].description}. Replace them with your own.`
      : "Your own numbers. Saved in this browser only.",
  );
}

function loadPreset(key) {
  const cleared = Object.fromEntries(NUMBER_IDS.map((id) => [id, ""]));
  const preset = EXAMPLES[key];
  restore({
    ...cleared,
    cmp: true,
    ...(preset && { ...preset.values, ind: preset.industry }),
    _ex: preset ? key : "",
  });
}

/** On small screens only one of the two panels shows at a time. */
function showView(view) {
  document.body.dataset.view = view;
  for (const button of viewButtons) button.setAttribute("aria-pressed", button.dataset.show === view);
}

async function copyReport() {
  try {
    await navigator.clipboard.writeText(report);
    setText("copy-status", "Report copied");
  } catch {
    setText("copy-status", "The browser blocked copying");
  }
  setTimeout(() => setText("copy-status", ""), 3000);
}

function connectEvents() {
  for (const button of presetButtons)
    button.addEventListener("click", () => {
      undoState = snapshot();
      loadPreset(button.dataset.preset);
      update();
      if (button.dataset.preset === "blank") {
        showView("inputs");
        byId("rev").focus();
      }
    });

  byId("undo").addEventListener("click", () => {
    restore(undoState);
    undoState = null;
    update();
  });

  document.addEventListener("input", ({ target, inputType }) => {
    if (NUMBER_IDS.includes(target.id)) form.keepInteger(target, inputType);
    if (FIELD_IDS.includes(target.id)) example = "";
    update();
  });

  // Tidy an amount once the user leaves it, so the cursor never jumps while typing.
  byId("inputs").addEventListener("focusout", ({ target }) => {
    if (!FIELD_IDS.includes(target.id)) return;
    form.tidyAmount(target);
    saveState(snapshot());
  });
  byId("cur").addEventListener("change", form.tidyAllAmounts);

  byId("clear-plan").addEventListener("click", () => {
    for (const id of PLANNER_IDS) byId(id).value = "";
    update();
  });
  byId("copy").addEventListener("click", copyReport);
  for (const button of viewButtons) button.addEventListener("click", () => showView(button.dataset.show));
  watchActionPlan();
}

form.buildForm();
connectEvents();
const saved = loadState();
if (saved) restore(saved);
else loadPreset("coffee");
update();
