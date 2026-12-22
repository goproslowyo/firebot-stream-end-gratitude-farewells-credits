import type { EffectType } from "@crowbartools/firebot-types";
import type { GiftCheck } from "../credits/gift-check";
import type { CreditStore } from "../credits/store";
import { type Log, noLog } from "../log";
import type { CreditsServer } from "../server/server";
import { buildClearCreditsEffect } from "./clear-credits";
import { buildGenerateCreditsEffect } from "./generate-credits";
import { buildRegisterEventEffect } from "./register-event";
import { buildRegisterManualEffect } from "./register-manual";

/**
 * Every credits effect, bound to the shared credit store and server. Handed to Firebot through the
 * plugin's `registers.effects`, which registers them on load and unregisters them on unload.
 */
export function buildEffects(
  store: CreditStore,
  server: CreditsServer,
  log: Log = noLog,
  giftCheck?: GiftCheck,
  // biome-ignore lint/suspicious/noExplicitAny: mirrors Firebot's own `registers.effects` element type.
): EffectType<any>[] {
  return [
    buildRegisterEventEffect(store, log),
    buildRegisterManualEffect(store, log),
    buildGenerateCreditsEffect(store, server, log, giftCheck),
    buildClearCreditsEffect(store, giftCheck),
  ];
}
