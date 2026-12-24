import { CreditStore } from "../credits/store";
import { BUILT_IN_CREDIT_TYPES } from "../credits/types";
import { buildRegisterEventEffect } from "./register-event";

type Effect = ReturnType<typeof buildRegisterEventEffect>;
type TriggerEvent = Parameters<Effect["onTriggerEvent"]>[0];

function fire(
  effect: Effect,
  model: { creditType: string },
  metadata: Record<string, unknown>,
  type = "event",
) {
  const event = {
    effect: model,
    trigger: { type, metadata },
    sendDataToOverlay: jest.fn(),
    abortSignal: new AbortController().signal,
  } as unknown as TriggerEvent;
  return effect.onTriggerEvent(event);
}

describe("Register event effect (automatic)", () => {
  it("has a scripting-category effect definition with a stable id", () => {
    const effect = buildRegisterEventEffect(new CreditStore());
    expect(effect.definition.id).toBe("stream-end-credits:register-event");
    expect(effect.definition.categories).toContain("scripting");
  });

  it("builds the credit-type dropdown statically (no Angular controller / ng-repeat)", () => {
    const effect = buildRegisterEventEffect(new CreditStore());
    for (const type of BUILT_IN_CREDIT_TYPES) {
      expect(effect.optionsTemplate).toContain(`<option value="${type}">`);
    }
    expect(effect.optionsTemplate).not.toContain("ng-repeat");
    expect(effect.optionsController).toBeUndefined();
  });

  it("adds a credit derived from the attached event's eventData", async () => {
    const store = new CreditStore();
    const effect = buildRegisterEventEffect(store);

    await fire(effect, { creditType: "cheer" }, { eventData: { username: "erin", bits: 250 } });

    expect(store.snapshot()).toEqual([{ type: "cheer", username: "erin", amount: 250 }]);
  });

  it("falls back to trigger.metadata.username when eventData omits it", async () => {
    const store = new CreditStore();
    const effect = buildRegisterEventEffect(store);

    await fire(effect, { creditType: "follow" }, { username: "alice", eventData: {} });

    expect(store.snapshot()).toEqual([{ type: "follow", username: "alice" }]);
  });

  it("adds nothing when no username can be attributed", async () => {
    const store = new CreditStore();
    const effect = buildRegisterEventEffect(store);

    await fire(effect, { creditType: "follow" }, {});

    expect(store.snapshot()).toEqual([]);
  });

  describe("on an event the plugin already credits by itself", () => {
    const metadata = {
      event: { id: "bits-powerup-celebration" },
      eventSource: { id: "twitch" },
      eventData: { username: "erin", bits: 40 },
    };

    it("doesn't count the same bits twice", async () => {
      const store = new CreditStore();
      await fire(buildRegisterEventEffect(store), { creditType: "cheer" }, metadata);
      expect(store.snapshot()).toEqual([]);
    });

    it("still credits a Test run, which the plugin doesn't hear about", async () => {
      const store = new CreditStore();
      await fire(buildRegisterEventEffect(store), { creditType: "cheer" }, metadata, "manual");
      expect(store.snapshot()).toEqual([{ type: "cheer", username: "erin", amount: 40 }]);
    });

    it("still credits a different credit type", async () => {
      const store = new CreditStore();
      await fire(buildRegisterEventEffect(store), { creditType: "vip" }, metadata);
      expect(store.snapshot()).toEqual([{ type: "vip", username: "erin" }]);
    });
  });

  // Shaped like a real StreamElements tip: Firebot puts the streamer's login in `username`.
  it("credits a tip to the tipper, never to the streamer Firebot fills in", async () => {
    const store = new CreditStore();
    const effect = buildRegisterEventEffect(store);
    const tip = {
      username: "the_streamer",
      from: "Skittle",
      donationAmount: 25,
      formattedDonationAmount: "$25",
      donationMessage: "gg",
    };

    await fire(effect, { creditType: "tip" }, { username: "the_streamer", eventData: tip });

    expect(store.snapshot()).toEqual([
      { type: "tip", username: "Skittle", amount: 25, moneyFormat: "$#" },
    ]);
  });

  it("logs which fields the event had when it can't find a name, without their values", async () => {
    const lines: string[] = [];
    const effect = buildRegisterEventEffect(new CreditStore(), (line) => lines.push(line));

    await fire(effect, { creditType: "tip" }, { eventData: { donationAmount: 5, secret: "x" } });

    expect(lines).toEqual([
      "Register Event (tip): no name found in the event, nothing credited (event fields: donationAmount, secret)",
    ]);
  });
});
