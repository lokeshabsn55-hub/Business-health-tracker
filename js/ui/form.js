// Builds the input form, and reads and writes everything the user can change.
import { INCOME_FIELDS, BALANCE_GROUPS, FIELD_IDS } from "../data/fields.js";
import { INDUSTRIES } from "../data/industries.js";
import { CURRENCIES, DEFAULT_CURRENCY } from "../data/currencies.js";
import { byId, setHtml, setText } from "./dom.js";

const hint = (text) => (text ? `<small>${text}</small>` : "");
const input = (id, label) => `<input id="${id}" inputmode="decimal" autocomplete="off" aria-label="${label}">`;

export function buildForm() {
  setHtml(
    "ind",
    Object.entries(INDUSTRIES)
      .map(([key, industry]) => `<option value="${key}">${industry.name}</option>`)
      .join(""),
  );
  setHtml(
    "income-rows",
    INCOME_FIELDS.map(
      (f) => `<tr><th scope="row"><label for="${f.id}">${f.label}</label>${hint(f.hint)}</th><td>${input(f.id, f.label)}</td></tr>`,
    ).join(""),
  );
  setHtml("balance-rows", BALANCE_GROUPS.map(balanceGroup).join(""));
}

function balanceGroup({ title, rows }) {
  const body = rows.map((row) => {
    const label = row.current ? `<label for="${row.current}">${row.label}</label>` : row.label;
    const current = row.current
      ? input(row.current, `${row.label}, this year`)
      : `<output id="total-${row.currentTotal}"></output>`;
    const previous = row.previous ? input(row.previous, `${row.label}, last year`) : "";
    return `<tr><th scope="row">${label}${hint(row.hint)}</th><td>${current}</td><td class="previous">${previous}</td></tr>`;
  });
  return `<tr class="group"><th colspan="3" scope="colgroup">${title}</th></tr>${body.join("")}`;
}

/** Reads what someone typed. Commas and spaces are ignored; NaN means it is not a number. */
const parse = (text) => parseFloat(text.replace(/[,\s_]/g, ""));

function readNumber(id) {
  const value = parse(byId(id).value);
  return Number.isFinite(value) ? value : 0;
}

export const readValues = () => Object.fromEntries(FIELD_IDS.map((id) => [id, readNumber(id)]));

export const readSettings = () => ({
  compare: byId("cmp").checked,
  industry: byId("ind").value,
  currency: byId("cur").value,
});

export function readPlan() {
  const targetDays = (id) => (byId(id).value.trim() === "" ? null : readNumber(id));
  return {
    dso: targetDays("w_dso"),
    dio: targetDays("w_dio"),
    dpo: targetDays("w_dpo"),
    price: readNumber("w_price") / 100,
    opexCut: readNumber("w_opex") / 100,
    growth: readNumber("w_grow") / 100,
  };
}

/** Adds thousands separators, and flags anything that cannot be read as a number. */
export function tidyAmount(element) {
  const text = element.value.trim();
  const value = parse(text);
  const readable = Number.isFinite(value);
  element.setAttribute("aria-invalid", text !== "" && !readable);
  if (readable) {
    const { locale } = CURRENCIES[byId("cur").value] ?? CURRENCIES[DEFAULT_CURRENCY];
    element.value = value.toLocaleString(locale, { maximumFractionDigits: 6 });
  }
}

export const tidyAllAmounts = () => FIELD_IDS.forEach((id) => tidyAmount(byId(id)));

const controls = () => document.querySelectorAll("input[id], select[id]");

/** Every control's value by id: the shape that is saved in the browser. */
export const readControls = () =>
  Object.fromEntries([...controls()].map((el) => [el.id, el.type === "checkbox" ? el.checked : el.value]));

export function writeControls(state) {
  for (const el of controls()) {
    if (!(el.id in state)) continue;
    if (el.type === "checkbox") el.checked = Boolean(state[el.id]);
    else el.value = state[el.id];
  }
  tidyAllAmounts();
}

/** Fills in the calculated lines of the form. */
export function renderFormTotals({ results: r, fmt }) {
  setText("total-profit", fmt.money(r.netProfit));
  setText("total-debt", fmt.money(r.debt));
  setText("total-equity", fmt.money(r.equity));
  setText("total-equity-previous", r.cashFlow ? fmt.money(r.cashFlow.openingEquity) : "");
  byId("total-profit").classList.toggle("negative", r.netProfit < 0);
  byId("total-equity").classList.toggle("negative", r.equity < 0);
  byId("balance").classList.toggle("one-year", !r.cashFlow);
}
