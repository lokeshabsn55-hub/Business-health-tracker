import { planScenario } from "../../core/planner.js";
import { byId, setHtml, setText } from "../dom.js";

export function renderPlanner({ results: r, fmt }, inputs) {
  const { money, change, days, percent } = fmt;
  const plan = planScenario(r, inputs);

  for (const key of ["dso", "dio", "dpo"])
    byId(`w_${key}`).placeholder = Number.isFinite(r[key]) ? Math.round(r[key]) : "";

  const rows = [
    ["Cash conversion cycle", days(r.cashCycle), days(plan.cashCycle)],
    ["Cash tied up in the cycle", money(r.cashInCycle), money(plan.cashInCycle)],
    ["Net profit", money(r.netProfit), money(plan.netProfit)],
    ["Net margin", percent(r.netMargin), percent(plan.netMargin)],
  ];
  setHtml(
    "plan-rows",
    rows
      .map(([label, today, planned]) => {
        const changed = today !== planned ? ' class="changed"' : "";
        return `<tr${changed}><th scope="row">${label}</th><td>${today}</td><td>${planned}</td></tr>`;
      })
      .join(""),
  );

  const outcomes = [];
  if (Math.round(plan.cashFreed) !== 0)
    outcomes.push(`${plan.cashFreed > 0 ? "Frees" : "Ties up an extra"} ${money(Math.abs(plan.cashFreed))} of cash.`);
  if (Math.round(plan.extraPretaxProfit) !== 0)
    outcomes.push(`Profit before tax changes by ${change(plan.extraPretaxProfit)} a year.`);
  if (inputs.price > 0)
    outcomes.push("Assumes customers buy the same volume after the price change. Test price rises on a few products first.");
  if (inputs.growth > 0) outcomes.push(fundingNote(r, plan, inputs.growth, fmt));
  setText("plan-note", outcomes.join(" ") || "Change a figure to see what it does.");
}

function fundingNote(r, plan, growth, { money, wholePercent }) {
  const need = `Growing ${wholePercent(growth)} needs ${money(plan.cashForGrowth)} of cash for the cycle.`;
  if (!r.cashFlow) return need;
  const free = money(r.cashFlow.free);
  return plan.cashForGrowth > Math.max(r.cashFlow.free, 0)
    ? `${need} That is more than this year’s free cash flow of ${free}, so arrange funding first or shorten the cycle.`
    : `${need} This year’s free cash flow of ${free} can fund that.`;
}
