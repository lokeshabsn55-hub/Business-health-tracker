// Waterfall from last year's cash to this year's: each bar starts where the last ended.
import { setHtml } from "../dom.js";

export function renderCashBridge({ results: r, fmt }) {
  const flow = r.cashFlow;
  if (!flow) {
    setHtml("bridge", `<li class="hint">Tick “Compare with last year” and enter last year’s balance sheet to see where the cash went.</li>`);
    return;
  }
  const steps = [
    ["Net profit", r.netProfit],
    ["Depreciation added back", r.depreciation],
    [flow.workingCapital < 0 ? "Tied up in working capital" : "Released from working capital", flow.workingCapital],
    ["Long-term provisions", flow.provisions],
    ["Capex", -flow.capex],
    ["Other long-term assets", flow.otherInvesting],
    [flow.debtChange < 0 ? "Debt repaid" : "New borrowing", flow.debtChange],
    [flow.owners < 0 ? "Paid to owners" : "Money from owners", flow.owners],
  ].filter(([, amount]) => Math.round(amount) !== 0);

  let running = flow.openingCash;
  const bars = [{ label: "Cash at start", from: 0, to: running, balance: true }];
  for (const [label, amount] of steps) {
    bars.push({ label, from: running, to: running + amount });
    running += amount;
  }
  bars.push({ label: "Cash at end", from: 0, to: r.cash, balance: true });

  const ends = bars.flatMap((bar) => [bar.from, bar.to]);
  const low = Math.min(0, ...ends);
  const span = Math.max(0, ...ends) - low || 1;
  const position = (value) => ((value - low) / span) * 100;

  const row = ({ label, from, to, balance }) => {
    const kind = balance ? "balance" : to >= from ? "in" : "out";
    const left = position(Math.min(from, to));
    const width = position(Math.max(from, to)) - left;
    const amount = balance ? fmt.money(to) : fmt.change(to - from);
    return `<li class="${kind}"><span>${label}</span><span class="lane" style="--zero:${position(0)}%"><i style="left:${left}%;width:${width}%"></i></span><b>${amount}</b></li>`;
  };
  setHtml("bridge", bars.map(row).join(""));
}
