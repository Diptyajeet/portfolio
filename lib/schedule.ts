export type Process = { name: string; arrival: number; burst: number };
export type Slice = { name: string; start: number; end: number };
export type Policy = "fcfs" | "sjf" | "rr";
export const QUANTUM = 2;

/** Runs the processes on one CPU. `waiting` is the average time spent ready but not running. */
export function schedule(processes: Process[], policy: Policy) {
  const left = new Map(processes.map((p) => [p.name, p.burst]));
  const pending = [...processes].sort((a, b) => a.arrival - b.arrival);
  const ready: Process[] = [];
  const slices: Slice[] = [];
  let time = 0;
  let waiting = 0;
  const admit = () => {
    while (pending.length && pending[0].arrival <= time) ready.push(pending.shift()!);
  };

  admit();
  while (ready.length || pending.length) {
    if (!ready.length) {
      time = pending[0].arrival;
      admit();
    }
    if (policy === "sjf") ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
    const p = ready.shift()!;
    const run = policy === "rr" ? Math.min(QUANTUM, left.get(p.name)!) : left.get(p.name)!;
    const last = slices[slices.length - 1];
    if (last?.name === p.name && last.end === time) last.end += run;
    else slices.push({ name: p.name, start: time, end: time + run });
    time += run;
    left.set(p.name, left.get(p.name)! - run);
    admit(); // new arrivals queue ahead of the process that just ran
    if (left.get(p.name)! > 0) ready.push(p);
    else waiting += time - p.arrival - p.burst;
  }
  return { slices, total: time, waiting: waiting / processes.length };
}
