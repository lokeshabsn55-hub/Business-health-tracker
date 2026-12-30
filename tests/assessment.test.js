import test from "node:test";
import assert from "node:assert/strict";
import { assess } from "../js/core/assessment.js";
import { planScenario } from "../js/core/planner.js";
import { EXAMPLES } from "../js/data/examples.js";
import { FIELD_IDS } from "../js/data/fields.js";
import { integerText, wholePart } from "../js/ui/form.js";

const assessExample = (key, changes = {}) =>
  assess({ values: EXAMPLES[key].values, industry: EXAMPLES[key].industry, currency: "USD", compare: true, ...changes });

const blank = Object.fromEntries(FIELD_IDS.map((id) => [id, 0]));

test("every example fills in exactly the fields on the form", () => {
  for (const { values } of Object.values(EXAMPLES))
    assert.deepEqual(Object.keys(values).sort(), [...FIELD_IDS].sort());
});

test("the coffee roaster gets its known results", () => {
  const { score, results, actions } = assessExample("coffee");
  assert.equal(score.total, 82);
  assert.equal(score.verdict, "Healthy");
  assert.equal(results.netProfit, 592500);
  assert.equal(results.cashFlow.free, 72500);
  assert.equal(actions[0].id, "profit-to-cash");
});

test("the cash flow statement explains the whole change in cash", () => {
  for (const [key, { values }] of Object.entries(EXAMPLES)) {
    const { cashFlow } = assessExample(key).results;
    assert.ok(Math.abs(values.p_cash + cashFlow.netChange - values.cash) < 1e-6, key);
  }
});

test("without last year there is no cash flow, but there is still a score", () => {
  const { results, score } = assessExample("coffee", { compare: false });
  assert.equal(results.cashFlow, null);
  assert.ok(score.total > 0);
});

test("a blank form is empty and unscored", () => {
  const { isEmpty, score, report } = assess({ values: blank, compare: true, industry: "general", currency: "USD" });
  assert.equal(isEmpty, true);
  assert.equal(score, null);
  assert.doesNotMatch(report, /NaN|Infinity|undefined/);
});

test("an unchanged plan changes nothing", () => {
  const { results } = assessExample("coffee");
  const plan = planScenario(results, { dso: null, dio: null, dpo: null, price: 0, opexCut: 0, growth: 0 });
  assert.equal(plan.netProfit, results.netProfit);
  assert.equal(plan.cashCycle, results.cashCycle);
  assert.ok(Math.abs(plan.cashFreed) < 1e-6);
});

test("number boxes keep whole numbers only", () => {
  const typed = { abc: "", "12a3": "123", "12.": "12", "-5": "-5", "5-": "5", "--5": "-5", "1,234": "1,234", "1e5": "15" };
  for (const [text, expected] of Object.entries(typed)) assert.equal(integerText(text), expected, text);

  const pasted = { "$1,234.56": "1,234", "-2.5": "-2", "−300": "-300", "10 000": "10000", hello: "", 10950000: "10950000" };
  for (const [text, expected] of Object.entries(pasted)) assert.equal(wholePart(text), expected, text);
});
