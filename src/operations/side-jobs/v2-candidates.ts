import {basicConnectivityV2} from "./v2-basic-connectivity";
import {networkOutageV2} from "./v2-network-outage";
import {appDependencyV2} from "./v2-app-dependency";
import type {SideJob} from "./types";

/** Scenario v2 definitions. Only the explicit version-aware resolver may select these. */
export const proposedScenarioVersion=2 as const;
export const proposedSideVariants:ReadonlyMap<string,SideJob>=new Map([
 [basicConnectivityV2.id,basicConnectivityV2],
 [networkOutageV2.id,networkOutageV2],
 [appDependencyV2.id,appDependencyV2]
]);
