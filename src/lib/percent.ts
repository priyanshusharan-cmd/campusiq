/** "85%". Shows one decimal when rounding would hide that the target is missed, such as 84.6% against 85%. */
export function formatPercent(percentage: number, target: number): string {
  const rounded = Math.round(percentage);
  const hidesShortfall = percentage < target && rounded >= target;
  return hidesShortfall ? `${(Math.floor(percentage * 10) / 10).toFixed(1)}%` : `${rounded}%`;
}
