import { extractCredit } from "./extract";
import type { CreditStore } from "./store";
import type { BuiltInCreditType } from "./types";

/**
 * Twitch events the plugin credits **by itself**, with no event to set up in Firebot.
 *
 * Firebot reports bits spent on Power-ups, and upgrades to a paid sub, as events of their own rather
 * than as `cheer` / `sub`, and the ready-made setup has only ever attached Register Event to those
 * two. Listening here also covers everyone who has already imported the setup.
 */
export const AUTO_EVENTS: ReadonlyMap<string, BuiltInCreditType> = new Map([
  ["bits-powerup-message-effect", "cheer"],
  ["bits-powerup-celebration", "cheer"],
  ["bits-powerup-gigantified-emote", "cheer"],
  ["power-up-redemption", "cheer"],
  ["prime-sub-upgraded", "sub"],
  ["gift-sub-upgraded", "sub"],
]);

/** The part of Firebot's `TriggeredEvent` read here. */
export interface TriggeredEventLike {
  source: { id: string };
  event: { id: string };
  meta: Record<string, unknown>;
}

/** The credit type the plugin gives this event by itself, if it is one of {@link AUTO_EVENTS}. */
export function autoCreditType(
  sourceId: string | undefined,
  eventId: string | undefined,
): BuiltInCreditType | undefined {
  return sourceId === "twitch" && eventId !== undefined ? AUTO_EVENTS.get(eventId) : undefined;
}

/** Credit an event Firebot just reported, when it is one the plugin handles by itself. */
export function creditTriggeredEvent(
  store: CreditStore,
  { source, event, meta }: TriggeredEventLike,
  streamerId: string | undefined,
): void {
  const type = autoCreditType(source.id, event.id);
  if (!type) {
    return;
  }
  let data = meta;
  if (event.id === "power-up-redemption") {
    // Streamers redeem their own custom Power-ups for free, but the event still shows the price.
    if (streamerId && meta.userId === streamerId) {
      return;
    }
    data = { ...meta, bits: meta.powerUpCost };
  }
  const credit = extractCredit(type, data);
  if (credit) {
    store.addCredit(credit);
  }
}
