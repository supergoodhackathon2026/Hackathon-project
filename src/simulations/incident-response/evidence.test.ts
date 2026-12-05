import { describe, expect, it } from "vitest";
import { applyEvidenceAction as apply, evidenceIntegrity, filterRecords, initialEvidenceState, snapshot, validateEvidenceState } from "./evidence";
import { demoEvidence as records } from "./fixture";
describe("fictional evidence state", () => {
  const id = records[0].id;
  it("requires collection before preservation, rejects unknown IDs", () => {
    const state = initialEvidenceState();
    expect(apply(records, state, { type: "preserve", id })).toBe(state);
    expect(apply(records, state, { type: "collect", id: "missing" })).toBe(state);
  });
  it("allows correction before preservation, retains immutable preserved snapshots", () => {
    const empty = initialEvidenceState();
    const collected = apply(records, empty, { type: "collect", id });
    expect(empty.collected).toEqual([]);
    expect(apply(records, collected, { type: "remove", id })).toEqual(empty);
    const preserved = apply(records, collected, { type: "preserve", id });
    expect(apply(records, preserved, { type: "remove", id })).toBe(preserved);
    expect(apply(records, preserved, { type: "preserve", id })).toBe(preserved);
    expect(apply(records, preserved, { type: "collect", id })).toBe(preserved);
    expect(evidenceIntegrity(records, preserved, id)).toBe("intact");
    expect(evidenceIntegrity([{ ...records[0], detail: "changed" }], preserved, id)).toBe("changed");
    expect(evidenceIntegrity([], preserved, id)).toBe("missing source");
  });
  it("validates serialized state and rejects forged snapshots and duplicate IDs", () => {
    const state = apply(records, apply(records, initialEvidenceState(), { type: "collect", id }), { type: "preserve", id });
    expect(validateEvidenceState(JSON.parse(JSON.stringify(state)), records)).toBe(true);
    expect(validateEvidenceState({ ...state, collected: [id, id] }, records)).toBe(false);
    expect(validateEvidenceState({ ...state, preserved: [{ id, snapshot: "forged" }] }, records)).toBe(false);
    expect(validateEvidenceState({ ...state, collected: [] }, records)).toBe(false);
    expect(validateEvidenceState({ collected: ["missing"], preserved: [] }, records)).toBe(false);
  });
  it("searches file metadata and log fields without case sensitivity, sorts deterministically", () => {
    expect(filterRecords(records, "log", "STAFF-17 archive", "").map(r => r.id)).toEqual(["demo-log-2"]);
    expect(filterRecords(records, "file", "340 b", "").map(r => r.id)).toEqual(["demo-file-1"]);
    expect(filterRecords(records, "file", "", "").map(r => r.id)).toEqual(["demo-file-2", "demo-file-1"]);
    expect(filterRecords(records, "log", "", "unknown")).toEqual([]);
    expect(filterRecords([], "file", "", "")).toEqual([]);
    expect(snapshot({ ...records[0], metadata: { device: "WS-17", account: "staff-17" } })).toBe(snapshot(records[0]));
  });
});
