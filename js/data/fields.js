// The input form, described as data. Each id is both the input's DOM id and the
// key used in saved data, so renaming one loses what users have stored.

export const INCOME_FIELDS = [
  { id: "rev", label: "Revenue", hint: "Net sales after discounts and sales taxes" },
  { id: "cogs", label: "Cost of goods sold", hint: "Materials, production labour, inbound freight" },
  { id: "opex", label: "Operating expenses", hint: "Salaries, rent, marketing, admin. Leave out depreciation" },
  { id: "da", label: "Depreciation & amortization" },
  { id: "intr", label: "Interest expense" },
  { id: "tax", label: "Income tax" },
];

// `current` is this year's input and `previous` last year's. Last year's debt is
// entered as one total, so the two debt rows have no `previous`.
export const BALANCE_GROUPS = [
  {
    title: "What you own",
    rows: [
      { label: "Cash & bank", current: "cash", previous: "p_cash" },
      { label: "Receivables", hint: "Owed to you by customers", current: "ar", previous: "p_ar" },
      { label: "Inventory", hint: "Raw materials and finished stock", current: "inv", previous: "p_inv" },
      { label: "Other current assets", hint: "Prepaid expenses and similar", current: "oca", previous: "p_oca" },
      { label: "Fixed assets, net", hint: "Equipment and buildings after depreciation", current: "fa", previous: "p_fa" },
      { label: "Other long-term assets", hint: "Brands, goodwill, investments", current: "ola", previous: "p_ola" },
    ],
  },
  {
    title: "What you owe",
    rows: [
      { label: "Payables", hint: "Owed by you to suppliers", current: "ap", previous: "p_ap" },
      { label: "Other current liabilities", hint: "Wages, taxes, bills due within a year", current: "ocl", previous: "p_ocl" },
      { label: "Short-term debt", hint: "Overdraft, credit line, loans due within a year", current: "std" },
      { label: "Long-term debt", current: "ltd" },
      { label: "Total debt", hint: "Short-term plus long-term", currentTotal: "debt", previous: "p_debt" },
      { label: "Other long-term liabilities", hint: "Provisions and similar", current: "oll", previous: "p_oll" },
    ],
  },
];

const balanceRows = BALANCE_GROUPS.flatMap((group) => group.rows);

export const PREVIOUS_YEAR_IDS = balanceRows.flatMap((row) => row.previous ?? []);
export const FIELD_IDS = [
  ...INCOME_FIELDS.map((field) => field.id),
  ...balanceRows.flatMap((row) => row.current ?? []),
  ...PREVIOUS_YEAR_IDS,
];

export const PLANNER_IDS = ["w_dso", "w_dio", "w_dpo", "w_price", "w_opex", "w_grow"];

/** Every box that takes a number. They all accept whole numbers only. */
export const NUMBER_IDS = [...FIELD_IDS, ...PLANNER_IDS];

/** Every control that is saved: the numbers, the industry, the currency and the comparison box. */
export const CONTROL_IDS = ["ind", "cur", "cmp", ...NUMBER_IDS];
