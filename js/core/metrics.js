// Compares each ratio with its industry target and scores it from 0 to 1.
import { ratio } from "./analysis.js";

export const CATEGORIES = ["Profitability", "Liquidity", "Cash cycle", "Debt", "Cash generation"];

const clamp = (value) => Math.max(0, Math.min(1, value));

/** Full marks at the target or above, falling in proportion below it. */
function scoreAtLeast(value, target) {
  if (target == null || Number.isNaN(value)) return null;
  if (value >= target) return 1;
  return target > 0 ? clamp(value / target) : 0;
}

/** Full marks at the target or below, reaching zero once `tolerance` above it. */
function scoreAtMost(value, target, tolerance) {
  if (target == null || Number.isNaN(value)) return null;
  if (value <= target) return 1;
  return clamp(1 - (value - target) / tolerance);
}

export function statusOf(score) {
  if (score == null) return "";
  if (score >= 0.95) return "Good";
  return score >= 0.7 ? "Watch" : "Act";
}

export function buildMetrics(r, target, fmt) {
  const metrics = [];
  const atLeast = (category, label, value, goal, format, meaning) =>
    metrics.push({ category, label, value, target: goal, sign: "≥", format, meaning, score: scoreAtLeast(value, goal) });
  const atMost = (category, label, value, goal, tolerance, format, meaning) =>
    metrics.push({ category, label, value, target: goal, sign: "≤", format, meaning, score: scoreAtMost(value, goal, tolerance) });

  const { percent, multiple, days } = fmt;

  atLeast("Profitability", "Gross margin", r.grossMargin, target.grossMargin, percent, "Share of each sale left after the cost of making it");
  atLeast("Profitability", "EBITDA margin", r.ebitdaMargin, target.ebitdaMargin, percent, "Operating profit before depreciation, interest and tax");
  atLeast("Profitability", "Net margin", r.netMargin, target.netMargin, percent, "Share of each sale the owners keep");

  atLeast("Liquidity", "Current ratio", r.currentRatio, target.currentRatio, multiple, "Current assets ÷ current liabilities");
  atLeast("Liquidity", "Quick ratio", r.quickRatio, target.quickRatio, multiple, "Cash and receivables ÷ current liabilities");

  const cycleTarget = (target.dio || 0) + target.dso - target.dpo;
  atMost("Cash cycle", "DSO", r.dso, target.dso, target.dso + 30, days, "Days customers take to pay you");
  if (target.dio != null)
    atMost("Cash cycle", "DIO", r.dio, target.dio, target.dio + 30, days, "Days stock sits before it sells");
  atLeast("Cash cycle", "DPO", r.dpo, target.dpo, days, "Days you take to pay suppliers");
  atMost("Cash cycle", "Cash conversion cycle", r.cashCycle, cycleTarget, Math.abs(cycleTarget) + 30, days, "Days your cash is tied up: DIO + DSO − DPO");

  if (r.debt > 0) {
    const { debtToEbitda, interestCover } = debtRatios(r);
    atMost("Debt", "Debt ÷ EBITDA", debtToEbitda, target.debtToEbitda, target.debtToEbitda, multiple, "Years of EBITDA needed to repay all debt");
    atLeast("Debt", "Interest cover", interestCover, target.interestCover, multiple, "Operating profit ÷ interest");
  } else {
    atMost("Debt", "Debt ÷ EBITDA", 0, target.debtToEbitda, target.debtToEbitda, multiple, "No debt");
  }

  if (r.cashFlow) {
    const { operating, free } = r.cashFlow;
    if (r.netProfit > 0)
      atLeast("Cash generation", "Cash from profit", operating / r.netProfit, target.cashFromProfit, fmt.wholePercent, "Operating cash flow ÷ net profit");
    else
      atLeast("Cash generation", "Operating cash flow", operating, 0, fmt.money, "Cash from day-to-day business");
    atLeast("Cash generation", "Free cash flow margin", ratio(free, r.revenue), target.freeCashFlowMargin, percent, "Free cash flow ÷ revenue");
  }
  return metrics;
}

/** With no profit to measure against debt is unlimited; with no interest so is cover. */
export function debtRatios(r) {
  return {
    debtToEbitda: r.ebitda > 0 ? r.debt / r.ebitda : Infinity,
    interestCover: r.interest > 0 ? r.ebit / r.interest : Infinity,
  };
}

/** Useful figures that have no target. */
export function buildReferenceFigures(r, fmt) {
  const { money, percent, multiple } = fmt;
  return [
    { label: "Break-even revenue", text: money(r.breakEvenRevenue), meaning: "Revenue at which profit is zero" },
    { label: "Return on assets", text: percent(ratio(r.netProfit, r.totalAssets)), meaning: "Net profit ÷ total assets" },
    { label: "Return on equity", text: r.equity > 0 ? percent(r.netProfit / r.equity) : "—", meaning: "Net profit ÷ equity. Misleading when equity is very small" },
    { label: "Debt ÷ equity", text: r.equity > 0 ? multiple(r.debt / r.equity) : "—", meaning: "How much is borrowed per unit of owners’ money" },
    { label: "Net debt", text: money(r.debt - r.cash), meaning: "Debt minus cash" },
  ];
}
