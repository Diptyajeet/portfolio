"use client";

import { useState } from "react";
import { QUANTUM, schedule, type Policy, type Process } from "@/lib/schedule";
import { Choice } from "./pathfinder";

const COLOURS: Record<string, string> = { A: "#ea7f9c", B: "#e2c383", C: "#8fc1cf", D: "#f4f0f1" };
const POLICIES: [Policy, string][] = [["fcfs", "First come"], ["sjf", "Shortest job"], ["rr", "Round robin"]];

export function Scheduler() {
  const [policy, setPolicy] = useState<Policy>("rr");
  const [processes, setProcesses] = useState<Process[]>([
    { name: "A", arrival: 0, burst: 7 },
    { name: "B", arrival: 1, burst: 3 },
    { name: "C", arrival: 2, burst: 5 },
    { name: "D", arrival: 3, burst: 2 },
  ]);
  const { slices, total } = schedule(processes, policy);

  return (
    <div>
      <Choice value={policy} onChange={setPolicy} options={POLICIES} label="Scheduling policy" />
      <div className="mt-5 flex h-14 gap-px" role="img" aria-label={`Order of work: ${slices.map((s) => `${s.name} from ${s.start} to ${s.end}`).join(", ")}`}>
        {slices.map((s) => (
          <div key={s.start} className="flex min-w-0 items-center justify-center rounded-[3px] font-medium text-black transition-all duration-300" style={{ flex: `${s.end - s.start} 1 0`, background: COLOURS[s.name] }}>
            {s.name}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-soft"><span>0</span><span>{total} ms</span></div>
      <div className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
        {processes.map((p) => (
          <label key={p.name} className="flex min-h-11 min-w-0 items-center gap-2">
            <span className="w-28 shrink-0">{p.name} <span className="text-soft">arrives at {p.arrival}</span></span>
            <input type="range" min={1} max={12} value={p.burst} className="w-0 min-w-0 flex-1" aria-label={`Process ${p.name} burst time`}
              onChange={(e) => setProcesses(processes.map((q) => (q.name === p.name ? { ...q, burst: +e.target.value } : q)))} />
            <span className="w-14 text-right tabular-nums">{p.burst} ms</span>
          </label>
        ))}
      </div>
      <p className="mt-4 text-soft">
        Average wait: {POLICIES.map(([id, name]) => `${name.toLowerCase()} ${schedule(processes, id).waiting.toFixed(1)} ms`).join(", ")}. Round robin switches every {QUANTUM} ms.
      </p>
    </div>
  );
}
