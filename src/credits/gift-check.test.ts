import { GiftCheck, type SubscriptionLike, giftsSince } from "./gift-check";
import { CreditStore } from "./store";

const paid = (userId: string): SubscriptionLike => ({ userId, isGift: false });
const gift = (userId: string, gifterDisplayName: string): SubscriptionLike => ({
  userId,
  isGift: true,
  gifterDisplayName,
});

describe("giftsSince", () => {
  it("counts gifted subs that weren't there at the start, per gifter", () => {
    const before = [paid("1"), gift("2", "OldGifter")];
    const after = [
      paid("1"),
      gift("2", "OldGifter"), // already gifted before the stream: not this stream's thanks
      gift("3", "Skittle"),
      gift("4", "Skittle"),
      gift("5", "skittle"), // same gifter, other casing
      gift("6", "Bob"),
      paid("7"), // new paid sub: not a gift
    ];
    expect(giftsSince(before, after)).toEqual(
      new Map([
        ["Skittle", 3],
        ["Bob", 1],
      ]),
    );
  });

  // Firebot names anonymous gifters "An Anonymous Gifter"; Twitch's list says AnAnonymousGifter
  // or nothing. One name keeps them in one credit.
  it("names anonymous gifts the way Firebot's events do", () => {
    const after = [gift("1", "AnAnonymousGifter"), { userId: "2", isGift: true }];
    expect(giftsSince([], after)).toEqual(new Map([["An Anonymous Gifter", 2]]));
  });
});

describe("GiftCheck", () => {
  function setup(lists: SubscriptionLike[][]) {
    const lines: string[] = [];
    const log = (line: string) => lines.push(line);
    const store = new CreditStore();
    let call = 0;
    const fetchSubs = jest.fn(async () => {
      const list = lists[Math.min(call, lists.length - 1)];
      call += 1;
      if (list === undefined) {
        throw new Error("Twitch said no");
      }
      return list;
    });
    return { store, lines, log, fetchSubs, check: new GiftCheck(fetchSubs, log) };
  }

  // The Gift 'Em All case: Firebot fired no gift event at all, but the subs exist.
  it("credits gifts that no Firebot event reported", async () => {
    const { store, check } = setup([
      [paid("1")],
      [paid("1"), gift("2", "Skittle"), gift("3", "Skittle")],
    ]);
    check.begin();
    await check.addMissedGifts(store);
    expect(store.snapshot()).toEqual([{ type: "gift-sub", username: "Skittle", amount: 2 }]);
  });

  it("adds only what the events missed, never double-counting", async () => {
    const { store, check, lines } = setup([
      [],
      [gift("1", "Skittle"), gift("2", "Skittle"), gift("3", "Skittle"), gift("4", "Bob")],
    ]);
    check.begin();
    store.addCredit({ type: "gift-sub", username: "skittle", amount: 1 });
    store.addCredit({ type: "gift-sub", username: "Bob", amount: 5 });
    await check.addMissedGifts(store);
    expect(store.snapshot()).toEqual([
      { type: "gift-sub", username: "skittle", amount: 3 },
      { type: "gift-sub", username: "Bob", amount: 5 },
    ]);
    expect(lines).toContain(
      "gift check: Skittle gifted 3 subs this stream, events caught 1, adding 2",
    );
  });

  // Firebot's own getSubscriptions() swallows errors and returns []; a failed start list must not
  // turn every existing gifted sub into "new this stream".
  it("does nothing when the start-of-stream list couldn't be fetched", async () => {
    const { store, check, lines } = setup([
      undefined as unknown as SubscriptionLike[],
      [gift("1", "X")],
    ]);
    check.begin();
    await check.addMissedGifts(store);
    expect(store.snapshot()).toEqual([]);
    expect(lines.some((line) => line.startsWith("gift check: skipped"))).toBe(true);
  });

  it("does nothing when the end-of-stream list couldn't be fetched", async () => {
    const { store, check } = setup([[], undefined as unknown as SubscriptionLike[]]);
    check.begin();
    await check.addMissedGifts(store);
    expect(store.snapshot()).toEqual([]);
  });

  it("does nothing without a start-of-stream list", async () => {
    const { store, check, fetchSubs } = setup([[gift("1", "X")]]);
    await check.addMissedGifts(store);
    expect(store.snapshot()).toEqual([]);
    expect(fetchSubs).not.toHaveBeenCalled();
  });

  it("gives up after the time limit so the credits still roll", async () => {
    const lines: string[] = [];
    const store = new CreditStore();
    let call = 0;
    const check = new GiftCheck(
      () => (call++ === 0 ? Promise.resolve([]) : new Promise<SubscriptionLike[]>(() => {})),
      (line) => lines.push(line),
      20,
    );
    check.begin();
    await check.addMissedGifts(store);
    expect(store.snapshot()).toEqual([]);
    expect(lines.some((line) => line.includes("took too long"))).toBe(true);
  });
});
