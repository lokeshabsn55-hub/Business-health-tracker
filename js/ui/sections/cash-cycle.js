import { setHtml, setText } from "../dom.js";

export function renderCashCycle({ results: r, fmt }) {
  if (!(r.revenue > 0 && r.cogs > 0)) {
    setText("cycle-lead", "Enter revenue and cost of goods sold to see the cycle.");
    setHtml("cycle", "");
    return;
  }
  const paidOn = r.dio + r.dso;
  setText(
    "cycle-lead",
    `You pay suppliers on day ${Math.round(r.dpo)}, sell on day ${Math.round(r.dio)} and get paid on day ${Math.round(paidOn)}. ` +
      `Each day cut from DSO frees about ${fmt.money(r.revenuePerDay)}; each day cut from DIO, or added to DPO, frees about ${fmt.money(r.cogsPerDay)}.`,
  );

  const lanes = [
    { label: "Stock on the shelf", term: "DIO", start: 0, length: r.dio },
    { label: "Waiting for customers", term: "DSO", start: r.dio, length: r.dso },
    { label: "Supplier credit", term: "DPO", start: 0, length: r.dpo },
    r.cashCycle >= 0
      ? { label: "Your cash tied up", start: r.dpo, length: r.cashCycle, result: true }
      : { label: "Suppliers fund you", start: paidOn, length: -r.cashCycle, result: true },
  ];
  const longest = Math.max(paidOn, r.dpo, 1);
  const position = (value) => `${Math.max(0, (value / longest) * 100)}%`;
  const lane = ({ label, term, start, length, result }) =>
    `<li${result ? ' class="result"' : ""}><span>${label}${term ? ` <small>${term}</small>` : ""}</span>` +
    `<span class="lane"><i style="left:${position(start)};width:${position(length)}"></i></span><b>${fmt.days(length)}</b></li>`;
  setHtml("cycle", lanes.map(lane).join(""));
}
