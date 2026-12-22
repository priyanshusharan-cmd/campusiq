// CampusIQ — Pure attendance maths
// No app imports, so it can be shared outside the frontend.

/** Targets are kept to hundredths of a percent, so 66.7 or 82.35 stays exact in whole numbers. */
const HUNDREDTHS = 100;

/** `margin` is how far the classes attended are above (or below) what the target requires. */
function getMargin(present: number, total: number, target: number) {
  const fullClass = 100 * HUNDREDTHS;
  const required = Math.round(target * HUNDREDTHS);
  return { fullClass, required, margin: present * fullClass - total * required };
}

/** The most further classes that can be missed while staying at or above the target. Infinity for a 0% target. */
export function calcCanMiss(present: number, total: number, target: number): number {
  const { required, margin } = getMargin(present, total, target);
  if (required <= 0) return Infinity;
  return Math.max(0, Math.floor(margin / required));
}

/** The fewest classes in a row to attend to reach the target. Infinity when it can no longer be reached. */
export function calcNeedToAttend(present: number, total: number, target: number): number {
  const { fullClass, required, margin } = getMargin(present, total, target);
  if (margin >= 0) return 0;
  if (required >= fullClass) return Infinity;
  return Math.ceil(-margin / (fullClass - required));
}
