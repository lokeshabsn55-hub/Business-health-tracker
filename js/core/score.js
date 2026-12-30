// Rolls the metric scores up into one health score out of 100.
import { CATEGORIES } from "./metrics.js";

/** Score bands, lowest first. `from` is the lowest score in the band;
 * `name` is the short form used on the scale. */
export const BANDS = [
  { from: 0, name: "At risk", label: "At risk" },
  { from: 40, name: "Under pressure", label: "Under pressure" },
  { from: 60, name: "Stable", label: "Stable, with gaps to fix" },
  { from: 80, name: "Healthy", label: "Healthy" },
];

const average = (numbers) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

/** Returns null until there is revenue to judge the business by. */
export function buildScore(metrics, revenue) {
  const categories = CATEGORIES.map((name) => ({
    name,
    scores: metrics.filter((m) => m.category === name && m.score != null).map((m) => m.score),
  }))
    .filter(({ scores }) => scores.length)
    .map(({ name, scores }) => ({ name, score: average(scores) }));
  if (!(revenue > 0) || !categories.length) return null;

  const total = Math.round(average(categories.map((c) => c.score)) * 100);
  const ranked = [...categories].sort((a, b) => b.score - a.score);
  return {
    total,
    verdict: BANDS.findLast((band) => total >= band.from).label,
    categories,
    strongest: ranked[0].name,
    weakest: ranked.at(-1).name,
  };
}
