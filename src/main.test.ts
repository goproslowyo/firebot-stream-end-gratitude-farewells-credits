import firebot from "@crowbartools/firebot-types";
import { CLEAR_CREDITS_EFFECT_ID } from "./effects/clear-credits";
import { GENERATE_CREDITS_EFFECT_ID } from "./effects/generate-credits";
import { REGISTER_EVENT_EFFECT_ID } from "./effects/register-event";
import { REGISTER_MANUAL_EFFECT_ID } from "./effects/register-manual";
import plugin from "./main";
import {
  CREDITS_ROUTE_PREFIX,
  GENERATION_ID_PARAM,
  STATIC_VIEW_ROUTE,
  THEME_CSS_ROUTE,
} from "./server/server";
import { RANDOM_THEME_NAME, THEME_OPTION_NAMES, THEME_PRESETS } from "./view/themes";

// The real package is a types-only shim that throws on load: inside Firebot the host injects the
// plugin API in its place. Stand in for the slice of that API the plugin touches.
jest.mock("@crowbartools/firebot-types", () => ({
  __esModule: true,
  default: {
    logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
    events: { trigger: jest.fn(() => Promise.resolve()), onTriggered: jest.fn() },
    twitch: { api: { accounts: { streamer: { userId: "1" } } } },
  },
}));

// Pin LAN detection so the suite gives the same answers on any machine or CI runner.
jest.mock("./server/lan-ip", () => ({ detectLanIp: () => "192.168.7.7" }));

const mockedFirebot = firebot as unknown as {
  logger: { info: jest.Mock; error: jest.Mock };
  events: { trigger: jest.Mock; onTriggered: jest.Mock };
};

// Minimal shape of an effect we fire in tests.
type FakeEffect = { definition: { id: string }; onTriggerEvent: (event: unknown) => unknown };

type FakeRes = {
  headers: Record<string, string>;
  body?: string;
  set(field: string, value: string): FakeRes;
  status(code: number): FakeRes;
  send(body: string): FakeRes;
};

function makeRes(): FakeRes {
  return {
    headers: {},
    set(field, value) {
      this.headers[field] = value;
      return this;
    },
    status() {
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
  };
}

type RouteDefinition = {
  prefix: string;
  routes: Array<{
    path: string;
    method: string;
    handler: (req: unknown, res: FakeRes) => unknown;
  }>;
};

type LoadContext = Parameters<NonNullable<typeof plugin.onLoad>>[0];

/** What Firebot hands `onLoad`: the schema defaults overlaid with the user's saved values. */
function context(overrides: Record<string, unknown> = {}): LoadContext {
  const defaults: Record<string, unknown> = {};
  for (const param of plugin.parametersSchema ?? []) {
    defaults[param.name] = param.default;
  }
  return { parameters: { ...defaults, ...overrides } } as LoadContext;
}

function load(overrides: Record<string, unknown> = {}): void {
  plugin.onLoad?.(context(overrides));
}

function param(name: string) {
  const match = plugin.parametersSchema?.find((entry) => entry.name === name);
  if (!match) {
    throw new Error(`parameter not in schema: ${name}`);
  }
  return match;
}

const effects = (): FakeEffect[] => (plugin.registers?.effects ?? []) as unknown as FakeEffect[];
const routes = (): RouteDefinition => plugin.registers?.httpRoutes as unknown as RouteDefinition;

function getEffect(id: string): FakeEffect {
  const effect = effects().find((e) => e.definition.id === id);
  if (!effect) {
    throw new Error(`effect not registered: ${id}`);
  }
  return effect;
}

async function serve(path: string, req: unknown = {}): Promise<FakeRes> {
  const res = makeRes();
  await routes()
    .routes.find((entry) => entry.path === path)
    ?.handler(req, res);
  return res;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("plugin manifest", () => {
  it("reports name and version", () => {
    expect(plugin.manifest.name).toBe("Stream-End Gratitude, Farewells & Credits");
    expect(plugin.manifest.version).toBe("0.8.3");
  });

  it("requires Firebot 5.67, the first release with the plugin API", () => {
    expect(plugin.manifest.minimumFirebotVersion).toEqual({ major: 5, minor: 67 });
  });

  it("is a Firebot plugin, not a legacy startup script", () => {
    // Firebot 5.67 tells the two apart by a `manifest` property; a legacy-shaped export
    // (getScriptManifest/run) is refused by the plugin loader with "Only plugins are allowed."
    const exported = plugin as unknown as Record<string, unknown>;
    expect(exported.manifest).toBeDefined();
    expect(exported.getScriptManifest).toBeUndefined();
    expect(exported.run).toBeUndefined();
  });
});

describe("Power-ups and sub upgrades", () => {
  it("credits them with no event set up in Firebot", async () => {
    load();
    const onTriggered = mockedFirebot.events.onTriggered.mock.calls[0][0];
    onTriggered({
      source: { id: "twitch" },
      event: { id: "bits-powerup-gigantified-emote" },
      meta: { username: "orbitalgun_", userId: "42", bits: 50 },
    });
    const { body } = await serve(STATIC_VIEW_ROUTE);
    expect(body).toMatch(/orbitalgun_<\/span><span class="credit__amount">50</);
  });
});

describe("plugin parameters", () => {
  it("names every parameter (Firebot's plugin settings are an array keyed by name)", () => {
    // Everyday settings first; the two "leave it alone" ones last.
    expect(plugin.parametersSchema?.map((entry) => entry.name)).toEqual([
      "theme",
      "showTitle",
      "titleTagline",
      "scrollPxPerSecond",
      "slideSeconds",
      "keepRolling",
      "neverThank",
      "webServerHost",
      "customCss",
    ]);
  });

  it("leaves the web server host blank (automatic) and shows the address it would use", () => {
    const host = param("webServerHost");
    expect(host.default).toBe("");
    expect(host.description).toContain("192.168.7.7");
  });

  it("defaults custom css to empty", () => {
    expect(param("customCss").default).toBe("");
  });

  it("offers a Theme enum defaulting to Classic Film, with Random among the options", () => {
    const theme = param("theme");
    expect(theme.type).toBe("enum");
    expect(theme.default).toBe("Classic Film");
    expect((theme as { options?: unknown[] }).options).toEqual([...THEME_OPTION_NAMES]);
    expect((theme as { options?: unknown[] }).options).toContain(RANDOM_THEME_NAME);
  });

  it("defaults the credits title and tagline to empty", () => {
    expect(param("showTitle").default).toBe("");
    expect(param("titleTagline").default).toBe("");
  });

  it("defaults the animation timing to the film-look constants", () => {
    // 60 px/s = 1px per frame at 60Hz: perfectly even steps for the pixel-snapped crawl.
    expect(param("scrollPxPerSecond").default).toBe(60);
    expect(param("slideSeconds").default).toBe(5);
  });
});

describe("plugin registrations", () => {
  it("declares all four credits effects", () => {
    expect(effects().map((e) => e.definition.id)).toEqual([
      REGISTER_EVENT_EFFECT_ID,
      REGISTER_MANUAL_EFFECT_ID,
      GENERATE_CREDITS_EFFECT_ID,
      CLEAR_CREDITS_EFFECT_ID,
    ]);
  });

  it("declares the Credits Ended event source", () => {
    const ids = (plugin.registers?.eventSources ?? []).map(
      (source) => (source as { id: string }).id,
    );
    expect(ids).toContain("stream-end-credits");
  });

  it("declares the gratitude summary replace variable", () => {
    const handles = (plugin.registers?.variables ?? []).map(
      (variable) => (variable as { definition: { handle: string } }).definition.handle,
    );
    expect(handles).toContain("gratitudeSummary");
  });

  it("declares the credits view routes under the plugin's prefix", () => {
    expect(routes().prefix).toBe(CREDITS_ROUTE_PREFIX);
    expect(routes().routes.map(({ path, method }) => ({ path, method }))).toContainEqual({
      path: STATIC_VIEW_ROUTE,
      method: "GET",
    });
  });
});

describe("plugin.onLoad", () => {
  it("logs the version and the live preview URL on the configured host", () => {
    load({ webServerHost: "192.168.1.50" });

    expect(mockedFirebot.logger.info).toHaveBeenCalledWith(
      expect.stringContaining(
        `v0.8.3 loaded — live credits preview at http://192.168.1.50:7472/plugins/${CREDITS_ROUTE_PREFIX}/${STATIC_VIEW_ROUTE}`,
      ),
    );
  });

  it("applies the Custom CSS parameter to the served theme stylesheet", async () => {
    const custom = ".credit { color: rebeccapurple; }";

    load({ customCss: custom });

    expect((await serve(THEME_CSS_ROUTE)).body).toContain(custom);
  });

  it("serves the selected theme preset on the theme.css route", async () => {
    const preset = THEME_PRESETS.find((p) => p.id !== "base");
    if (!preset) {
      throw new Error("expected a styled preset");
    }

    load({ theme: preset.name });

    expect((await serve(THEME_CSS_ROUTE)).body).toContain("/* --- Theme preset --- */");
  });

  it("serves a styled theme when Random is selected", async () => {
    load({ theme: RANDOM_THEME_NAME });

    expect((await serve(THEME_CSS_ROUTE)).body).toContain("/* --- Theme preset --- */");
  });

  it("starts each load with an empty credit store", async () => {
    load();
    await getEffect(REGISTER_MANUAL_EFFECT_ID).onTriggerEvent({
      effect: { creditType: "follow", username: "alice" },
    });
    expect((await serve(STATIC_VIEW_ROUTE)).body).toContain("alice");

    load();

    expect((await serve(STATIC_VIEW_ROUTE)).body).not.toContain("alice");
  });

  it("tolerates null timing values carried over from a migrated startup-script config", async () => {
    // Firebot's startup-script → plugin migration copies unset numbers across as null.
    load({ scrollPxPerSecond: null, slideSeconds: null, webServerHost: null });

    const result = (await getEffect(GENERATE_CREDITS_EFFECT_ID).onTriggerEvent({ effect: {} })) as {
      outputs: { creditsUrl: string };
    };
    const id = result.outputs.creditsUrl.split("/").slice(-2)[0];
    const view = await serve(`:${GENERATION_ID_PARAM}/view`, {
      params: { [GENERATION_ID_PARAM]: id },
    });

    // A blank host auto-detects the LAN address.
    expect(result.outputs.creditsUrl).toContain("http://192.168.7.7:7472/plugins/");
    expect(view.body).toContain('data-scroll-speed="60"');
    expect(view.body).toContain('data-slide-seconds="5"');
  });
});

describe("keep the credits rolling", () => {
  async function viewBody(): Promise<string> {
    const result = (await getEffect(GENERATE_CREDITS_EFFECT_ID).onTriggerEvent({ effect: {} })) as {
      outputs: { creditsUrl: string };
    };
    const id = result.outputs.creditsUrl.split("/").slice(-2)[0];
    const view = await serve(`:${GENERATION_ID_PARAM}/view`, {
      params: { [GENERATION_ID_PARAM]: id },
    });
    return view.body as string;
  }

  it("is off by default, so the credits end and Credits Ended fires as before", async () => {
    expect(param("keepRolling").default).toBe(false);
    load();
    expect(await viewBody()).toContain('data-loop="false"');
  });

  it("turned on, tells the credits page to go round again", async () => {
    load({ keepRolling: true });
    expect(await viewBody()).toContain('data-loop="true"');
  });

  it("treats a null carried over from a migrated config as off", async () => {
    load({ keepRolling: null });
    expect(await viewBody()).toContain('data-loop="false"');
  });
});

describe("never-thank list", () => {
  async function addMods(...names: string[]): Promise<void> {
    for (const username of names) {
      await getEffect(REGISTER_MANUAL_EFFECT_ID).onTriggerEvent({
        effect: { creditType: "mod", username },
      });
    }
  }

  it("leaves common bots out by default", async () => {
    load();
    await addMods("Sery_Bot", "StreamElements", "alice");

    const view = (await serve(STATIC_VIEW_ROUTE)).body;
    expect(view).toContain("alice");
    expect(view).not.toContain("Sery_Bot");
    expect(view).not.toContain("StreamElements");
  });

  it("hides people already collected when the list is changed mid-stream", async () => {
    load({ neverThank: "" });
    await addMods("MyOwnBot", "alice");
    expect((await serve(STATIC_VIEW_ROUTE)).body).toContain("MyOwnBot");

    plugin.onParameterUpdate?.(context({ neverThank: "myownbot" }));

    const view = (await serve(STATIC_VIEW_ROUTE)).body;
    expect(view).not.toContain("MyOwnBot");
    expect(view).toContain("alice");
  });

  it("also leaves them out of the gratitude summary", async () => {
    load({ neverThank: "nightbot" });
    await addMods("Nightbot", "alice");

    const variable = plugin.registers?.variables?.[0] as unknown as {
      evaluator: (trigger: unknown, ...args: unknown[]) => string;
    };
    const summary = variable.evaluator({}, "names");
    expect(summary).toContain("alice");
    expect(summary).not.toContain("Nightbot");
  });
});

describe("plugin.onParameterUpdate", () => {
  it("applies changed settings without a reload", async () => {
    load({ customCss: ".old {}", webServerHost: "localhost" });

    plugin.onParameterUpdate?.(context({ customCss: ".new {}", webServerHost: "10.0.0.5" }));

    const css = (await serve(THEME_CSS_ROUTE)).body;
    expect(css).toContain(".new {}");
    expect(css).not.toContain(".old {}");
    const result = (await getEffect(GENERATE_CREDITS_EFFECT_ID).onTriggerEvent({ effect: {} })) as {
      outputs: { creditsUrl: string };
    };
    expect(result.outputs.creditsUrl).toContain("http://10.0.0.5:7472/");
  });
});

describe("credits view routes", () => {
  it("fires Credits Ended through Firebot when a generation completion is signalled", async () => {
    load();

    await serve(`:${GENERATION_ID_PARAM}/complete`, {
      params: { [GENERATION_ID_PARAM]: "gen-9" },
    });

    expect(mockedFirebot.events.trigger).toHaveBeenCalledWith(
      "stream-end-credits",
      "credits-ended",
      { generationId: "gen-9" },
    );
  });

  it("reflects the live store at /view — Register shows up, Clear empties it (no Generate needed)", async () => {
    load();

    await getEffect(REGISTER_MANUAL_EFFECT_ID).onTriggerEvent({
      effect: { creditType: "follow", username: "alice" },
    });
    expect((await serve(STATIC_VIEW_ROUTE)).body).toContain("alice");

    // The reported bug: Clear empties the store but the /view URL still showed the credits.
    await getEffect(CLEAR_CREDITS_EFFECT_ID).onTriggerEvent({ effect: {} });
    expect((await serve(STATIC_VIEW_ROUTE)).body).not.toContain("alice");
  });

  it("sends a no-store cache header on /view so refreshes are never stale", async () => {
    load();

    expect((await serve(STATIC_VIEW_ROUTE)).headers["Cache-Control"]).toMatch(/no-store/);
  });
});

describe("Firebot's inspection load", () => {
  it("loads with no plugin API at all, exposing the manifest and settings", () => {
    // Firebot first loads the file in isolation just to read its details, and the host API can be
    // an empty object then. Nothing may touch `firebot` while the module is being evaluated.
    jest.isolateModules(() => {
      jest.doMock("@crowbartools/firebot-types", () => ({}));
      const isolated = require("./main").default as typeof plugin;
      expect(isolated.manifest.version).toBe(plugin.manifest.version);
      expect(isolated.parametersSchema?.length).toBe(plugin.parametersSchema?.length);
      expect(isolated.registers?.httpRoutes).toBeDefined();
    });
  });
});

describe("Credits Ended errors", () => {
  it("logs, rather than throws, when Firebot rejects the event", async () => {
    mockedFirebot.events.trigger.mockImplementationOnce(() => Promise.reject(new Error("boom")));
    load();

    await serve(`:${GENERATION_ID_PARAM}/complete`, { params: { [GENERATION_ID_PARAM]: "gen-1" } });
    await new Promise((resolve) => setImmediate(resolve));

    expect(mockedFirebot.logger.error).toHaveBeenCalledWith(
      expect.stringContaining("failed to fire Credits Ended"),
      expect.any(Error),
    );
  });

  it("logs, rather than throws, when firing the event throws straight away", async () => {
    mockedFirebot.events.trigger.mockImplementationOnce(() => {
      throw new Error("sync boom");
    });
    load();

    await expect(
      serve(`:${GENERATION_ID_PARAM}/complete`, { params: { [GENERATION_ID_PARAM]: "gen-2" } }),
    ).resolves.toBeDefined();
    await new Promise((resolve) => setImmediate(resolve));

    expect(mockedFirebot.logger.error).toHaveBeenCalled();
  });
});
