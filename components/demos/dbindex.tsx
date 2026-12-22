"use client";

import { useMemo, useState } from "react";

const ROWS = 50_000;

/** Orders stored in arrival order, plus an index sorted by order number. */
function build() {
  const table = Array.from({ length: ROWS }, (_, i) => ((i * 7919 + 13) % ROWS) + 1);
  const index = table.map((order, row) => ({ order, row })).sort((a, b) => a.order - b.order);
  return { table, index };
}

export function DbIndex() {
  const { table, index } = useMemo(build, []);
  const [text, setText] = useState("31415");
  const wanted = Number(text);
  const valid = Number.isInteger(wanted) && wanted >= 1 && wanted <= ROWS;

  const { scanned, steps } = useMemo(() => {
    let scanned = 0;
    while (scanned < ROWS && table[scanned++] !== wanted);
    const steps: { lo: number; hi: number }[] = [];
    for (let lo = 0, hi = ROWS - 1; lo <= hi; ) {
      steps.push({ lo, hi });
      const mid = (lo + hi) >> 1;
      if (index[mid].order === wanted) break;
      if (index[mid].order < wanted) lo = mid + 1;
      else hi = mid - 1;
    }
    return { scanned, steps };
  }, [table, index, wanted]);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="w-44">
          <span className="mb-1 block text-soft">Order, 1 to 50,000</span>
          <input className="field" inputMode="numeric" value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 5))} />
        </label>
        <button className="btn" onClick={() => setText(String(1 + Math.floor(Math.random() * ROWS)))}>Random order</button>
      </div>
      {valid ? (
        <>
          <dl className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-soft">Without an index</dt>
              <dd className="text-3xl font-medium tabular-nums">{scanned.toLocaleString("en-IN")} <span className="text-lg text-soft">rows read</span></dd>
              <div className="mt-2 h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-edge transition-all duration-300" style={{ width: `${(scanned / ROWS) * 100}%` }} /></div>
            </div>
            <div>
              <dt className="text-soft">With a sorted index</dt>
              <dd className="text-3xl font-medium text-rose tabular-nums">{steps.length} <span className="text-lg text-soft">entries checked, then 1 row</span></dd>
            </div>
          </dl>
          <p className="mt-6 text-soft">Each check halves the part of the index left to search:</p>
          <div className="mt-3 space-y-1" aria-hidden="true">
            {steps.map((s, i) => (
              <div key={i} className="h-1.5 rounded-full bg-[#1b181a]">
                <div className="h-1.5 min-w-1 rounded-full bg-rose transition-all duration-300" style={{ marginLeft: `min(${(s.lo / ROWS) * 100}%, calc(100% - 4px))`, width: `${((s.hi - s.lo + 1) / ROWS) * 100}%` }} />
              </div>
            ))}
          </div>
          <p className="mt-4 text-soft">Real databases usually use a B-tree, which splits into many parts at each step instead of two.</p>
        </>
      ) : (
        <p className="mt-6 text-straw">Enter a whole number from 1 to 50,000.</p>
      )}
    </div>
  );
}
