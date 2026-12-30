// Builds the input form, and reads and writes everything the user can change.
import { INCOME_FIELDS, BALANCE_GROUPS, FIELD_IDS, NUMBER_IDS } from "../data/fields.js";
import { INDUSTRIES } from "../data/industries.js";
import { CURRENCIES, DEFAULT_CURRENCY } from "../data/currencies.js";
import { byId, setHtml, setText } from "./dom.js";

const hint = (text) => (text ? `<small>${text}</small>` : "");
const input = (id, label) => `<input id="${id}" inputmode="numeric" autocomplete="off" aria-label="${label}">`;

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

/** Keeps only what a whole number can contain: a leading minus, digits and thousands commas. */
export const integerText = (text) => (/^\D*[-−]/.test(text) ? "-" : "") + text.replace(/[^\d,]/g, "");

/** Drops the decimals first, so that 1,234.56 becomes 1,234 and not 123,456. */
export const wholePart = (text) => integerText(text.replace(/\.\d*/g, ""));

/** Removes anything that is not part of a whole number as it is entered, keeping the cursor in place. */
export function keepInteger(element, inputType) {
  // A typed "." is just ignored: cutting there would delete the digits after the cursor.
  const clean = ["insertFromPaste", "insertFromDrop"].includes(inputType) ? wholePart : integerText;
  const text = element.value;
  if (clean(text) === text) return;
  const cursor = clean(text.slice(0, element.selectionStart)).length;
  element.value = clean(text);
  element.setSelectionRange(cursor, cursor);
}

/** Reads a whole number. Commas are ignored; NaN means there are no digits. */
const parse = (text) => parseInt(text.replaceAll(",", ""), 10);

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

/** Adds thousands separators, and flags a lone minus or comma. */
export function tidyAmount(element) {
  const text = element.value.trim();
  const value = parse(text);
  const readable = Number.isFinite(value);
  element.setAttribute("aria-invalid", text !== "" && !readable);
  if (readable) {
    const { locale } = CURRENCIES[byId("cur").value] ?? CURRENCIES[DEFAULT_CURRENCY];
    element.value = value.toLocaleString(locale);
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
    else if (NUMBER_IDS.includes(el.id)) el.value = wholePart(String(state[el.id]));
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
