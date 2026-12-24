import assert from 'node:assert/strict';
import test from 'node:test';
import { createLoader } from './support/loadTs.mjs';

const { placeLineLabel } = createLoader()('src/components/ui/lineLabel.ts');
const size = { width: 74, height: 16 };
const area = { left: 0, top: 0, width: 300, height: 152 };
/** Points from left to right, each with its value written above it, as on the chart. */
const place = (heights, lineY) => {
  const graph = heights.map((y, i) => ({ x: 22 + (256 * i) / (heights.length - 1), y }));
  const taken = graph.map(({ x, y }) => ({ left: x - 23, top: y - 23, width: 46, height: 15 }));
  return { ...placeLineLabel({ lineY, size, area, graph, taken }), graph, taken };
};
const isClear = ({ left, top, graph, taken }) => {
  const overlaps = (x, y, w, h) => x < left + size.width && x + w > left && y < top + size.height && y + h > top;
  const steps = graph.slice(1).flatMap((end, i) => Array.from({ length: 50 }, (_, n) => [graph[i].x + ((end.x - graph[i].x) * n) / 49, graph[i].y + ((end.y - graph[i].y) * n) / 49]));
  return !steps.some(([x, y]) => overlaps(x, y, 0.1, 0.1)) && !taken.some((box) => overlaps(box.left, box.top, box.width, box.height));
};

test('the name of the target sits on the line, at the right end', () => {
  const label = place([40, 50, 45], 110);
  assert.deepEqual([label.left, label.top, label.isOnLine], [226, 102, true]);
});

test('it moves along the line to stay clear of the graph and its values', () => {
  const label = place([30, 40, 90], 100);
  assert.ok(label.isOnLine && label.left < 226);
  assert.ok(isClear(label));
});

test('it goes beside the line when the graph follows the line', () => {
  const label = place([88, 92, 90], 90);
  assert.equal(label.isOnLine, false);
  assert.ok(isClear(label));
});

test('it stays inside the chart, also for a target at the edge', () => {
  for (const lineY of [2, 22, 90, 144, 151]) {
    for (const heights of [[40, 50], [140, 30, 90, 60], [22, 22, 22], [144, 143, 144]]) {
      const { left, top, isOnLine } = place(heights, lineY);
      assert.ok(left >= 0 && left + size.width <= area.width, `${lineY} ${heights}`);
      assert.ok(isOnLine || (top >= 0 && top + size.height <= area.height), `${lineY} ${heights}`);
    }
  }
});
