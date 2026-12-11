import { CreditStore } from "./store";

describe("CreditStore", () => {
  it("starts empty", () => {
    expect(new CreditStore().snapshot()).toEqual([]);
  });

  it("records an added credit", () => {
    const store = new CreditStore();
    store.addCredit({ type: "follow", username: "Alice" });
    expect(store.snapshot()).toEqual([{ type: "follow", username: "Alice" }]);
  });

  it("dedupes by type + case-insensitive username, keeping first-seen casing", () => {
    const store = new CreditStore();
    store.addCredit({ type: "follow", username: "Alice" });
    store.addCredit({ type: "follow", username: "alice" });
    expect(store.snapshot()).toEqual([{ type: "follow", username: "Alice" }]);
  });

  it("keeps credits of different types for the same user separate", () => {
    const store = new CreditStore();
    store.addCredit({ type: "follow", username: "alice" });
    store.addCredit({ type: "sub", username: "alice" });
    expect(store.snapshot()).toHaveLength(2);
  });

  it("accumulates amounts for repeat credits of the same type + user", () => {
    const store = new CreditStore();
    store.addCredit({ type: "cheer", username: "bob", amount: 100 });
    store.addCredit({ type: "cheer", username: "bob", amount: 50 });
    expect(store.snapshot()).toEqual([{ type: "cheer", username: "bob", amount: 150 }]);
  });

  it("clear() empties the store", () => {
    const store = new CreditStore();
    store.addCredit({ type: "raid", username: "carol", amount: 12 });
    store.clear();
    expect(store.snapshot()).toEqual([]);
  });

  it("snapshot returns a copy that does not mutate the store", () => {
    const store = new CreditStore();
    store.addCredit({ type: "follow", username: "alice" });
    const snap = store.snapshot();
    snap.push({ type: "follow", username: "intruder" });
    expect(store.snapshot()).toHaveLength(1);
  });

  it("leaves out names on the never-thank list, whatever their case", () => {
    const store = new CreditStore();
    store.setNeverThank(new Set(["sery_bot"]));
    store.addCredit({ type: "mod", username: "Sery_Bot" });
    store.addCredit({ type: "mod", username: "alice" });
    expect(store.snapshot()).toEqual([{ type: "mod", username: "alice" }]);
  });

  it("applies a changed list to people already collected", () => {
    const store = new CreditStore();
    store.addCredit({ type: "mod", username: "StreamElements" });
    store.setNeverThank(new Set(["streamelements"]));
    expect(store.snapshot()).toEqual([]);
    store.setNeverThank(new Set());
    expect(store.snapshot()).toEqual([{ type: "mod", username: "StreamElements" }]);
  });

  it("sums repeat tips to the cent and keeps a shared money format", () => {
    const store = new CreditStore();
    store.addCredit({ type: "tip", username: "a", amount: 0.1, moneyFormat: "$#" });
    store.addCredit({ type: "tip", username: "A", amount: 0.2, moneyFormat: "$#" });
    expect(store.snapshot()).toEqual([
      { type: "tip", username: "a", amount: 0.3, moneyFormat: "$#" },
    ]);
  });

  it("drops the money format once one person's tips mix currencies", () => {
    const store = new CreditStore();
    store.addCredit({ type: "tip", username: "a", amount: 5, moneyFormat: "$#" });
    store.addCredit({ type: "tip", username: "a", amount: 5, moneyFormat: "€#" });
    store.addCredit({ type: "tip", username: "a", amount: 5, moneyFormat: "$#" });
    expect(store.snapshot()).toEqual([{ type: "tip", username: "a", amount: 15 }]);
  });

  it("logs each credit, a name it will leave out, and a clear — one line each", () => {
    const lines: string[] = [];
    const store = new CreditStore((line) => lines.push(line));
    store.setNeverThank(new Set(["nightbot"]));
    store.addCredit({ type: "tip", username: "Skittle", amount: 5, moneyFormat: "$#" });
    store.addCredit({ type: "tip", username: "skittle", amount: 2.5, moneyFormat: "$#" });
    store.addCredit({ type: "follow", username: "alice" });
    store.addCredit({ type: "mod", username: "Nightbot" });
    store.clear();
    expect(lines).toEqual([
      "credited tip: Skittle $5.00",
      "credited tip: skittle $2.50 (total $7.50)",
      "credited follow: alice",
      "left out mod: Nightbot (on Never Thank These People)",
      "cleared 3 credits",
    ]);
  });
});
