interface Point {
  x: number;
  y: number;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface LineLabelOptions {
  /** Height of the straight line the label belongs to. */
  lineY: number;
  size: Pick<Box, 'width' | 'height'>;
  /** Where the label may be. */
  area: Box;
  /** The graph, drawn from point to point. */
  graph: readonly Point[];
  /** Text that is already there. */
  taken: readonly Box[];
}

export interface LineLabel {
  left: number;
  top: number;
  /** Whether the line runs through the label, rather than past it. */
  isOnLine: boolean;
}

/** Room between the label and anything else. */
const GAP = 4;
const STEP = 4;

/** The empty height between two ranges. Negative when they overlap. */
const getGap = (top: number, bottom: number, otherTop: number, otherBottom: number) => Math.max(otherTop - bottom, top - otherBottom);

/** How close the graph comes to a box, looking only at the part above or below it. */
function getGraphGap(box: Box, graph: readonly Point[]): number {
  const left = box.left - GAP;
  const right = box.left + box.width + GAP;
  const gaps = graph.slice(1).flatMap((end, index) => {
    const start = graph[index];
    if (end.x < left || start.x > right) return [];
    const heightAt = (x: number) => (end.x === start.x ? end.y : start.y + ((end.y - start.y) * (x - start.x)) / (end.x - start.x));
    const from = heightAt(Math.max(left, start.x));
    const to = heightAt(Math.min(right, end.x));
    return [getGap(box.top, box.top + box.height, Math.min(from, to), Math.max(from, to))];
  });
  return Math.min(Infinity, ...gaps);
}

function getTextGap(box: Box, taken: readonly Box[]): number {
  const beside = taken.filter(({ left, width }) => left < box.left + box.width + GAP && left + width > box.left - GAP);
  return Math.min(Infinity, ...beside.map(({ top, height }) => getGap(box.top, box.top + box.height, top, top + height)));
}

/**
 * Finds a clear place for the name of a line: on the line and as far right as possible, else just below or above it.
 * On a full chart it takes the place with the most room.
 */
export function placeLineLabel({ lineY, size, area, graph, taken }: LineLabelOptions): LineLabel {
  const tops = [lineY - size.height / 2, lineY + 2, lineY - size.height - 2];
  let best: LineLabel = { left: area.left, top: tops[0], isOnLine: true };
  let bestGap = -Infinity;
  for (const [index, top] of tops.entries()) {
    if (top < area.top || top + size.height > area.top + area.height) continue;
    for (let left = area.left + area.width - size.width; left >= area.left; left -= STEP) {
      const box = { left, top, ...size };
      const gap = Math.min(getGraphGap(box, graph), getTextGap(box, taken));
      if (gap >= GAP) return { left, top, isOnLine: index === 0 };
      if (gap > bestGap) {
        best = { left, top, isOnLine: index === 0 };
        bestGap = gap;
      }
    }
  }
  return best;
}
