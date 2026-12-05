import { afterEach, describe, expect, it, vi } from "vitest";
import {
  evaluate,
  initial,
  job,
  transition,
  type Action,
  type State,
} from "./game";
import { newCampaign, readCampaign, restore } from "./save";

function draft(correct: boolean): Action[] {
  return [
    { type: "start" },
    ...job.questions.map((q) => ({
      type: "answer" as const,
      id: q.id,
      value: correct ? q.answer : q.options.find((o) => o !== q.answer)!,
    })),
    ...(correct ? job.citations : ["A1", "A2"]).map((id) => ({
      type: "pin" as const,
      id,
      pinned: true,
    })),
  ];
}
const play = (actions: Action[]) => actions.reduce(transition, initial());
const submit = (s: State) =>
  transition(s, { type: "submit", attempt: s.attempt });
afterEach(() => vi.unstubAllGlobals());
describe("Northline investigation", () => {
  it("starts a fresh intern campaign with an opening balance", () => {
    expect(initial()).toMatchObject({
      balance: 1000,
      reputation: 0,
      career: "Intern",
      completed: [],
      status: "available",
      hints: 0,
    });
  });
  it("keeps the fixture and its authored solution consistent", () => {
    expect(new Set(job.records.map((r) => r.id)).size).toBe(job.records.length);
    for (const q of job.questions) expect(q.options).toContain(q.answer);
    for (const id of job.citations)
      expect(job.records.find((r) => r.id === id)?.detail).toContain("NX-41");
    for (const value of [
      ...job.questions.map((q) => q.answer),
      ...job.citations,
    ])
      expect(job.hints.at(-1)!.text.toLowerCase()).toContain(
        value.toLowerCase(),
      );
  });
  it("rejects incomplete reports, invalid findings and extra citations", () => {
    const active = play([{ type: "start" }]);
    expect(submit(active)).toBe(active);
    expect(
      transition(active, { type: "answer", id: "account", value: "unknown" }),
    ).toBe(active);
    const filled = play(draft(true));
    expect(transition(filled, { type: "pin", id: "A1", pinned: true })).toBe(
      filled,
    );
  });
  it("pays a perfect report once, even after save replay", () => {
    const events: Action[] = [...draft(true), { type: "submit", attempt: 1 }];
    const result = restore(
      JSON.parse(JSON.stringify({ ...newCampaign(1), events })),
    );
    expect(result).toMatchObject({
      balance: 1400,
      reputation: 8,
      completed: [job.id],
      result: { score: 100, tier: "Exceptional" },
    });
    expect(submit(result)).toBe(result);
    expect(transition(result, { type: "retry" })).toBe(result);
  });
  it("scores conclusions, supporting evidence and impact independently", () => {
    const correct = play(draft(true)).answers;
    expect(evaluate(correct, [])).toMatchObject({
      score: 70,
      tier: "Partial",
      delta: 140,
    });
    expect(evaluate(correct, ["A3"])).toMatchObject({
      score: 85,
      tier: "Successful",
      delta: 340,
    });
    expect(
      evaluate({ ...correct, action: "Delete" }, ["A3", "F2"]),
    ).toMatchObject({ score: 90, tier: "Successful" });
  });
  it("charges each ordered hint once and allows free review after reload", () => {
    const events: Action[] = [{ type: "start" }];
    for (const [index, h] of job.hints.entries()) {
      const before = play(events);
      const purchase: Action = { type: "hint", index };
      events.push(purchase);
      const after = play(events);
      expect(after.balance).toBe(before.balance - h.price);
      expect(transition(after, purchase)).toBe(after);
    }
    expect(restore({ ...newCampaign(1), events })).toMatchObject({
      hints: 4,
      status: "active",
      balance: 770,
      completed: [],
    });
  });
  it("rejects out-of-order and unaffordable hints; exact zero is terminal", () => {
    const s = play([{ type: "start" }]);
    const poor = { ...s, balance: 24 };
    expect(transition(poor, { type: "hint", index: 0 })).toBe(poor);
    expect(transition(s, { type: "hint", index: 1 })).toBe(s);
    expect(
      transition({ ...s, balance: 25 }, { type: "hint", index: 0 }).balance,
    ).toBe(0);
  });
  it("caps failed settlements at available funds, persists bankruptcy and allows a fresh campaign", () => {
    const events = draft(false);
    for (let attempt = 1; attempt <= 9; attempt++) {
      if (attempt > 1) events.push({ type: "retry" });
      events.push({ type: "submit", attempt });
    }
    const terminal = restore({ ...newCampaign(1), events });
    expect(terminal).toMatchObject({
      balance: 0,
      completed: [],
      result: { tier: "Failed", score: 0, delta: -40 },
    });
    expect(terminal.ledger.reduce((sum, e) => sum + e.amount, 0)).toBe(0);
    expect(transition(terminal, { type: "retry" })).toBe(terminal);
    expect(restore(newCampaign(1))).toEqual(initial());
  });
  it("keeps failed retries distinct and rejects stale submission events", () => {
    const failed = submit(play(draft(false)));
    expect(failed.balance).toBe(880);
    const retry = transition(failed, { type: "retry" });
    expect(transition(retry, { type: "submit", attempt: 1 })).toBe(retry);
    expect(submit(retry).balance).toBe(760);
  });
  it("rejects unknown versions, corrupted saves and duplicate saved transactions", () => {
    const campaign = newCampaign(1);
    expect(() =>
      restore({ ...campaign, version: 99 } as unknown as typeof campaign),
    ).toThrow();
    expect(() =>
      restore({ ...campaign, events: [{ type: "start" }, { type: "start" }] }),
    ).toThrow();
    vi.stubGlobal("localStorage", { getItem: () => "{broken" });
    expect(readCampaign()).toMatchObject({
      campaign: null,
      warning: expect.any(String),
    });
  });
  it("handles unavailable browser storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw Error("denied");
      },
    });
    expect(readCampaign().warning).toContain("unavailable");
  });
});
