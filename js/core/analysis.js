// Turns the raw inputs into every figure the rest of the app uses.
// Pure: no page access and no formatting.

const DAYS_IN_YEAR = 365;

/** Division that gives NaN, shown as a dash, when there is nothing to divide by. */
export const ratio = (a, b) => (b ? a / b : NaN);

/**
 * @param values  numbers keyed by field id (see data/fields.js)
 * @param compare whether last year's balance sheet is available
 */
export function analyze(values, compare) {
  const { rev: revenue, cogs, opex, da: depreciation, intr: interest, tax } = values;
  const { cash, ar: receivables, inv: inventory, oca: otherCurrentAssets } = values;
  const { fa: fixedAssets, ola: otherLongTermAssets } = values;
  const { ap: payables, ocl: otherCurrentLiabilities, std: shortTermDebt } = values;
  const { ltd: longTermDebt, oll: otherLongTermLiabilities } = values;

  // Income statement
  const grossProfit = revenue - cogs;
  const grossMargin = ratio(grossProfit, revenue);
  const ebitda = grossProfit - opex;
  const ebit = ebitda - depreciation;
  const pretaxProfit = ebit - interest;
  const netProfit = pretaxProfit - tax;

  // Balance sheet
  const currentAssets = cash + receivables + inventory + otherCurrentAssets;
  const currentLiabilities = payables + otherCurrentLiabilities + shortTermDebt;
  const totalAssets = currentAssets + fixedAssets + otherLongTermAssets;
  const debt = shortTermDebt + longTermDebt;
  const equity = totalAssets - (currentLiabilities + longTermDebt + otherLongTermLiabilities);

  // Cash cycle
  const revenuePerDay = revenue / DAYS_IN_YEAR;
  const cogsPerDay = cogs / DAYS_IN_YEAR;
  const dso = ratio(receivables, revenuePerDay);
  const dio = ratio(inventory, cogsPerDay);
  const dpo = ratio(payables, cogsPerDay);

  const averageDebt = compare && values.p_debt > 0 ? (debt + values.p_debt) / 2 : debt;

  return {
    revenue,
    cogs,
    opex,
    depreciation,
    interest,
    tax,
    cash,
    inventory,
    grossProfit,
    grossMargin,
    ebitda,
    ebitdaMargin: ratio(ebitda, revenue),
    ebit,
    netProfit,
    netMargin: ratio(netProfit, revenue),
    currentAssets,
    currentLiabilities,
    workingCapital: currentAssets - currentLiabilities,
    currentRatio: ratio(currentAssets, currentLiabilities),
    quickRatio: ratio(cash + receivables, currentLiabilities),
    totalAssets,
    debt,
    equity,
    revenuePerDay,
    cogsPerDay,
    dso,
    dio,
    dpo,
    cashCycle: (dio || 0) + (dso || 0) - (dpo || 0),
    cashInCycle: receivables + inventory - payables,
    breakEvenRevenue: grossMargin > 0 ? (opex + depreciation + interest) / grossMargin : NaN,
    interestRate: debt > 0 ? interest / averageDebt : 0,
    taxRate: pretaxProfit > 0 ? tax / pretaxProfit : 0,
    cashFlow: compare ? deriveCashFlow(values, { netProfit, depreciation, debt, equity }) : null,
  };
}

/** Builds the cash flow statement from the change between two balance sheets. */
function deriveCashFlow(values, { netProfit, depreciation, debt, equity }) {
  const increase = (id) => values[id] - values[`p_${id}`];

  // Growth in assets uses cash; growth in liabilities provides it.
  const receivables = -increase("ar");
  const inventory = -increase("inv");
  const otherAssets = -increase("oca");
  const payables = increase("ap");
  const otherLiabilities = increase("ocl");
  const workingCapital = receivables + inventory + otherAssets + payables + otherLiabilities;
  const provisions = increase("oll");

  const operating = netProfit + depreciation + workingCapital + provisions;
  const capex = increase("fa") + depreciation;
  const free = operating - capex;
  const otherInvesting = -increase("ola");
  const debtChange = debt - values.p_debt;

  const openingEquity =
    values.p_cash + values.p_ar + values.p_inv + values.p_oca + values.p_fa + values.p_ola -
    (values.p_ap + values.p_ocl + values.p_debt + values.p_oll);
  // Any change in equity that profit does not explain came from, or went to, the owners.
  const owners = equity - openingEquity - netProfit;

  return {
    receivables,
    inventory,
    otherAssets,
    payables,
    otherLiabilities,
    workingCapital,
    provisions,
    operating,
    capex,
    free,
    otherInvesting,
    debtChange,
    owners,
    netChange: free + otherInvesting + debtChange + owners,
    openingCash: values.p_cash,
    openingEquity,
  };
}
