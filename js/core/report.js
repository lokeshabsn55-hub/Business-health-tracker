// The headline figures, and the plain-text report behind "Copy full report".
import { statusOf } from "./metrics.js";
import { PRIORITY_LABELS } from "./actions.js";

export function buildKeyFigures(r, fmt) {
  const { money, percent } = fmt;
  const { cashFlow } = r;
  const figures = [
    { label: "Net profit", text: money(r.netProfit), note: `${percent(r.netMargin)} of revenue`, value: r.netProfit },
    { label: "EBITDA", text: money(r.ebitda), note: `${percent(r.ebitdaMargin)} margin`, value: r.ebitda },
  ];
  if (cashFlow) {
    const share = `${fmt.wholePercent(cashFlow.operating / r.netProfit)} of profit`;
    figures.push(
      { label: "Operating cash flow", text: money(cashFlow.operating), note: r.netProfit > 0 ? share : "cash from the business", value: cashFlow.operating },
      { label: "Free cash flow", text: money(cashFlow.free), note: `after ${money(cashFlow.capex)} capex`, value: cashFlow.free },
    );
  } else {
    figures.push(
      { label: "Operating cash flow", text: "—", note: "needs last year" },
      { label: "Free cash flow", text: "—", note: "needs last year" },
    );
  }
  figures.push(
    { label: "Working capital", text: money(r.workingCapital), note: `current ratio ${fmt.multiple(r.currentRatio)}`, value: r.workingCapital },
    {
      label: "Cash conversion cycle",
      text: fmt.days(r.cashCycle),
      note: r.cashInCycle >= 0 ? `${money(r.cashInCycle)} tied up` : `suppliers fund ${money(-r.cashInCycle)}`,
    },
  );
  return figures;
}

export function buildReport({ industryName, score, keyFigures, metrics, reference, actions }) {
  const metricLine = (m) => {
    const goal = m.score != null ? ` [${statusOf(m.score)}, target ${m.sign} ${m.format(m.target)}]` : "";
    return `${m.label}: ${m.format(m.value)}${goal}`;
  };
  const actionLine = (a, i) =>
    `${i + 1}. [${PRIORITY_LABELS[a.priority]}] ${a.title}: ${a.impact}\n   ${a.why}\n   - ${a.steps.join("\n   - ")}`;

  return [
    `Business health check: ${score ? `${score.total}/100 (${score.verdict})` : "— (Enter your numbers)"}`,
    `Industry targets: ${industryName}`,
    "",
    "KEY FIGURES",
    ...keyFigures.map((f) => `${f.label}: ${f.text} (${f.note})`),
    "",
    "RATIOS",
    ...metrics.map(metricLine),
    ...reference.map((f) => `${f.label}: ${f.text}`),
    "",
    "ACTION PLAN",
    ...(actions.length ? actions.map(actionLine) : ["No red flags."]),
  ].join("\n");
}
