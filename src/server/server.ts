import type { CustomHttpRoute, PluginHttpRouteDefinition } from "@crowbartools/firebot-types";
import type { FilmTitle, Timing } from "../view/render";
import { renderStaticCreditsView } from "../view/static-view";
import { buildThemeCss } from "../view/theme";
import { type ThemePreset, isRandomTheme, pickRandomTheme, resolveTheme } from "../view/themes";
import { detectLanIp } from "./lan-ip";

/** Firebot's embedded web server listens here; OBS reaches it across the LAN. */
export const FIREBOT_WEB_SERVER_PORT = 7472;

/**
 * First URL segment Firebot mounts every plugin's HTTP routes under
 * (`http://<host>:7472/plugins/<prefix>/<path>`). Before the Firebot 5.67 plugin API this script's
 * routes lived under `integrations/` instead.
 */
export const PLUGIN_ROUTE_BASE = "plugins";

/** Unique-per-plugin URL prefix for our custom routes. */
export const CREDITS_ROUTE_PREFIX = "stream-end-credits";

/** Route serving the static placeholder credits view. */
export const STATIC_VIEW_ROUTE = "view";

/** Filename segment of the per-generation credits route (`:generationId/<file>`). */
export const GENERATION_VIEW_ROUTE_FILE = "view";

/** Route serving the themeable stylesheet. */
export const THEME_CSS_ROUTE = "theme.css";

/** Filename segment of the per-generation completion ping (`:generationId/<file>`). */
export const COMPLETE_ROUTE_FILE = "complete";

/**
 * Route param for the generation id. **Lowercase on purpose:** Firebot lowercases plugin route
 * paths when registering them, so the param key Express provides is lowercase — we must register
 * and read it under the same lowercase key (confirmed in Firebot's route-registration logs).
 */
export const GENERATION_ID_PARAM = "generationid";
const GENERATION_ROUTE = `:${GENERATION_ID_PARAM}/${GENERATION_VIEW_ROUTE_FILE}`;
const COMPLETE_ROUTE = `:${GENERATION_ID_PARAM}/${COMPLETE_ROUTE_FILE}`;
const DEFAULT_MAX_GENERATIONS = 20;

type RouteHandler = CustomHttpRoute["handler"];

/** Trim a host setting; blank or the keyword `auto` both mean "auto-detect". */
function normalizeHost(host: string | undefined | null): string {
  const trimmed = (host ?? "").trim();
  return trimmed.toLowerCase() === "auto" ? "" : trimmed;
}

/** The slice of Firebot's plugin logger the server uses (injectable for tests). */
export interface CreditsLogger {
  info(message: string): void;
}

export interface CreditsServerOptions {
  /** Hostname/LAN IP OBS uses to reach Firebot's web server. Blank (the default) auto-detects. */
  host?: string;
  /** Finds this machine's LAN address when no host is set; injectable for tests. */
  detectHost?: () => string | undefined;
  /** Factory for unique generation ids; injectable for tests. */
  idFactory?: () => string;
  /** Cap on retained generations (oldest evicted past this). */
  maxGenerations?: number;
  /** Called when a credits view signals completion. */
  onCreditsEnded?: (generationId: string) => void;
}

/**
 * Serves the credits views from Firebot's embedded web server, so OBS can load them as URL browser
 * sources from a separate machine. The routes are handed to Firebot declaratively via
 * {@link CreditsServer.routeDefinition} (the plugin's `registers.httpRoutes`); Firebot registers
 * them when the plugin loads and unregisters them when it unloads.
 *
 * - `view` — the live preview of the current credit store.
 * - `:generationid/view` — a freshly rendered credits view per Generate, addressed by a unique id
 *   so OBS reloads clean content each roll.
 * - `theme.css` — the themeable stylesheet.
 * - `:generationid/complete` — the completion ping that fires the Credits Ended event.
 */
export class CreditsServer {
  /** The user's Web Server Host setting; empty means "auto-detect". */
  private hostSetting: string;
  private readonly detectHost: () => string | undefined;
  private readonly idFactory: () => string;
  private readonly maxGenerations: number;
  private readonly generations = new Map<string, string>();
  private readonly order: string[] = [];
  private seq = 0;
  private customCss = "";
  /** Selected Theme param value (a preset display name, or the Random sentinel). "" = default. */
  private themeName = "";
  private filmTitle: FilmTitle = {};
  private timing: Timing = {};
  private previewRenderer?: () => string;
  private creditsEndedHandler?: (generationId: string) => void;

  constructor(
    private readonly logger: CreditsLogger,
    options: CreditsServerOptions = {},
  ) {
    this.hostSetting = normalizeHost(options.host);
    this.detectHost = options.detectHost ?? detectLanIp;
    this.idFactory = options.idFactory ?? (() => `gen${++this.seq}`);
    this.maxGenerations = options.maxGenerations ?? DEFAULT_MAX_GENERATIONS;
    this.creditsEndedHandler = options.onCreditsEnded;
  }

  /**
   * The plugin's HTTP routes, for `registers.httpRoutes`. Firebot mounts each at
   * `/plugins/<prefix>/<path>` and owns registration/unregistration across load, reload and unload.
   */
  routeDefinition(): PluginHttpRouteDefinition {
    const staticView: RouteHandler = (_req, res) => {
      res.set("Content-Type", "text/html; charset=utf-8");
      // No-store so a browser/OBS refresh always re-fetches the *current* store (never a stale copy).
      res.set("Cache-Control", "no-store");
      // Live preview: re-render the current credit store on every request, so Clear/Register show up
      // here immediately without a Generate. OBS should still use the per-generation URL from Generate
      // (it changes per roll to force a clean reload and carries the Credits Ended signal).
      res.send(this.previewRenderer?.() ?? renderStaticCreditsView());
    };

    const generationView: RouteHandler = (req, res) => {
      const raw = req.params?.[GENERATION_ID_PARAM];
      const id = typeof raw === "string" ? raw : undefined;
      const html = id ? this.generations.get(id) : undefined;
      if (!html) {
        res
          .status(404)
          .set("Content-Type", "text/html; charset=utf-8")
          .send("<!doctype html><title>Credits</title><p>No credits generation for this URL.</p>");
        return;
      }
      res.set("Content-Type", "text/html; charset=utf-8");
      res.send(html);
    };

    const themeCss: RouteHandler = (_req, res) => {
      res.set("Content-Type", "text/css; charset=utf-8");
      // no-store so switching the Theme param applies on the next view load, and so the
      // Random option re-rolls a fresh theme each time OBS loads a credits roll.
      res.set("Cache-Control", "no-store");
      res.send(buildThemeCss(this.activeThemePreset().css, this.customCss));
    };

    const complete: RouteHandler = (req, res) => {
      const raw = req.params?.[GENERATION_ID_PARAM];
      const id = typeof raw === "string" ? raw : undefined;
      if (id) {
        this.creditsEndedHandler?.(id);
      }
      res.status(204).send("");
    };

    return {
      prefix: CREDITS_ROUTE_PREFIX,
      routes: [
        { path: STATIC_VIEW_ROUTE, method: "GET", handler: staticView },
        { path: GENERATION_ROUTE, method: "GET", handler: generationView },
        { path: THEME_CSS_ROUTE, method: "GET", handler: themeCss },
        { path: COMPLETE_ROUTE, method: "GET", handler: complete },
      ],
    };
  }

  /**
   * Set the hostname/LAN IP OBS uses to reach Firebot's web server. Blank (or `auto`) means
   * auto-detect this machine's LAN address.
   */
  setHost(host: string): void {
    this.hostSetting = normalizeHost(host);
  }

  /**
   * The host to put in credits URLs: the explicit setting, else this machine's LAN address looked up
   * at call time (so a changed DHCP lease is picked up on the next Generate), else `localhost`.
   */
  private get host(): string {
    return this.hostSetting || this.detectHost() || "localhost";
  }

  /** Set the user's Custom CSS, appended to the base stylesheet on the theme route. */
  setCustomCss(css: string): void {
    this.customCss = css ?? "";
  }

  /** Set the selected Theme (a preset display name, or the Random sentinel). */
  setTheme(name: string): void {
    this.themeName = name ?? "";
  }

  /**
   * The theme preset to serve right now: a fresh random *styled* preset when Random is selected
   * (re-rolled per view load), otherwise the resolved selection (or the default if unknown).
   */
  private activeThemePreset(): ThemePreset {
    return isRandomTheme(this.themeName) ? pickRandomTheme() : resolveTheme(this.themeName);
  }

  /** Set the film intro title-card text; read by Generate credits at render time. */
  setFilmTitle(title: FilmTitle): void {
    this.filmTitle = title ?? {};
  }

  /** The current film intro title-card text. */
  getFilmTitle(): FilmTitle {
    return this.filmTitle;
  }

  /** Set the animation timing (crawl speed / slide dwell); read by Generate credits at render time. */
  setTiming(timing: Timing): void {
    this.timing = timing ?? {};
  }

  /** The current animation timing. */
  getTiming(): Timing {
    return this.timing;
  }

  /** Register the handler fired when a credits view pings its complete route. */
  setCreditsEndedHandler(handler: (generationId: string) => void): void {
    this.creditsEndedHandler = handler;
  }

  /**
   * Register the renderer the static `/view` route uses to produce a **live** preview of the current
   * credit store on each request (so Clear/Register are reflected without a Generate).
   */
  setPreviewRenderer(renderer: () => string): void {
    this.previewRenderer = renderer;
  }

  /** Store a rendered credits view and return its unique generation id. */
  publishGeneration(html: string): string {
    const id = this.idFactory();
    this.generations.set(id, html);
    this.order.push(id);
    while (this.order.length > this.maxGenerations) {
      const evicted = this.order.shift();
      if (evicted !== undefined) {
        this.generations.delete(evicted);
      }
    }
    this.logger.info(
      `[stream-end-credits] credits generated — OBS browser source URL: ${this.generationUrl(id)}`,
    );
    return id;
  }

  /** Path portion of the static credits URL. Host + port are supplied by Firebot/OBS. */
  get staticViewPath(): string {
    return `${PLUGIN_ROUTE_BASE}/${CREDITS_ROUTE_PREFIX}/${STATIC_VIEW_ROUTE}`;
  }

  staticViewUrl(host = this.host): string {
    return `http://${host}:${FIREBOT_WEB_SERVER_PORT}/${this.staticViewPath}`;
  }

  /** Path portion of a generation's credits URL. */
  generationPath(id: string): string {
    return `${PLUGIN_ROUTE_BASE}/${CREDITS_ROUTE_PREFIX}/${id}/${GENERATION_VIEW_ROUTE_FILE}`;
  }

  /** OBS-ready credits URL for a generation, using the configured host (LAN IP for a split host). */
  generationUrl(id: string, host = this.host): string {
    return `http://${host}:${FIREBOT_WEB_SERVER_PORT}/${this.generationPath(id)}`;
  }
}
