import { AUTO_EVENTS, autoCreditType, creditTriggeredEvent } from "./auto-events";
import { CreditStore } from "./store";

const STREAMER_ID = "1";

function fire(
  store: CreditStore,
  eventId: string,
  meta: Record<string, unknown>,
  sourceId = "twitch",
) {
  creditTriggeredEvent(
    store,
    { source: { id: sourceId }, event: { id: eventId }, meta },
    STREAMER_ID,
  );
}

const viewer = { username: "orbitalgun_", userId: "42", userDisplayName: "OrbitalGun_" };

describe("events the plugin credits by itself", () => {
  // The reported stream: a 69-bit cheer, then a 50-bit Gigantify and a 40-bit Celebration.
  it("adds Power-up bits to the viewer's cheers", () => {
    const store = new CreditStore();
    store.addCredit({ type: "cheer", username: "orbitalgun_", amount: 69 });

    fire(store, "bits-powerup-gigantified-emote", { ...viewer, bits: 50, emoteName: "bupO" });
    fire(store, "bits-powerup-celebration", { ...viewer, bits: 40 });

    expect(store.snapshot()).toEqual([{ type: "cheer", username: "orbitalgun_", amount: 159 }]);
  });

  it("credits a message effect's bits", () => {
    const store = new CreditStore();
    fire(store, "bits-powerup-message-effect", { ...viewer, bits: 30 });
    expect(store.snapshot()).toEqual([{ type: "cheer", username: "orbitalgun_", amount: 30 }]);
  });

  it("credits a custom Power-up's price, which Firebot calls powerUpCost", () => {
    const store = new CreditStore();
    fire(store, "power-up-redemption", { ...viewer, powerUpCost: 200 });
    expect(store.snapshot()).toEqual([{ type: "cheer", username: "orbitalgun_", amount: 200 }]);
  });

  it("ignores the streamer's own custom Power-up: Twitch doesn't charge them", () => {
    const store = new CreditStore();
    fire(store, "power-up-redemption", { username: "me", userId: STREAMER_ID, powerUpCost: 200 });
    expect(store.snapshot()).toEqual([]);
  });

  it.each(["prime-sub-upgraded", "gift-sub-upgraded"])("credits %s as a sub", (eventId) => {
    const store = new CreditStore();
    fire(store, eventId, { ...viewer, gifterUsername: "SomeoneElse", subPlan: "1000" });
    expect(store.snapshot()).toEqual([{ type: "sub", username: "orbitalgun_" }]);
  });

  it.each(["cheer", "sub", "subs-gifted", "community-subs-gifted", "bits-badge-unlocked"])(
    "leaves %s alone (the setup credits it, or it isn't a purchase)",
    (eventId) => {
      const store = new CreditStore();
      fire(store, eventId, { ...viewer, bits: 10 });
      expect(store.snapshot()).toEqual([]);
    },
  );

  it("only listens to Twitch's events, not same-named ones from elsewhere", () => {
    const store = new CreditStore();
    fire(store, "bits-powerup-celebration", { ...viewer, bits: 40 }, "other-plugin");
    expect(store.snapshot()).toEqual([]);
    expect(autoCreditType("other-plugin", "bits-powerup-celebration")).toBeUndefined();
  });

  it("doesn't trip over names every object has", () => {
    expect(autoCreditType("twitch", "constructor")).toBeUndefined();
    expect(AUTO_EVENTS.size).toBe(6);
  });
});
