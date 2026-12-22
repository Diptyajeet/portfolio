import type { ComponentType } from "react";
import { BudgetAdvisor } from "./budget";
import { DbIndex } from "./dbindex";
import { Pathfinder } from "./pathfinder";
import { Scheduler } from "./scheduler";

// To add a demo: write the component, list it here, and name it in DEMOS in lib/content.ts.
const components: Record<string, ComponentType> = {
  pathfinder: Pathfinder,
  scheduler: Scheduler,
  dbindex: DbIndex,
  budget: BudgetAdvisor,
};

export function Demo({ id }: { id: string }) {
  const Component = components[id];
  return Component ? <Component /> : null;
}
