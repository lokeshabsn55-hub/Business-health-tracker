import { CATEGORIES, statusOf } from "../../core/metrics.js";
import { setHtml } from "../dom.js";

export function renderRatios({ metrics, reference }) {
  const groups = CATEGORIES.map((name) => ({ name, rows: metrics.filter((m) => m.category === name).map(metricRow) }))
    .filter((group) => group.rows.length)
    .concat({ name: "For reference", rows: reference.map(referenceRow) });

  setHtml(
    "ratios",
    `<thead><tr><th scope="col">Measure</th><th scope="col" class="number">Yours</th><th scope="col" class="number">Target</th><th scope="col">Status</th></tr></thead>` +
      groups
        .map(({ name, rows }) => `<tbody><tr class="group"><th colspan="4" scope="rowgroup">${name}</th></tr>${rows.join("")}</tbody>`)
        .join(""),
  );
}

const row = (label, meaning, value, target, status) =>
  `<tr><th scope="row">${label}<small>${meaning}</small></th><td class="number">${value}</td><td class="number">${target}</td><td class="status status-${status}">${status}</td></tr>`;

const metricRow = (m) => row(m.label, m.meaning, m.format(m.value), `${m.sign} ${m.format(m.target)}`, statusOf(m.score));
const referenceRow = (f) => row(f.label, f.meaning, f.text, "", "");
