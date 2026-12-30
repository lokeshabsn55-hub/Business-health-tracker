import { PRIORITY_LABELS } from "../../core/actions.js";
import { setHtml, byId } from "../dom.js";

// The plan is redrawn on every keystroke, so remember which steps were opened or closed.
const toggled = new Map();

export function watchActionPlan() {
  byId("actions").addEventListener("click", (event) => {
    const details = event.target.closest("summary")?.parentElement;
    if (details) toggled.set(details.dataset.action, !details.open);
  });
}

export function renderActionPlan({ actions, cashFreed, results: r, fmt }) {
  setHtml("actions-total", cashFreed > 0 ? total(cashFreed, r, fmt) : "");
  setHtml("actions", actions.length ? actions.map(action).join("") : allClear);
}

function total(cashFreed, r, { money }) {
  const saving = Math.min(cashFreed, r.debt) * r.interestRate;
  const interest = saving > 0 ? ` Used to repay debt, that saves about <b>${money(saving)}</b> of interest a year.` : "";
  return `Hitting the cash-cycle targets would free about <b>${money(cashFreed)}</b>.${interest}`;
}

function action({ id, priority, title, impact, why, steps }, index) {
  const open = toggled.get(id) ?? index === 0;
  return `<li><details data-action="${id}"${open ? " open" : ""}>
    <summary><span class="title">${title}</span><span class="priority priority-${priority}">${PRIORITY_LABELS[priority]}</span><span class="impact">${impact}</span></summary>
    <p>${why}</p><ul>${steps.map((step) => `<li>${step}</li>`).join("")}</ul>
  </details></li>`;
}

const allClear = `<li class="all-clear"><b>No red flags.</b> Every measure is at or near its target. Re-run this check every quarter, and use the what-if planner before big decisions such as hiring, new equipment or expansion.</li>`;
