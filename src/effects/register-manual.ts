import type { EffectType } from "@crowbartools/firebot-types";
import { toAmount, toUsername } from "../credits/coerce";
import type { CreditStore } from "../credits/store";
import { type Log, noLog } from "../log";

export const REGISTER_MANUAL_EFFECT_ID = "stream-end-credits:register-manual";

interface RegisterManualModel {
  creditType: string;
  username: string;
  amount?: number | string;
}

/**
 * The manual **Register event** effect: explicit credit type, username, and
 * optional amount. The credit type may be a built-in or a user-defined **custom credit type** (any
 * label), which then renders as its own titled block.
 */
export function buildRegisterManualEffect(
  store: CreditStore,
  log: Log = noLog,
): EffectType<RegisterManualModel> {
  return {
    definition: {
      id: REGISTER_MANUAL_EFFECT_ID,
      name: "Stream Credits: Register Event (Manual)",
      description:
        "Add someone to the credits by hand: pick the type, their name, and an optional amount.",
      icon: "fad fa-user-edit",
      categories: ["scripting"],
    },
    optionsTemplate: `
      <eos-container header="Credit">
        <firebot-input model="effect.creditType" input-title="Credit Type"
          placeholder-text="follow, sub, gift-sub, cheer, tip, raid, mod, vip, or a custom label" />
        <firebot-input model="effect.username" input-title="Username" />
        <firebot-input model="effect.amount" input-title="Amount (optional)"
          placeholder-text="bits, raiders, gifted subs, …" />
      </eos-container>
    `,
    onTriggerEvent: async ({ effect }) => {
      const username = toUsername(effect.username);
      const type = typeof effect.creditType === "string" ? effect.creditType.trim() : "";
      if (!username || !type) {
        log(
          `Register Event (Manual): ${!type ? "no Credit Type" : `no Username for ${type}`}, nothing credited`,
        );
        return true;
      }
      const amount = toAmount(effect.amount);
      store.addCredit(amount === undefined ? { type, username } : { type, username, amount });
      return true;
    },
  };
}
