import { BANDS } from "../../core/score.js";
import { statusOf } from "../../core/metrics.js";
import { byId, setHtml, setText } from "../dom.js";

export function renderSummary({ score, actions, keyFigures, isEmpty }) {
  byId("results").classList.toggle("is-empty", isEmpty);
  byId("scale").hidden = !score;
  setText("verdict", score?.verdict ?? (isEmpty ? "Enter your numbers" : "Add revenue to get a score"));
  setText("verdict-detail", describe(score, actions));
  setHtml("scale", score ? scale(score) : "");
  setHtml("categories", score ? score.categories.map(category).join("") : "");
  setHtml("key-figures", keyFigures.map(keyFigure).join(""));
}

function describe(score, actions) {
  if (!score) return "Start with revenue and costs, then add your balance sheet. Results appear here as you type.";
  const first = actions[0] ? `First priority: ${actions[0].title.toLowerCase()}.` : "No red flags.";
  return `Strongest: ${score.strongest.toLowerCase()}. Weakest: ${score.weakest.toLowerCase()}. ${first}`;
}

function scale({ total }) {
  const bands = BANDS.map((band, i) => {
    const end = BANDS[i + 1]?.from ?? 100;
    const here = total >= band.from && (total < end || end === 100);
    return `<li style="flex-grow:${end - band.from}"${here ? ' class="here"' : ""}><span>${band.name}</span></li>`;
  });
  return `<p class="marker" style="--at:${total}"><span><strong>${total}</strong> out of 100</span></p><ol>${bands.join("")}</ol>`;
}

function category({ name, score }) {
  const status = statusOf(score);
  const points = Math.round(score * 100);
  return `<li><span>${name}</span><span class="track"><i class="fill-${status}" style="width:${points}%"></i></span><b>${points}</b><span class="status status-${status}">${status}</span></li>`;
}

const keyFigure = ({ label, text, note, value }) =>
  `<div><dt>${label}</dt><dd class="amount${value < 0 ? " negative" : ""}">${text}</dd><dd>${note}</dd></div>`;
