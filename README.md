# Stream-End Gratitude, Farewells & Credits

A [Firebot](https://firebot.app) plugin that rolls **movie-style credits at the end of your stream**,
thanking everyone who followed, subbed, gifted, cheered, tipped or raided — collected automatically while
you're live.

- **Automatic.** Firebot gathers the names during your stream and rolls the credits when you raid
  out. When they finish, OBS switches to the scene you choose.
- **40 built-in looks**, from a classic film crawl to synthwave, arcade and space themes — or
  **🎲 Random** for a different one every stream. See them all in **[THEMES.md](THEMES.md)**.
- **Optional extras:** a thank-you post to your Discord and a goodbye message on screen.
- Works with Firebot and OBS on **one computer** (the usual setup) or on **two**.

## Set it up

You need **Firebot 5.67 or newer** and **OBS 28 or newer**. It takes about 10 minutes:

1. Download `firebot-stream-end-credits.js` and `stream-end-sequence.firebotsetup` from the
   [latest release](https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/releases/latest).
2. In Firebot: **Settings ▸ Plugins & Scripts ▸ Install From File**, and pick the `.js` file.
3. In OBS: make a scene called `Ending Credits Roll` with a **Browser** source called `Credits`.
4. In Firebot: **File ▸ Firebot Setups ▸ Import Firebot Setup…** (on a Mac: the **Firebot** menu),
   and pick the `.firebotsetup` file.
5. In Firebot: **Preset Effect Lists**, press **▶** on **Stream End Sequence (OFFLINE Test)** and
   watch the credits roll in OBS.

**Updating?** Replace the `.js` file in Firebot's `scripts` folder and restart Firebot — don't use
*Install From File* again, it adds a second copy. See
[Updating to a new version](docs/INSTALL.md#updating-to-a-new-version).

**The full step-by-step guide, with every click, is in [docs/INSTALL.md](docs/INSTALL.md).** Start
there — it also covers troubleshooting, the optional extras, and OBS on a second computer.

## What's in a release

| File | What it is |
|---|---|
| `firebot-stream-end-credits.js` | The plugin. Adds the credits effects, the **Credits Ended** event and the `$gratitudeSummary` variable to Firebot. |
| `stream-end-sequence.firebotsetup` | A ready-made Firebot Setup: the events that collect names, the sequence that rolls the credits, and a safe offline test. Details in [presets/](presets/). |

What changed in each version: [CHANGELOG.md](CHANGELOG.md).

## For developers

```
npm install
npm run typecheck   # tsc --noEmit
npm test            # jest
npm run lint        # biome
npm run build       # bundles to dist/firebot-stream-end-credits.js
```

The plugin is TypeScript, bundled to a single file with webpack, and written against Firebot's plugin
API (`@crowbartools/firebot-types`). The credits page is served from Firebot's built-in web server
and shown by an OBS Browser source. How releases are cut: [docs/RELEASING.md](docs/RELEASING.md).

## License

GPL-3.0 — see `LICENSE`.
