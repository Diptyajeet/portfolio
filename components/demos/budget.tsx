"use client";

import { useState } from "react";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function BudgetAdvisor() {
  const [budget, setBudget] = useState(12000);
  const [spent, setSpent] = useState({ Food: 5200, Travel: 2400, Study: 1800, Leisure: 3400 });
  const rows = Object.entries(spent) as [keyof typeof spent, number][];
  const total = rows.reduce((sum, [, v]) => sum + v, 0);
  const [top, most] = rows.reduce((a, b) => (b[1] > a[1] ? b : a));
  const over = total - budget;
  const used = Math.round((total / budget) * 100);

  const advice =
    over > 0
      ? `You are ${rupees(over)} over budget. ${most >= over ? `Spending ${rupees(over)} less on ${top.toLowerCase()} would bring you back.` : `${top} is your largest cost, but you will need to cut more than one category.`}`
      : used >= 85
        ? `You have used ${used}% of your budget, with ${rupees(-over)} left. ${top} is your largest cost.`
        : `You are within budget, with ${rupees(-over)} left.`;

  return (
    <div>
      <p className="mb-4 text-soft">A small browser version of the budget advisor. Move the sliders.</p>
      <Row label="Budget" value={budget} max={30000} min={1000} onChange={setBudget} />
      <div className="my-3 border-t border-line" />
      {rows.map(([k, v]) => <Row key={k} label={k} value={v} max={12000} min={0} onChange={(n) => setSpent({ ...spent, [k]: n })} />)}
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-line">
        <div className={`h-2 transition-all duration-300 ${over > 0 ? "bg-rose" : "bg-straw"}`} style={{ width: `${Math.min(used, 100)}%` }} />
      </div>
      <p className="mt-3">Spent {rupees(total)} of {rupees(budget)}.</p>
      <p className={over > 0 ? "text-rose" : "text-soft"} aria-live="polite">{advice}</p>
    </div>
  );
}

function Row(p: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-4">
      <span className="w-16 shrink-0">{p.label}</span>
      <input type="range" className="min-w-0 flex-1" min={p.min} max={p.max} step={100} value={p.value} onChange={(e) => p.onChange(+e.target.value)} />
      <span className="w-20 text-right tabular-nums">{rupees(p.value)}</span>
    </label>
  );
}
