// The one entry point to the calculations: inputs in, everything to display out.
import { INDUSTRIES, DEFAULT_INDUSTRY } from "../data/industries.js";
import { CURRENCIES, DEFAULT_CURRENCY } from "../data/currencies.js";
import { analyze } from "./analysis.js";
import { buildActions, totalCashFreed } from "./actions.js";
import { createFormatter } from "./format.js";
import { buildMetrics, buildReferenceFigures } from "./metrics.js";
import { buildKeyFigures, buildReport } from "./report.js";
import { buildScore } from "./score.js";

export function assess({ values, compare, industry, currency }) {
  const target = INDUSTRIES[industry] ?? INDUSTRIES[DEFAULT_INDUSTRY];
  const fmt = createFormatter(CURRENCIES[currency] ?? CURRENCIES[DEFAULT_CURRENCY]);

  const results = analyze(values, compare);
  const metrics = buildMetrics(results, target, fmt);
  const reference = buildReferenceFigures(results, fmt);
  const score = buildScore(metrics, results.revenue);
  const actions = buildActions(results, target, fmt);
  const keyFigures = buildKeyFigures(results, fmt);

  return {
    fmt,
    results,
    metrics,
    reference,
    score,
    actions,
    cashFreed: totalCashFreed(actions),
    keyFigures,
    report: buildReport({ industryName: target.name, score, keyFigures, metrics, reference, actions }),
    isEmpty: Object.values(values).every((value) => value === 0),
  };
}
