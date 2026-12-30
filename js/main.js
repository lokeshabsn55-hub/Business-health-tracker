// Starts the app and connects user actions to it. The flow is always:
// inputs -> assess() -> render the sections.
import { EXAMPLES } from "./data/examples.js";
import { CONTROL_IDS, FIELD_IDS, NUMBER_IDS, PLANNER_IDS } from "./data/fields.js";
import { assess } from "./core/assessment.js";
import { byId, setText } from "./ui/dom.js";
import { openBusiness, openBusinessId, renderBusinesses, setOpenBusiness, startBusinesses } from "./ui/businesses.js";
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
let undoState = null; // the inputs before the last example or saved business was opened
let report = "";

const snapshot = () => ({ ...form.readControls(), _ex: example, _business: openBusinessId() });

function restore(state) {
  example = state._ex ?? "";
  setOpenBusiness(state._business ?? "");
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
  renderBusinesses();

  const shownExample = openBusiness() ? "" : example;
  for (const button of presetButtons) button.setAttribute("aria-pressed", button.dataset.preset === shownExample);
  byId("undo").disabled = !undoState;
  setText("source", describeSource());
}

function describeSource() {
  const business = openBusiness();
  if (business) return `Numbers for ${business.name}.`;
  if (EXAMPLES[example]) return `Example numbers: ${EXAMPLES[example].description}. Replace them with your own.`;
  return "Your own numbers. Kept in this browser only.";
}

const clearedNumbers = Object.fromEntries(NUMBER_IDS.map((id) => [id, ""]));

function loadPreset(key) {
  const preset = EXAMPLES[key];
  restore({
    ...clearedNumbers,
    cmp: true,
    ...(preset && { ...preset.values, ind: preset.industry }),
    _ex: preset ? key : "",
  });
}

/** Shows a business that was saved online. */
function openSavedBusiness(state, id) {
  undoState = snapshot();
  restore({ ...clearedNumbers, ...state, _business: id });
  update();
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
    if (!CONTROL_IDS.includes(target.id)) return;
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
startBusinesses({
  openState: openSavedBusiness,
  changed: update,
  readState: form.readControls,
});
update();
