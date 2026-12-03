import { DEFAULT_THEME_ID, RANDOM_THEME_NAME, THEME_PRESETS } from "../view/themes";
import {
  COMPLETE_ROUTE_FILE,
  CREDITS_ROUTE_PREFIX,
  CreditsServer,
  GENERATION_ID_PARAM,
  GENERATION_VIEW_ROUTE_FILE,
  STATIC_VIEW_ROUTE,
  THEME_CSS_ROUTE,
} from "./server";

type RouteCallback = (req: FakeRequest, res: FakeResponse) => void | Promise<void>;

type FakeRequest = { params?: Record<string, string> };

type FakeResponse = {
  headers: Record<string, string>;
  statusCode: number;
  body?: string;
  set(field: string, value: string): FakeResponse;
  status(code: number): FakeResponse;
  send(body: string): FakeResponse;
};

function makeFakeResponse(): FakeResponse {
  return {
    headers: {},
    statusCode: 200,
    set(field, value) {
      this.headers[field] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
  };
}

function newServer(options?: {
  host?: string;
  idFactory?: () => string;
  maxGenerations?: number;
  detectHost?: () => string | undefined;
}): CreditsServer {
  // No LAN detection by default, so URLs are deterministic on any machine.
  return new CreditsServer({ info: jest.fn() }, { detectHost: () => undefined, ...options });
}

/** The `{ path, method }` pairs the server asks Firebot to register. */
function routeMeta(server: CreditsServer) {
  return server.routeDefinition().routes.map(({ path, method }) => ({ path, method }));
}

/** The handler Firebot would mount for `path` (invoked with fakes in place of Express req/res). */
function findRoute(server: CreditsServer, path: string): RouteCallback {
  const match = server.routeDefinition().routes.find((entry) => entry.path === path);
  if (!match) {
    throw new Error(`route not defined: ${path}`);
  }
  return match.handler as unknown as RouteCallback;
}

describe("CreditsServer static view", () => {
  it("registers a GET route for the static credits view", () => {
    const server = newServer();

    expect(routeMeta(server)).toContainEqual({
      path: STATIC_VIEW_ROUTE,
      method: "GET",
    });
  });

  it("serves an HTML credits view from the static route handler", async () => {
    const server = newServer();

    const res = makeFakeResponse();
    await findRoute(server, STATIC_VIEW_ROUTE)({}, res);

    expect(res.headers["Content-Type"]).toMatch(/text\/html/);
    expect(res.body?.toLowerCase()).toContain("<!doctype html>");
    expect(res.body?.toLowerCase()).toContain("credits");
  });

  it("declares its routes under the plugin's own prefix (Firebot mounts them at /plugins/<prefix>/…)", () => {
    const definition = newServer().routeDefinition();

    expect(definition.prefix).toBe(CREDITS_ROUTE_PREFIX);
    expect(definition.routes).toHaveLength(4);
  });
});

describe("CreditsServer generations", () => {
  it("registers a dynamic per-generation route", () => {
    const server = newServer();

    expect(routeMeta(server)).toContainEqual({
      path: `:${GENERATION_ID_PARAM}/${GENERATION_VIEW_ROUTE_FILE}`,
      method: "GET",
    });
  });

  it("registers every route with an all-lowercase path (Firebot lowercases route params)", () => {
    const server = newServer();

    for (const { path } of routeMeta(server)) {
      expect(path).toBe(path.toLowerCase());
    }
  });

  it("serves published HTML for a known generation id", async () => {
    const server = newServer({ idFactory: () => "gen-1" });

    const id = server.publishGeneration("<!doctype html><html><body>roll</body></html>");
    expect(id).toBe("gen-1");

    const res = makeFakeResponse();
    await findRoute(server, `:${GENERATION_ID_PARAM}/${GENERATION_VIEW_ROUTE_FILE}`)(
      { params: { [GENERATION_ID_PARAM]: id } },
      res,
    );

    expect(res.headers["Content-Type"]).toMatch(/text\/html/);
    expect(res.body).toContain("roll");
  });

  it("returns 404 for an unknown generation id", async () => {
    const server = newServer();

    const res = makeFakeResponse();
    await findRoute(server, `:${GENERATION_ID_PARAM}/${GENERATION_VIEW_ROUTE_FILE}`)(
      { params: { [GENERATION_ID_PARAM]: "nope" } },
      res,
    );

    expect(res.statusCode).toBe(404);
  });

  it("builds the OBS-ready URL using the configured host", () => {
    const server = newServer({ host: "192.168.1.50", idFactory: () => "gen-7" });

    const id = server.publishGeneration("<html></html>");

    expect(server.generationUrl(id)).toBe(
      `http://192.168.1.50:7472/plugins/${CREDITS_ROUTE_PREFIX}/gen-7/${GENERATION_VIEW_ROUTE_FILE}`,
    );
  });

  it("uses a host set after construction (the Web Server Host parameter), blank falling back to localhost", () => {
    const server = newServer({ idFactory: () => "gen-7" });

    server.setHost("192.168.1.50");
    expect(server.staticViewUrl()).toBe(
      `http://192.168.1.50:7472/plugins/${CREDITS_ROUTE_PREFIX}/${STATIC_VIEW_ROUTE}`,
    );

    server.setHost("  ");
    expect(server.staticViewUrl()).toBe(
      `http://localhost:7472/plugins/${CREDITS_ROUTE_PREFIX}/${STATIC_VIEW_ROUTE}`,
    );
  });

  it("auto-detects the LAN address when the host is blank or 'auto', re-checking on every URL", () => {
    let lan: string | undefined = "192.168.1.20";
    const server = newServer({ idFactory: () => "gen-7", detectHost: () => lan });

    expect(server.generationUrl("gen-7")).toContain("http://192.168.1.20:7472/");

    // The router hands out a new address mid-session: the next URL follows it.
    lan = "192.168.1.21";
    server.setHost("Auto");
    expect(server.generationUrl("gen-7")).toContain("http://192.168.1.21:7472/");

    // An explicit setting always wins over detection.
    server.setHost("stream-laptop.local");
    expect(server.staticViewUrl()).toContain("http://stream-laptop.local:7472/");

    // Nothing detectable (no network): fall back to localhost.
    lan = undefined;
    server.setHost("");
    expect(server.staticViewUrl()).toContain("http://localhost:7472/");
  });

  it("evicts the oldest generation beyond the cap", () => {
    let n = 0;
    const server = newServer({ idFactory: () => `g${++n}`, maxGenerations: 2 });

    const first = server.publishGeneration("<html>1</html>");
    server.publishGeneration("<html>2</html>");
    server.publishGeneration("<html>3</html>");

    const res = makeFakeResponse();
    return Promise.resolve(
      findRoute(server, `:${GENERATION_ID_PARAM}/${GENERATION_VIEW_ROUTE_FILE}`)(
        { params: { [GENERATION_ID_PARAM]: first } },
        res,
      ),
    ).then(() => {
      expect(res.statusCode).toBe(404);
    });
  });
});

describe("CreditsServer theme css", () => {
  it("registers a GET route for the themeable stylesheet", () => {
    const server = newServer();

    expect(routeMeta(server)).toContainEqual({
      path: THEME_CSS_ROUTE,
      method: "GET",
    });
  });

  it("serves the base stylesheet as text/css", async () => {
    const server = newServer();

    const res = makeFakeResponse();
    await findRoute(server, THEME_CSS_ROUTE)({}, res);

    expect(res.headers["Content-Type"]).toMatch(/text\/css/);
    expect(res.body).toContain("--credits-bg");
  });

  it("includes the user's custom css after setCustomCss", async () => {
    const server = newServer();
    server.setCustomCss(".credit { color: hotpink; }");

    const res = makeFakeResponse();
    await findRoute(server, THEME_CSS_ROUTE)({}, res);

    expect(res.body).toContain(".credit { color: hotpink; }");
  });

  it("layers the selected theme preset under the custom css, both after base", async () => {
    const server = newServer();
    const preset = THEME_PRESETS.find((p) => p.id !== DEFAULT_THEME_ID);
    if (!preset) {
      throw new Error("expected a styled preset");
    }
    server.setTheme(preset.name);
    server.setCustomCss(".credit { color: hotpink; }");

    const res = makeFakeResponse();
    await findRoute(server, THEME_CSS_ROUTE)({}, res);

    // base, then preset marker, then custom css — in that order.
    const body = res.body ?? "";
    const iBase = body.indexOf("--credits-bg");
    const iPreset = body.indexOf("/* --- Theme preset --- */");
    const iCustom = body.indexOf(".credit { color: hotpink; }");
    expect(iBase).toBeLessThan(iPreset);
    expect(iPreset).toBeLessThan(iCustom);
  });

  it("serves a styled theme (not the plain base) when Random is selected", async () => {
    const server = newServer();
    server.setTheme(RANDOM_THEME_NAME);

    const res = makeFakeResponse();
    await findRoute(server, THEME_CSS_ROUTE)({}, res);

    expect(res.body).toContain("/* --- Theme preset --- */");
  });

  it("sends Cache-Control: no-store so theme changes and Random re-roll on each load", async () => {
    const server = newServer();

    const res = makeFakeResponse();
    await findRoute(server, THEME_CSS_ROUTE)({}, res);

    expect(res.headers["Cache-Control"]).toMatch(/no-store/);
  });
});

describe("CreditsServer completion", () => {
  it("registers a per-generation complete route", () => {
    const server = newServer();

    expect(routeMeta(server)).toContainEqual({
      path: `:${GENERATION_ID_PARAM}/${COMPLETE_ROUTE_FILE}`,
      method: "GET",
    });
  });

  it("invokes the credits-ended handler with the generation id and responds 204", async () => {
    const ended: string[] = [];
    const server = newServer();
    server.setCreditsEndedHandler((id) => ended.push(id));

    const res = makeFakeResponse();
    await findRoute(server, `:${GENERATION_ID_PARAM}/${COMPLETE_ROUTE_FILE}`)(
      { params: { [GENERATION_ID_PARAM]: "gen-1" } },
      res,
    );

    expect(ended).toEqual(["gen-1"]);
    expect(res.statusCode).toBe(204);
  });
});

describe("CreditsServer view convenience (testing aid)", () => {
  it("logs the OBS-ready credits URL when a generation is published", () => {
    const info = jest.fn();
    const server = new CreditsServer({ info }, { host: "10.0.0.5", idFactory: () => "gen-1" });

    const id = server.publishGeneration("<html></html>");

    expect(info).toHaveBeenCalledWith(expect.stringContaining(server.generationUrl(id)));
  });

  it("serves the placeholder at the static view route before a preview renderer is set", async () => {
    const server = newServer();

    const res = makeFakeResponse();
    await findRoute(server, STATIC_VIEW_ROUTE)({}, res);

    expect(res.body?.toLowerCase()).toContain("served by stream-end-credits");
  });

  it("serves the live preview from the preview renderer, re-rendered on each request", async () => {
    const server = newServer();
    // Simulates the live store: what the renderer returns can change between requests.
    let current = "<!doctype html><html><body>HAS_ALICE</body></html>";
    server.setPreviewRenderer(() => current);

    const view = () =>
      Promise.resolve(makeFakeResponse()).then((res) =>
        Promise.resolve(findRoute(server, STATIC_VIEW_ROUTE)({}, res)).then(() => res),
      );

    expect((await view()).body).toContain("HAS_ALICE");

    // After a Clear, the renderer reflects the empty store — the static view follows immediately.
    current = "<!doctype html><html><body>EMPTY</body></html>";
    const after = await view();
    expect(after.body).toContain("EMPTY");
    expect(after.body).not.toContain("HAS_ALICE");
  });

  it("does not let a published generation change the static view (per-gen URLs are separate)", async () => {
    const server = newServer({ idFactory: () => "gen-1" });
    server.setPreviewRenderer(() => "<!doctype html><html><body>LIVE_PREVIEW</body></html>");
    server.publishGeneration("<!doctype html><html><body>FROZEN_ROLL</body></html>");

    const res = makeFakeResponse();
    await findRoute(server, STATIC_VIEW_ROUTE)({}, res);

    expect(res.body).toContain("LIVE_PREVIEW");
    expect(res.body).not.toContain("FROZEN_ROLL");
  });

  it("sends a no-store cache header on the static view so refreshes are never stale", async () => {
    const server = newServer();
    server.setPreviewRenderer(() => "<!doctype html><html></html>");

    const res = makeFakeResponse();
    await findRoute(server, STATIC_VIEW_ROUTE)({}, res);

    expect(res.headers["Cache-Control"]).toMatch(/no-store/);
  });
});
