"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { astar, bfs, COLS, GOAL, ROWS, START } from "@/lib/search";

const at = (x: number, y: number) => y * COLS + x;
const firstWalls = () => {
  const w = new Set<number>();
  for (let y = 2; y < 10; y++) w.add(at(8, y));
  for (let x = 5; x < 8; x++) w.add(at(x, 2));
  for (let y = 0; y < 7; y++) w.add(at(15, y));
  for (let y = 4; y < 11; y++) w.add(at(19, y));
  return w;
};

export function Pathfinder() {
  const [walls, setWalls] = useState<ReadonlySet<number>>(firstWalls);
  const [method, setMethod] = useState<"astar" | "bfs">("astar");
  const [step, setStep] = useState<number | null>(null); // null = show the finished search
  const paint = useRef<boolean | null>(null);
  const results = useMemo(() => ({ astar: astar(walls), bfs: bfs(walls) }), [walls]);
  const { order, path } = results[method];

  useEffect(() => {
    if (step === null) return;
    if (step >= order.length) return setStep(null);
    const t = setTimeout(() => setStep(step + 2), 24);
    return () => clearTimeout(t);
  }, [step, order]);

  const visited = new Set(step === null ? order : order.slice(0, step));
  const route = new Set(step === null ? path : []);

  const cellAt = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const v = el instanceof HTMLElement ? el.dataset.cell : undefined;
    return v === undefined ? null : Number(v);
  };
  const draw = (cell: number | null) => {
    if (cell === null || cell === START || cell === GOAL || paint.current === null) return;
    if (walls.has(cell) === paint.current) return;
    const next = new Set(walls);
    if (paint.current) next.add(cell);
    else next.delete(cell);
    setWalls(next);
    setStep(null);
  };
  const shuffle = () => {
    const next = new Set<number>();
    for (let c = 0; c < COLS * ROWS; c++) if (c !== START && c !== GOAL && Math.random() < 0.27) next.add(c);
    setWalls(next);
    setStep(null);
  };

  return (
    <div>
      <div
        role="img"
        aria-label={path.length ? `Grid with a path of ${path.length - 1} steps from start to goal` : "Grid with no open path from start to goal"}
        className="grid cursor-crosshair touch-pan-y gap-px select-none"
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
        onPointerDown={(e) => {
          const c = cellAt(e);
          if (c === null) return;
          paint.current = !walls.has(c);
          draw(c);
        }}
        onPointerMove={(e) => draw(cellAt(e))}
        onPointerUp={() => (paint.current = null)}
        onPointerLeave={() => (paint.current = null)}
        onPointerCancel={() => (paint.current = null)}
      >
        {Array.from({ length: COLS * ROWS }, (_, c) => (
          <div
            key={c}
            data-cell={c}
            className={`aspect-square rounded-[2px] ${
              c === START || c === GOAL ? "bg-text"
              : walls.has(c) ? "bg-edge"
              : route.has(c) ? "bg-rose"
              : visited.has(c) ? "bg-[#4a2632]"
              : "bg-[#1b181a]"
            }`}
          />
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Choice value={method} onChange={(m) => { setMethod(m); setStep(0); }} options={[["astar", "A*"], ["bfs", "Breadth-first"]]} label="Algorithm" />
        <button className="btn" onClick={() => setStep(0)}>Replay</button>
        <button className="btn" onClick={shuffle}>Random walls</button>
      </div>
      <p className="mt-4 text-soft" aria-live="polite">
        {path.length
          ? `Shortest path: ${path.length - 1} steps. A* looked at ${results.astar.order.length} cells, breadth-first at ${results.bfs.order.length}.`
          : "The walls block every route. Drag over a wall to erase it."}
      </p>
    </div>
  );
}

export function Choice<T extends string>(props: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <div role="group" aria-label={props.label} className="flex w-fit flex-wrap gap-1 rounded-md border border-line p-0.5">
      {props.options.map(([v, text]) => (
        <button
          key={v}
          aria-pressed={v === props.value}
          onClick={() => props.onChange(v)}
          className={`min-h-10 rounded px-3 transition-colors ${v === props.value ? "bg-text text-black" : "hover:text-rose"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
