// Turns numbers into display text. Anything that is not a finite number shows as a dash.
const EMPTY = "—";
const MINUS = "−";

/** Adds a proper minus sign, unless the amount has rounded away to zero. */
const signed = (value, text) => (value < 0 && /[1-9]/.test(text) ? MINUS : "") + text;

export const percent = (value) =>
  Number.isFinite(value) ? signed(value, `${Math.abs(value * 100).toFixed(1)}%`) : EMPTY;

export const wholePercent = (value) =>
  Number.isFinite(value) ? signed(value, `${Math.abs(Math.round(value * 100))}%`) : EMPTY;

export const multiple = (value) =>
  Number.isFinite(value) ? signed(value, `${Math.abs(value).toFixed(2)}×`) : EMPTY;

export const days = (value) =>
  Number.isFinite(value) ? signed(value, `${Math.abs(Math.round(value))} days`) : EMPTY;

/** Everything needed to display figures in one currency. */
export function createFormatter({ symbol, locale }) {
  const money = (value) =>
    Number.isFinite(value)
      ? signed(value, symbol + Math.abs(Math.round(value)).toLocaleString(locale))
      : EMPTY;
  const change = (value) => (value > 0 ? "+" : "") + money(value);
  return { money, change, percent, wholePercent, multiple, days };
}
