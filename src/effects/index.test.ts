import { CreditStore } from "../credits/store";
import { CreditsServer } from "../server/server";
import { CLEAR_CREDITS_EFFECT_ID } from "./clear-credits";
import { GENERATE_CREDITS_EFFECT_ID } from "./generate-credits";
import { buildEffects } from "./index";
import { REGISTER_EVENT_EFFECT_ID } from "./register-event";
import { REGISTER_MANUAL_EFFECT_ID } from "./register-manual";

describe("buildEffects", () => {
  it("builds the register, manual, generate, and clear effects", () => {
    const server = new CreditsServer({ info: jest.fn() });

    const ids = buildEffects(new CreditStore(), server).map((effect) => effect.definition.id);

    expect(ids).toEqual([
      REGISTER_EVENT_EFFECT_ID,
      REGISTER_MANUAL_EFFECT_ID,
      GENERATE_CREDITS_EFFECT_ID,
      CLEAR_CREDITS_EFFECT_ID,
    ]);
  });
});
