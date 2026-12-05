import {describe,it,expect} from "vitest";
import {clientBriefings,applicationDescriptions} from "./clientBriefings";
import {scenarios} from "./scenarios";

describe("client ticket presentation",()=>{
  it("provides distinct incident, requirements, constraints and objectives for each live workflow",()=>{
    expect(Object.keys(clientBriefings).sort()).toEqual(Object.keys(scenarios).sort());
    for(const [id,brief] of Object.entries(clientBriefings)){
      const lines=[brief.briefing,...brief.requirements,...brief.constraints,...brief.objectives];
      expect(lines.every(line=>line.trim().length>0)).toBe(true);
      expect(new Set(lines.map(line=>line.trim().toLowerCase())).size).toBe(lines.length);
      for(const tool of scenarios[id].tools)expect(applicationDescriptions[tool]).toBeTruthy();
    }
  });
});
