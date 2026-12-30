import { ratio } from "../../core/analysis.js";
import { setHtml } from "../dom.js";

// Line kinds: a subtotal is ruled above, a grand total is double-ruled below.
const SUBTOTAL = "subtotal";
const TOTAL = "total";

export function renderStatements({ results: r, fmt }) {
  setHtml("income-statement", incomeStatement(r, fmt));
  setHtml(
    "cash-flow-statement",
    r.cashFlow ? cashFlowStatement(r, fmt) : "<tbody><tr><td>Add last year’s balance sheet to build this.</td></tr></tbody>",
  );
}

const line = ([label, amount, kind = ""], cells) =>
  `<tr class="${kind}${kind && amount < 0 ? " negative" : ""}"><th scope="row">${label}</th>${cells.map((c) => `<td class="number">${c}</td>`).join("")}</tr>`;

function incomeStatement(r, { money, percent }) {
  const lines = [
    ["Revenue", r.revenue],
    ["Cost of goods sold", -r.cogs],
    ["Gross profit", r.grossProfit, SUBTOTAL],
    ["Operating expenses", -r.opex],
    ["EBITDA", r.ebitda, SUBTOTAL],
    ["Depreciation & amortization", -r.depreciation],
    ["Operating profit (EBIT)", r.ebit, SUBTOTAL],
    ["Interest", -r.interest],
    ["Income tax", -r.tax],
    ["Net profit", r.netProfit, TOTAL],
  ];
  return (
    `<thead><tr><th scope="col">Line</th><th scope="col" class="number">Amount</th><th scope="col" class="number">% of revenue</th></tr></thead><tbody>` +
    lines.map((l) => line(l, [money(l[1]), percent(ratio(l[1], r.revenue))])).join("") +
    "</tbody>"
  );
}

function cashFlowStatement(r, { money }) {
  const f = r.cashFlow;
  const lines = [
    ["Net profit", r.netProfit],
    ["Depreciation & amortization", r.depreciation],
    ["Change in receivables", f.receivables],
    ["Change in inventory", f.inventory],
    ["Change in other current assets", f.otherAssets],
    ["Change in payables", f.payables],
    ["Change in other current liabilities", f.otherLiabilities],
    ["Change in long-term provisions", f.provisions],
    ["Operating cash flow", f.operating, SUBTOTAL],
    ["Capex", -f.capex],
    ["Free cash flow", f.free, SUBTOTAL],
    ["Other long-term assets", f.otherInvesting],
    ["Borrowing less repayments", f.debtChange],
    ["Owners: money in less payouts", f.owners],
    ["Change in cash", f.netChange, SUBTOTAL],
    ["Cash at start", f.openingCash],
    ["Cash at end", r.cash, TOTAL],
  ].filter(([label, amount, kind]) => kind || label === "Capex" || Math.round(amount) !== 0);
  return (
    `<thead><tr><th scope="col">Line</th><th scope="col" class="number">Amount</th></tr></thead><tbody>` +
    lines.map((l) => line(l, [money(l[1])])).join("") +
    "</tbody>"
  );
}
