import type { ComponentType } from "react";
import type { CalendarDay } from "../data/calendar";
import CucumberOracle from "./oracle/CucumberOracle";
import PickleShuffle from "./pickleShuffle/PickleShuffle";

export const PUZZLE_ID = "pickle-shuffle";

export interface MiniAppProps {
  item: CalendarDay;
}

interface MiniAppDefinition {
  id: string;
  Component: ComponentType<MiniAppProps>;
}

const miniApps: Record<
  string,
  MiniAppDefinition
> = {
  [PUZZLE_ID]: {
    id: PUZZLE_ID,
    Component: PickleShuffle,
  },
  "cucumber-oracle": {
    id: "cucumber-oracle",
    Component: CucumberOracle,
  },
};

export function getMiniApp(
  appId: string | undefined,
): MiniAppDefinition | undefined {
  if (!appId) return undefined;

  return miniApps[appId];
}