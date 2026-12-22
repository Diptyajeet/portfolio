export const COLS = 24;
export const ROWS = 12;
export const START = 5 * COLS + 2;
export const GOAL = 6 * COLS + 21;

export type Result = { order: number[]; path: number[] };

function neighbours(cell: number) {
  const x = cell % COLS;
  const out: number[] = [];
  if (x < COLS - 1) out.push(cell + 1);
  if (cell + COLS < COLS * ROWS) out.push(cell + COLS);
  if (x > 0) out.push(cell - 1);
  if (cell >= COLS) out.push(cell - COLS);
  return out;
}

function trace(from: Map<number, number>, order: number[]): Result {
  if (order[order.length - 1] !== GOAL) return { order, path: [] };
  const path = [GOAL];
  while (path[0] !== START) path.unshift(from.get(path[0])!);
  return { order, path };
}

/** Breadth-first search: explores in rings, using a queue. */
export function bfs(walls: ReadonlySet<number>): Result {
  const from = new Map<number, number>([[START, START]]);
  const queue = [START];
  const order: number[] = [];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    order.push(cell);
    if (cell === GOAL) break;
    for (const n of neighbours(cell)) {
      if (walls.has(n) || from.has(n)) continue;
      from.set(n, cell);
      queue.push(n);
    }
  }
  return trace(from, order);
}

type Item = { cell: number; f: number; h: number };
const before = (a: Item, b: Item) => a.f < b.f || (a.f === b.f && a.h < b.h);

/** Binary min-heap: push and pop in O(log n). */
class Heap {
  private items: Item[] = [];
  get size() { return this.items.length; }
  push(item: Item) {
    const a = this.items;
    let i = a.push(item) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!before(a[i], a[parent])) break;
      [a[i], a[parent]] = [a[parent], a[i]];
      i = parent;
    }
  }
  pop(): Item {
    const a = this.items;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1;
        const r = l + 1;
        let best = i;
        if (l < a.length && before(a[l], a[best])) best = l;
        if (r < a.length && before(a[r], a[best])) best = r;
        if (best === i) break;
        [a[i], a[best]] = [a[best], a[i]];
        i = best;
      }
    }
    return top;
  }
}

const distance = (cell: number) =>
  Math.abs((cell % COLS) - (GOAL % COLS)) + Math.abs(Math.floor(cell / COLS) - Math.floor(GOAL / COLS));

/** A*: always explores the cell with the lowest cost so far + distance left. */
export function astar(walls: ReadonlySet<number>): Result {
  const from = new Map<number, number>();
  const cost = new Map([[START, 0]]);
  const done = new Set<number>();
  const order: number[] = [];
  const heap = new Heap();
  heap.push({ cell: START, f: distance(START), h: distance(START) });
  while (heap.size) {
    const { cell } = heap.pop();
    if (done.has(cell)) continue;
    done.add(cell);
    order.push(cell);
    if (cell === GOAL) break;
    for (const n of neighbours(cell)) {
      const next = cost.get(cell)! + 1;
      if (walls.has(n) || next >= (cost.get(n) ?? Infinity)) continue;
      cost.set(n, next);
      from.set(n, cell);
      heap.push({ cell: n, f: next + distance(n), h: distance(n) });
    }
  }
  return trace(from, order);
}
