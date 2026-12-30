// The action plan. Each rule looks at the figures and returns one action, or null
// when it does not apply. To add advice, write a rule and list it in RULES.
import { debtRatios } from "./metrics.js";

export const PRIORITY_LABELS = { 3: "Urgent", 2: "High", 1: "Medium" };
const URGENT = 3;
const HIGH = 2;
const MEDIUM = 1;

// How far a ratio may miss its target before it earns a place in the plan.
const SLACK = 0.05;

// `worth` orders actions of equal priority. These problems threaten the business
// itself, so they always come before anything measured in money.
const WORTH = { profitability: 1e15, liquidity: 1e14, cashBurn: 1e13 };

/** Freeing more than 5% of revenue in cash makes a step high priority. */
const priorityByCash = (cash, r) => (cash > 0.05 * r.revenue ? HIGH : MEDIUM);

function returnToProfit({ r, fmt: { money, percent } }) {
  if (!(r.revenue > 0 && r.netProfit < 0)) return null;
  const earnsMargin = r.grossMargin > 0;
  return {
    id: "return-to-profit",
    priority: URGENT,
    title: "Get back to profit",
    impact: earnsMargin
      ? `Need ${money(r.breakEvenRevenue - r.revenue)} more revenue, or ${money(-r.netProfit)} lower costs`
      : "Every sale currently loses money",
    worth: WORTH.profitability,
    why: earnsMargin
      ? `Net loss of ${money(-r.netProfit)}. At a ${percent(r.grossMargin)} gross margin, break-even revenue is ${money(r.breakEvenRevenue)}.`
      : "Cost of goods sold is higher than revenue, so selling more makes the loss bigger.",
    steps: [
      "Find which products or customers lose money, then reprice or drop them",
      "Raise prices where customers are least price-sensitive",
      "Cut fixed costs that do not help sales",
      "Check profit every month until it is positive",
    ],
  };
}

function fixShortTermCash({ r, fmt: { money } }) {
  if (!(r.currentLiabilities > 0 && r.currentRatio < 1)) return null;
  return {
    id: "short-term-cash",
    priority: URGENT,
    title: "Fix your short-term cash position",
    impact: `Short by ${money(r.currentLiabilities - r.currentAssets)} against bills due within a year`,
    worth: WORTH.liquidity,
    why: "Bills due within a year are larger than cash, receivables and stock combined. One slow month could leave you unable to pay suppliers, staff or lenders.",
    steps: [
      "Build a 13-week cash forecast and update it every week",
      "Chase overdue customer invoices first",
      "Arrange a credit line now, before you need it",
      "Ask lenders to move short-term debt to a longer term",
    ],
  };
}

function stopCashBurn({ r, fmt: { money } }) {
  const { cashFlow } = r;
  if (!cashFlow || !(cashFlow.free < 0)) return null;
  const monthsLeft = r.cash > 0 ? r.cash / (-cashFlow.free / 12) : 0;
  return {
    id: "cash-burn",
    priority: monthsLeft < 6 ? URGENT : HIGH,
    title: "Stop the cash burn",
    impact: `Burning ${money(-cashFlow.free)} a year. Cash lasts about ${Math.max(0, Math.floor(monthsLeft))} months`,
    worth: WORTH.cashBurn,
    why: `Operating cash flow of ${money(cashFlow.operating)} does not cover ${money(cashFlow.capex)} of capex.`,
    steps: [
      "Delay any investment that is not essential",
      "Free cash from working capital using the steps below",
      "Plan spending around cash coming in, not around profit",
    ],
  };
}

function limitPayouts({ r, fmt: { money } }) {
  if (!r.cashFlow) return null;
  const paidOut = -r.cashFlow.owners;
  const affordable = Math.max(r.cashFlow.free, 0);
  if (!(paidOut > 0 && paidOut > affordable)) return null;
  const gap = paidOut - affordable;
  return {
    id: "payouts",
    priority: HIGH,
    title: "Keep payouts within free cash flow",
    impact: `Paid out ${money(paidOut)}, ${money(gap)} more than free cash flow`,
    worth: gap,
    why: "Dividends, buybacks or owner withdrawals were bigger than the cash the business produced, so the gap came from the cash pile or from borrowing.",
    steps: [
      "Set a payout rule, such as 50–80% of free cash flow",
      "Pause buybacks in years of heavy investment",
      "Rebuild the cash buffer before raising payouts",
    ],
  };
}

function turnProfitIntoCash({ r, fmt: { money } }) {
  const { cashFlow } = r;
  if (!cashFlow || !(r.netProfit > 0 && cashFlow.operating < r.netProfit * 0.8)) return null;
  return {
    id: "profit-to-cash",
    priority: HIGH,
    title: "Turn more profit into cash",
    impact: `Profit ${money(r.netProfit)}, but operating cash only ${money(cashFlow.operating)}`,
    worth: r.netProfit - cashFlow.operating,
    why:
      cashFlow.workingCapital < 0
        ? `Growth in receivables and stock absorbed ${money(-cashFlow.workingCapital)} of cash this year.`
        : "Profit is not arriving as cash.",
    steps: [
      "Work through the receivables, inventory and supplier steps in this plan",
      "Track operating cash flow every month next to profit",
    ],
  };
}

function collectFaster({ r, target, fmt: { money } }) {
  if (!(r.revenue > 0 && r.dso > target.dso * (1 + SLACK))) return null;
  const cash = (r.dso - target.dso) * r.revenuePerDay;
  return {
    id: "collect-faster",
    priority: priorityByCash(cash, r),
    title: "Collect from customers faster",
    impact: `Frees about ${money(cash)} of cash`,
    worth: cash,
    cashFreed: cash,
    why: `Customers take ${Math.round(r.dso)} days to pay. Getting to ${target.dso} days releases about ${money(r.revenuePerDay)} for every day saved.`,
    steps: [
      "Invoice on the day you deliver",
      "Offer a small early-payment discount, such as 1–2% for paying within 10 days",
      "Send automatic reminders before and after the due date",
      "Check credit before giving payment terms to new customers",
      "Ask for deposits on large orders",
    ],
  };
}

function carryLessStock({ r, target, fmt: { money } }) {
  if (target.dio == null || !(r.cogs > 0 && r.dio > target.dio * (1 + SLACK))) return null;
  const cash = (r.dio - target.dio) * r.cogsPerDay;
  return {
    id: "less-stock",
    priority: priorityByCash(cash, r),
    title: "Carry less inventory",
    impact: `Frees about ${money(cash)} of cash`,
    worth: cash,
    cashFreed: cash,
    why: `Stock sits ${Math.round(r.dio)} days before it sells. Getting to ${target.dio} days releases about ${money(r.cogsPerDay)} for every day saved.`,
    steps: [
      "Rank products by sales and cut the slow movers",
      "Set reorder points so you buy only what you need",
      "Clear old stock, even at a discount, to free cash",
      "Work with suppliers on faster delivery so you can hold less",
    ],
  };
}

function extendSupplierTerms({ r, target, fmt: { money } }) {
  if (!(r.cogs > 0 && r.dpo < target.dpo * (1 - SLACK))) return null;
  const cash = (target.dpo - r.dpo) * r.cogsPerDay;
  return {
    id: "supplier-terms",
    priority: priorityByCash(cash, r),
    title: "Negotiate longer supplier terms",
    impact: `Frees about ${money(cash)} of cash`,
    worth: cash,
    cashFreed: cash,
    why: `You pay suppliers in ${Math.round(r.dpo)} days. Moving to ${target.dpo} days keeps about ${money(r.cogsPerDay)} in the bank for every extra day.`,
    steps: [
      "Ask key suppliers for 45–60 day terms",
      "Pay on the due date, not early, unless an early-payment discount is worth it",
      "Buy from fewer suppliers to gain bargaining power",
      "Never pay later than agreed: it damages trust and supply",
    ],
  };
}

function improveGrossMargin({ r, target, fmt: { money, percent } }) {
  if (!(r.revenue > 0 && r.grossMargin < target.grossMargin * (1 - SLACK))) return null;
  const gain = Math.min(0.02, target.grossMargin - r.grossMargin);
  const profit = r.revenue * gain;
  return {
    id: "gross-margin",
    priority: r.grossMargin < target.grossMargin * 0.7 ? HIGH : MEDIUM,
    title: "Improve gross margin",
    impact: `+${(gain * 100).toFixed(1)} points adds about ${money(profit)} profit a year`,
    worth: profit,
    why: `Gross margin is ${percent(r.grossMargin)}, against about ${percent(target.grossMargin)} for this industry.`,
    steps: [
      "Review prices: a 2–3% rise on less price-sensitive products often loses few customers",
      "Renegotiate material costs or find a second supplier",
      "Reduce waste, returns and heavy discounting",
      "Steer sales toward higher-margin products",
    ],
  };
}

function trimOperatingCosts({ r, target, fmt: { money, percent } }) {
  if (!(r.revenue > 0 && r.opex > 0 && r.ebitdaMargin < target.ebitdaMargin * (1 - SLACK))) return null;
  const saving = r.opex * 0.05;
  return {
    id: "operating-costs",
    priority: MEDIUM,
    title: "Trim operating costs",
    impact: `A 5% cut saves about ${money(saving)} a year`,
    worth: saving,
    why: `Operating costs are ${percent(r.opex / r.revenue)} of revenue, and the EBITDA margin of ${percent(r.ebitdaMargin)} is below the ${percent(target.ebitdaMargin)} target.`,
    steps: [
      "List every cost line and ask what it earns back",
      "Cancel unused software, subscriptions and services",
      "Renegotiate rent, insurance and utilities",
      "Measure what marketing brings in and move money to the channels that work",
    ],
  };
}

function reduceDebt({ r, target, fmt: { money, multiple } }) {
  if (!(r.debt > 0)) return null;
  const { debtToEbitda, interestCover } = debtRatios(r);
  if (!(debtToEbitda > target.debtToEbitda || interestCover < target.interestCover)) return null;
  const repayment = r.debt * 0.1;
  const saving = repayment * r.interestRate;
  const severe = debtToEbitda > target.debtToEbitda * 1.5 || interestCover < 1.5;
  return {
    id: "reduce-debt",
    priority: severe ? URGENT : HIGH,
    title: "Reduce debt",
    impact: `Each ${money(repayment)} repaid saves about ${money(saving)} of interest a year`,
    worth: saving,
    why: `Debt is ${multiple(debtToEbitda)} EBITDA and operating profit covers interest ${multiple(interestCover)}. Targets: under ${target.debtToEbitda}× and over ${target.interestCover}×.`,
    steps: [
      "Use free cash flow and freed working capital to repay the most expensive debt first",
      `Avoid new borrowing until debt is under ${target.debtToEbitda}× EBITDA`,
      "Refinance to longer terms or lower rates when lenders allow",
    ],
  };
}

function useIdleCash({ r, fmt: { money, percent } }) {
  const buffer = (r.opex + r.cogs) / 4; // three months of costs
  if (!(r.debt > 0 && r.interestRate > 0 && r.cash > buffer) || r.currentRatio < 1) return null;
  const repayment = Math.min(r.cash - buffer, r.debt);
  const saving = repayment * r.interestRate;
  return {
    id: "idle-cash",
    priority: MEDIUM,
    title: "Put idle cash to work",
    impact: `Repaying ${money(repayment)} of debt saves about ${money(saving)} a year`,
    worth: saving,
    why: `You hold more than three months of costs in cash while paying about ${percent(r.interestRate)} interest.`,
    steps: [
      "Keep about two to three months of costs as a safety buffer",
      "Use the rest to repay debt, or to fund projects that earn more than your interest rate",
    ],
  };
}

const RULES = [
  returnToProfit,
  fixShortTermCash,
  stopCashBurn,
  limitPayouts,
  turnProfitIntoCash,
  collectFaster,
  carryLessStock,
  extendSupplierTerms,
  improveGrossMargin,
  trimOperatingCosts,
  reduceDebt,
  useIdleCash,
];

/** Runs every rule and ranks the results by urgency, then by what each is worth. */
export function buildActions(r, target, fmt) {
  return RULES.map((rule) => rule({ r, target, fmt }))
    .filter(Boolean)
    .sort((a, b) => b.priority - a.priority || b.worth - a.worth);
}

export const totalCashFreed = (actions) => actions.reduce((sum, a) => sum + (a.cashFreed ?? 0), 0);
