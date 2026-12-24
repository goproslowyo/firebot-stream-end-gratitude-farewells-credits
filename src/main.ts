import firebot, { type Plugin } from "@crowbartools/firebot-types";
import { creditTriggeredEvent } from "./credits/auto-events";
import { GiftCheck, type SubscriptionLike } from "./credits/gift-check";
import { DEFAULT_NEVER_THANK, parseNeverThank } from "./credits/never-thank";
import { CreditStore } from "./credits/store";
import { buildEffects } from "./effects";
import { renderCreditsHtml } from "./effects/generate-credits";
import { CREDITS_EVENT_SOURCE, emitCreditsEnded } from "./events/credits-ended";
import { detectLanIp } from "./server/lan-ip";
import { CreditsServer } from "./server/server";
import { buildGratitudeSummaryVariable } from "./variables/gratitude-summary";
import { THEME_OPTION_NAMES } from "./view/themes";

/**
 * Plugin parameters surfaced in Firebot's plugin settings UI (Settings ▸ Plugins & Scripts). There is
 * no "Enabled" parameter: Firebot's own per-plugin enable/disable switch replaces the old master
 * switch.
 */
type Params = {
  webServerHost: string;
  theme: string;
  customCss: string;
  showTitle: string;
  titleTagline: string;
  scrollPxPerSecond: number;
  slideSeconds: number;
  keepRolling: boolean;
  neverThank: string;
};

const LOG_PREFIX = "[stream-end-credits]";

/** Where the theme gallery (with screenshots) lives; shown next to the Theme setting. */
const THEMES_URL =
  "https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/blob/main/THEMES.md";

/** This computer's most likely LAN address, shown beside the (blank = automatic) host setting. */
const DETECTED_LAN_IP = detectLanIp();

/**
 * One short line per event to Firebot's log (rotated daily, kept 7 days). `firebot` only exists once
 * Firebot runs the plugin, so it is looked up per call, never at module load.
 */
function pluginLog(message: string): void {
  firebot.logger.info(`${LOG_PREFIX} ${message}`);
}

/**
 * Twitch's full subscriber list. Goes to twurple directly, not Firebot's `getSubscriptions()`,
 * because that one turns any failure into an empty list, which the gift check must not mistake
 * for "no subscribers".
 */
async function fetchSubscribers(): Promise<SubscriptionLike[]> {
  const api = firebot.twitch.api;
  const streamerId = api.accounts.streamer.userId;
  if (!streamerId) {
    throw new Error("Firebot isn't logged in to your Twitch account");
  }
  const subs: Array<{ userId: string; isGift: boolean; gifterDisplayName: string | null }> =
    await api.streamerClient.subscriptions.getSubscriptionsPaginated(streamerId).getAll();
  return subs.map((sub) => ({
    userId: sub.userId,
    isGift: sub.isGift,
    gifterDisplayName: sub.gifterDisplayName,
  }));
}

/** Finds gifted subs Firebot never reported as an event (see gift-check.ts). */
const giftCheck = new GiftCheck(fetchSubscribers, pluginLog);

/** The session credit store, shared across effects/variables. Empty on load (session start). */
const creditStore = new CreditStore(pluginLog);

/**
 * Serves the credits views. `firebot` is only reachable while Firebot is running the plugin, so
 * everything that touches it is deferred into callbacks rather than run at module load (Firebot
 * also loads this file in isolation just to read the manifest and parameter schema).
 */
const creditsServer = new CreditsServer(
  { info: (message) => firebot.logger.info(message) },
  {
    onCreditsEnded: (generationId) => {
      // Wrapped so a synchronous throw is logged too, instead of failing the completion request.
      Promise.resolve()
        .then(() => emitCreditsEnded(firebot.events, { generationId }))
        .catch((error: unknown) => {
          firebot.logger.error(`${LOG_PREFIX} failed to fire Credits Ended`, error);
        });
    },
  },
);
// The static /view route renders the live store on each request (so Clear/Register show without
// a Generate). Per-generation URLs stay immutable for OBS.
creditsServer.setPreviewRenderer(() => renderCreditsHtml(creditStore, creditsServer));

/** Push the user's current parameter values into the server (on load and on every settings save). */
function applyParameters(parameters: Partial<Params>): void {
  creditsServer.setHost(parameters.webServerHost ?? "");
  creditsServer.setTheme(parameters.theme ?? "");
  creditsServer.setCustomCss(parameters.customCss ?? "");
  creditsServer.setFilmTitle({ studio: parameters.showTitle, tagline: parameters.titleTagline });
  creditsServer.setTiming({
    scrollPxPerSecond: parameters.scrollPxPerSecond,
    slideSeconds: parameters.slideSeconds,
    loop: parameters.keepRolling === true,
  });
  creditStore.setNeverThank(parseNeverThank(parameters.neverThank));
}

const plugin: Plugin<Params> = {
  manifest: {
    name: "Stream-End Gratitude, Farewells & Credits",
    description:
      "Rolling end-credits served over Firebot's web server, plus a Discord gratitude summary.",
    author: "goproslowyo",
    version: "0.8.3",
    repo: "https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits",
    // The plugin API this file is written against first shipped in Firebot 5.67.
    minimumFirebotVersion: { major: 5, minor: 67 },
    tags: ["credits", "end credits", "stream end", "outro", "gratitude", "discord", "obs"],
    icon: { type: "font-awesome", name: "fa-scroll" },
  },

  // Ordered for a first-time user: the things people actually change come first, the two
  // "leave it alone" settings last. Names are unchanged, so saved settings carry over.
  parametersSchema: [
    {
      name: "theme",
      type: "enum",
      title: "Theme",
      options: [...THEME_OPTION_NAMES],
      default: "Classic Film",
      description:
        "The look of your credits. Pick '🎲 Random / Shuffle' for a different look every time.",
      tip: `See every theme with pictures at ${THEMES_URL} — your choice is used the next time the credits roll.`,
    },
    {
      name: "showTitle",
      type: "string",
      title: "Credits Title",
      default: "",
      description: "The big title on the opening card — usually your channel or show name.",
      tip: 'Leave blank to show "Tonight\'s Stream".',
    },
    {
      name: "titleTagline",
      type: "string",
      title: "Credits Tagline",
      default: "",
      description: "The small line under the title.",
      tip: 'Leave blank to show "Filmed before a live audience".',
    },
    {
      name: "scrollPxPerSecond",
      type: "number",
      title: "Scroll Speed",
      default: 60,
      validation: { min: 10, max: 1000 },
      description: "How fast the credits move up the screen. 60 is a comfortable reading speed.",
      tip: "Lower is slower, higher is faster (10 to 1000). 60 and 120 look the smoothest.",
    },
    {
      name: "slideSeconds",
      type: "number",
      title: "Seconds Per Slide",
      default: 5,
      validation: { min: 1, max: 120 },
      description:
        "Only for slideshow style (chosen on the Generate Credits effect): how long each slide stays up.",
      tip: "1 to 120 seconds. Ignored when the credits scroll.",
    },
    {
      name: "keepRolling",
      type: "boolean",
      title: "Keep the Credits Rolling",
      default: false,
      description:
        "When the credits finish, start them again from the top instead of ending — so they can stay up as your end screen.",
      tip: "While this is on, OBS stays on the credits scene: Firebot won't switch to your 'after the credits' scene. Change scene yourself when you're done.",
    },
    {
      name: "neverThank",
      type: "string",
      useTextArea: true,
      title: "Never Thank These People",
      default: DEFAULT_NEVER_THANK,
      description:
        "Twitch names to leave out of the credits and the Discord thank-you — usually chat bots. Common bots are already listed.",
      tip: "Separate names with commas or put one per line. Add your own bots; delete any you do want thanked. Takes effect straight away, even for people already collected this stream.",
      showBottomHr: true,
    },
    {
      name: "webServerHost",
      type: "string",
      title: "Web Server Host (advanced — leave blank)",
      default: "",
      // The address is looked up when Firebot reads the plugin, so this text is always current.
      description: DETECTED_LAN_IP
        ? `Leave this blank: the plugin finds this computer's network address by itself (right now: **${DETECTED_LAN_IP}**).`
        : "Leave this blank: the plugin finds this computer's network address by itself.",
      tip: "Only fill this in if OBS is on a different computer and can't load the credits. Type the address or name of the computer running Firebot, for example 192.168.1.50.",
    },
    {
      name: "customCss",
      type: "string",
      useTextArea: true,
      title: "Custom CSS (advanced — optional)",
      default: "",
      description: "For tinkerers: extra styling layered on top of the theme. Safe to leave empty.",
      tip: "Override the --credits-* variables or any selector; your CSS always wins over the theme. Used the next time the credits load.",
    },
  ],

  // Firebot registers all of these when the plugin loads and unregisters them when it unloads.
  registers: {
    effects: buildEffects(creditStore, creditsServer, pluginLog, giftCheck),
    eventSources: [CREDITS_EVENT_SOURCE],
    variables: [buildGratitudeSummaryVariable(creditStore, pluginLog)],
    httpRoutes: creditsServer.routeDefinition(),
  },

  onLoad: (context) => {
    // Fresh session: start with an empty credit store. (Mid-session stream-start clearing is wired
    // by attaching the Clear credits effect to the Stream Online event.)
    creditStore.clear();
    giftCheck.begin();
    applyParameters(context.parameters);
    // Firebot drops this listener itself when the plugin unloads.
    firebot.events.onTriggered((event) =>
      creditTriggeredEvent(creditStore, event, firebot.twitch.api.accounts.streamer.userId),
    );
    firebot.logger.info(
      `${LOG_PREFIX} v${plugin.manifest.version} loaded — live credits preview at ${creditsServer.staticViewUrl()}`,
    );
  },

  onParameterUpdate: (context) => {
    applyParameters(context.parameters);
  },
};

export default plugin;
