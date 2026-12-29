// Every study the app offers, in order.
import { circles } from "./assemblies/circles/study.ts";
import { gears, halfPath, strainWave } from "./assemblies/actuator/reducer/studies.ts";
import type { Study } from "./workspace/study.ts";

export const studies: readonly Study[] = [circles, gears, strainWave, halfPath];
