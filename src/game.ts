import job from "./access-case.json";
export { job };
export const money = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
export type Action =
  | { type: "start" | "retry" }
  | { type: "answer"; id: string; value: string }
  | { type: "pin"; id: string; pinned: boolean }
  | { type: "hint"; index: number }
  | { type: "submit"; attempt: number };
export type Transaction = { id: string; label: string; amount: number };
export type State = {
  career: "Intern";
  balance: number;
  reputation: number;
  completed: string[];
  status: "available" | "active" | "result";
  attempt: number;
  hints: number;
  answers: Record<string, string>;
  pins: string[];
  ledger: Transaction[];
  result: ReturnType<typeof evaluate> | null;
};
export function initial(): State {
  return {
    career: "Intern",
    balance: 1000,
    reputation: 0,
    completed: [],
    status: "available",
    attempt: 0,
    hints: 0,
    answers: {},
    pins: [],
    ledger: [{ id: "opening", label: "Starting balance", amount: 1000 }],
    result: null,
  };
}
export function evaluate(answers: State["answers"], pins: string[]) {
  const points = job.questions.reduce(
    (sum, q) => sum + (answers[q.id] === q.answer ? q.points : 0),
    0,
  );
  const score =
    points +
    job.citations.filter((id) => pins.includes(id)).length * job.citationPoints;
  const tier = job.tiers.find((t) => score >= t.minimum)!;
  const rate =
    tier.name === "Failed"
      ? -job.failureRate
      : tier.name === "Partial"
        ? job.partialRate
        : score / 100;
  return {
    score,
    tier: tier.name,
    delta: Math.round(job.maxReward * rate),
    reputation: tier.reputation,
  };
}
export function transition(s: State, a: Action): State {
  if (!a || typeof a !== "object" || s.balance <= 0) return s;
  if (a.type === "start" && s.status === "available")
    return { ...s, status: "active", attempt: 1 };
  if (
    a.type === "retry" &&
    s.status === "result" &&
    s.result?.tier === "Failed"
  )
    return { ...s, status: "active", attempt: s.attempt + 1, result: null };
  if (s.status !== "active") return s;
  switch (a.type) {
    case "answer": {
      const q = job.questions.find((q) => q.id === a.id);
      if (!q?.options.includes(a.value) || s.answers[q.id] === a.value)
        return s;
      return { ...s, answers: { ...s.answers, [q.id]: a.value } };
    }
    case "pin": {
      if (
        typeof a.pinned !== "boolean" ||
        !job.records.some((r) => r.id === a.id) ||
        s.pins.includes(a.id) === a.pinned ||
        (a.pinned && s.pins.length >= 2)
      )
        return s;
      return {
        ...s,
        pins: a.pinned ? [...s.pins, a.id] : s.pins.filter((id) => id !== a.id),
      };
    }
    case "hint": {
      const hint = job.hints[a.index];
      if (s.hints !== a.index || !hint || hint.price > s.balance) return s;
      const entry = {
        id: job.id + "/hint/" + a.index,
        label: "Hint " + (a.index + 1),
        amount: -hint.price,
      };
      return {
        ...s,
        balance: s.balance + entry.amount,
        hints: s.hints + 1,
        ledger: [...s.ledger, entry],
      };
    }
    case "submit": {
      if (
        s.attempt !== a.attempt ||
        !job.questions.every((q) => q.options.includes(s.answers[q.id])) ||
        s.pins.length !== 2
      )
        return s;
      const result = evaluate(s.answers, s.pins);
      const amount = Math.max(-s.balance, result.delta);
      const entry = {
        id: job.id + "/attempt/" + s.attempt,
        label: result.tier + " report",
        amount,
      };
      return {
        ...s,
        status: "result",
        balance: s.balance + amount,
        ledger: [...s.ledger, entry],
        result: { ...result, delta: amount },
        reputation: Math.max(
          0,
          Math.min(100, s.reputation + result.reputation),
        ),
        completed:
          result.tier === "Failed" ? s.completed : [...s.completed, job.id],
      };
    }
    default:
      return s;
  }
}
