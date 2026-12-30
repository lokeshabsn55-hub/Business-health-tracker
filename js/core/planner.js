// What-if planner: applies a set of changes to this year's figures.
import { ratio } from "./analysis.js";

/**
 * @param plan dso, dio and dpo are target days, or null to keep today's figure.
 *             price, opexCut and growth are fractions, so 0.05 means 5%.
 */
export function planScenario(r, { dso, dio, dpo, price, opexCut, growth }) {
  const newDso = (dso ?? r.dso) || 0;
  const newDio = (dio ?? r.dio) || 0;
  const newDpo = (dpo ?? r.dpo) || 0;

  const cashInCycle = newDso * r.revenuePerDay + newDio * r.cogsPerDay - newDpo * r.cogsPerDay;
  const extraPretaxProfit = r.revenue * price + r.opex * opexCut;
  const netProfit = r.netProfit + extraPretaxProfit * (1 - r.taxRate);

  return {
    cashCycle: newDio + newDso - newDpo,
    cashInCycle,
    cashFreed: r.cashInCycle - cashInCycle,
    extraPretaxProfit,
    netProfit,
    netMargin: ratio(netProfit, r.revenue * (1 + price)),
    cashForGrowth: cashInCycle * (1 + price) * growth,
  };
}
