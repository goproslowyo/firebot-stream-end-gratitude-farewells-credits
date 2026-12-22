import type { EffectType } from "@crowbartools/firebot-types";
import type { GiftCheck } from "../credits/gift-check";
import type { CreditStore } from "../credits/store";
import { type Log, noLog } from "../log";
import type { CreditsServer } from "../server/server";
import { buildCreditsModel } from "../view/model";
import { type DisplayMode, renderCreditsView } from "../view/render";

export const GENERATE_CREDITS_EFFECT_ID = "stream-end-credits:generate-credits";

interface GenerateCreditsModel {
  mode?: DisplayMode;
}

/**
 * Render the current credit store to a credits-view HTML page, using the server's configured film
 * title + timing. Shared by the **Generate credits** effect and the live `/view` preview route so
 * both reflect the same store/render — the preview is never a stale snapshot.
 */
export function renderCreditsHtml(
  store: CreditStore,
  server: CreditsServer,
  mode: DisplayMode = "scroll",
): string {
  return renderCreditsView(buildCreditsModel(store.snapshot()), {
    mode,
    title: server.getFilmTitle(),
    timing: server.getTiming(),
  });
}

/**
 * The **Generate credits** effect: snapshot the store, build the data model,
 * render the credits view, publish it on the custom route, and output the **credits URL** for the
 * "Set OBS Browser Source URL" step (mirrors StaticMage's `creditsUrl`). Zero-credit blocks are
 * omitted by the model.
 */
export function buildGenerateCreditsEffect(
  store: CreditStore,
  server: CreditsServer,
  log: Log = noLog,
  giftCheck?: Pick<GiftCheck, "addMissedGifts">,
): EffectType<GenerateCreditsModel> {
  return {
    definition: {
      id: GENERATE_CREDITS_EFFECT_ID,
      name: "Stream Credits: Generate Credits",
      description:
        "Build the credits page from everyone collected so far, and output its address for your OBS browser source.",
      icon: "fad fa-scroll",
      categories: ["scripting"],
      outputs: [
        {
          label: "Credits URL",
          description:
            "Address of the credits page just built; set it as your OBS browser source URL.",
          defaultName: "creditsUrl",
        },
      ],
    },
    optionsTemplate: `
      <eos-container header="Display Mode">
        <select class="fb-select" ng-model="effect.mode">
          <option value="scroll">Scroll (vertical crawl)</option>
          <option value="slideshow">Slideshow (paged)</option>
        </select>
      </eos-container>
    `,
    onTriggerEvent: async ({ effect }) => {
      // Gifts Firebot never reported (e.g. Twitch's "Gift 'Em All"), added before the credits and
      // the Discord post read the store. Bounded by the check's own time limit.
      await giftCheck?.addMissedGifts(store);
      const html = renderCreditsHtml(store, server, effect.mode ?? "scroll");
      const id = server.publishGeneration(html);
      const { blocks } = buildCreditsModel(store.snapshot());
      const names = blocks.reduce((sum, block) => sum + block.credits.length, 0);
      log(
        `rolled the credits (${effect.mode ?? "scroll"}): ${names} name${names === 1 ? "" : "s"} in ${blocks.length} section${blocks.length === 1 ? "" : "s"}${blocks.length ? ` (${blocks.map((b) => b.type).join(", ")})` : ""}`,
      );
      return { success: true, outputs: { creditsUrl: server.generationUrl(id) } };
    },
  };
}
