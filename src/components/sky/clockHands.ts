/** Where a hand of this length ends, measured from the centre of the clock. `turn` is 0 at twelve o'clock and 1 after a full round. */
function handTip(turn: number, length: number): readonly [x: number, y: number] {
  const angle = turn * 2 * Math.PI;
  return [Math.sin(angle) * length, -Math.cos(angle) * length];
}

/** How far each hand has turned at the device's local time, 0 to 1. The hour hand moves on between the hours. */
export function getHandTurns(time: Date): { hour: number; minute: number } {
  const minute = time.getMinutes() / 60;
  return { hour: ((time.getHours() % 12) + minute) / 12, minute };
}

/** Both hands as one line that bends at the centre of the clock. */
export function clockHandsPath(time: Date, cx: number, cy: number, hourLength: number, minuteLength: number): string {
  const { hour, minute } = getHandTurns(time);
  const point = ([x, y]: readonly [number, number]) => `${(cx + x).toFixed(2)} ${(cy + y).toFixed(2)}`;
  return `M${point(handTip(minute, minuteLength))}L${cx} ${cy}L${point(handTip(hour, hourLength))}`;
}
