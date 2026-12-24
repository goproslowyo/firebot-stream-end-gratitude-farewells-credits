# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.8.3] - 2026-12-23

### Fixed

- **Bits spent on Power-ups are now credited.** Gigantify an Emote, On-Screen Celebration, Message
  Effects and your own custom Power-ups count toward the viewer's **Cheers** total. Firebot reports
  each as its own event, and the plugin only counted normal cheers.
- **Upgrades to a paid sub are now credited** under Subscribers: from a Prime sub, or from a gifted
  sub.

Both work without re-importing the setup or adding events. If you already added your own **Register
Event** for one of these, nothing is counted twice.

### Known limits

- Bits spent in Twitch extensions, and resubs that renew without being shared in chat, still aren't
  credited: Twitch doesn't send Firebot anything for them.

### Upgrading from 0.8.2

1. Download **firebot-stream-end-credits.js**. In Firebot: **File ▸ Open Data Folder** (on a Mac:
   the **Firebot** menu), open the `scripts` folder, and replace the old file with it.
2. **Quit Firebot completely and reopen it.**

No need to re-import the setup, and no settings to change.

## [0.8.2] - 2026-12-22

### Added

- **A double-check for gifted subs Firebot misses, such as Twitch's "Gift 'Em All".** Twitch
  announces a Gift 'Em All with a new kind of message (`gifted_drops_summary`) that Firebot 5.67.0,
  and the Twurple library it uses, don't support. Firebot runs no event for it, so the gifter was
  left out of the credits and the Discord post. The plugin now notes your subscriber list when the
  stream starts and checks it again when the credits roll: gifted subs the events missed are added
  to the gifter's total, without counting a gift twice. If Twitch doesn't answer within a few
  seconds, the credits roll with what the events caught. Each step is in Firebot's log (search for
  `gift check`).

### Known limits

- The double-check hasn't been confirmed with a real Gift 'Em All yet: it depends on how Twitch
  lists those subs. To fix the cause, Firebot itself has to understand the new message. Until the
  official version does, there is an unofficial
  [Firebot 5.67.0 with the Gift 'Em All fix](https://github.com/goproslowyo/Firebot/releases/tag/v5.67.0-giftfix.2)
  for Macs with Apple Silicon, built from forks of
  [Firebot](https://github.com/goproslowyo/Firebot/tree/fix/gifted-drops-summary) and
  [Twurple](https://github.com/goproslowyo/twurple/tree/fix/gifted-drops-summary). It's optional:
  everything else in the plugin works on the official Firebot.

### Upgrading from 0.8.1

1. Download **firebot-stream-end-credits.js**. In Firebot: **File ▸ Open Data Folder** (on a Mac:
   the **Firebot** menu), open the `scripts` folder, and replace the old file with it.
2. **Quit Firebot completely and reopen it.**

No need to re-import the setup, and no settings to change. The check needs a starting list, which
the plugin takes when Firebot opens and when your stream starts (the setup's **Clear on Stream
Start** event), so gifts are covered from your next stream on.

## [0.8.1] - 2026-12-11

### Fixed

- **The Discord post never gets cut off.** Discord allows 2000 characters per message, and Firebot
  chops anything longer, which could lose the last lines (the raids!) on a busy stream, especially
  with `$gratitudeSummary[discord, all]`. The post now names fewer people per line when it has to
  ("…and 12 more"), so every line always makes it in.

### Added

- **The plugin writes what it does to Firebot's log**, one short line each: every person credited
  (with the running total for repeat tips or cheers), names left out by Never Thank These People,
  events it couldn't find a name in (with the event's field names, never their values), clears,
  each roll of the credits and each Discord post. Firebot starts a new log file every day and keeps
  a week. Find it under **File ▸ Open Logs Folder** and search for `stream-end-credits`.

### Changed

- **Clearer update instructions.** The guide now has its own **Updating to a new version** section:
  replace the file and restart Firebot. Using *Install From File* to update adds another copy of
  the plugin each time, and Firebot keeps running the old version until it restarts.

### Upgrading from 0.8.0

1. Download **firebot-stream-end-credits.js**. In Firebot: **File ▸ Open Data Folder** (on a Mac:
   the **Firebot** menu), open the `scripts` folder, and replace the old file with it.
2. **Quit Firebot completely and reopen it.**
3. If Plugin Manager shows the plugin more than once, keep the **top** one, delete the others
   (**⋮ ▸ Delete**), and restart Firebot once more.

No need to re-import the setup.

## [0.8.0] - 2026-12-10

### Added

- **Tips in the credits and the Discord post.** Tips from **StreamElements**, **Streamlabs** and
  **TipeeeStream**, which Firebot receives through its own integrations, now get a **Tips** section
  with each tipper's name and amount in their currency, e.g. `$25.00`. Tips come right after VIPs.
  Several tips from one person add up to one total. The name is whatever the tipper typed, the same
  name your tip alert shows, so anyone who tipped as "Anonymous" stays anonymous.
- The ready-made setup has a tip event for each of the three services. One you don't use simply
  never fires.
- **Stream End Sequence (OFFLINE Test)** includes a sample tip.
- `tip` is a new built-in credit type for **Stream Credits: Register Event** and **Register Event
  (Manual)**.

### Good to know

- Firebot must be linked to your tip service: **Settings ▸ Integrations ▸ Link**. If your tip alerts
  already run through Firebot, it is.
- Firebot's **Test** button on a StreamElements or Streamlabs tip event sends a fake tip from
  "StreamElements" / "StreamLabs". Those names are on **Never Thank These People**, so the test tip
  won't show in the credits. Use **Stream End Sequence (OFFLINE Test)** to see a tip instead.
- Charity donations (Extra Life, Twitch charity) aren't included yet.

### Upgrading from 0.7.0

1. Download **firebot-stream-end-credits.js**, replace the old file in Firebot's `scripts` folder,
   and restart Firebot. Your settings are kept.
2. Add the tip event, once. Either re-import **stream-end-sequence.firebotsetup** (it replaces the
   Stream Credits events and preset lists with fresh copies, so redo any changes you made to them),
   or add it by hand: in **Events**, open the **Stream Credits** set, click **New Event**, pick your
   tip service's **Donation** event (e.g. *StreamElements: Donation*), add the effect **Stream
   Credits: Register Event**, set **Credit Type** to `tip`, and save.
3. If you'd been crediting tips by hand with a custom type such as `tips`, change it to `tip` so
   they land in the one Tips section.

## [0.7.0] - 2026-12-03

### Added

- **Two new themes: Spectrum Stage and Spectrum Panel** (40 themes now). A neon rainbow
  stream-pack look with its colours measured from the pack: a rainbow wheel frame, a magenta corner
  wedge, pulsing rainbow rings, faceted black shards, a magenta floor glow, light shafts and
  embers. Headings use the pack's blue → magenta → orange → yellow gradient, with a glow in their
  own colours. **Spectrum Stage** fills the screen with the scene and rolls the credits up the
  middle. **Spectrum Panel** puts a big `THANKS FOR / WATCHING` on the left and scrolls the credits
  in a rainbow-framed panel on the right, so it works as an end screen.
- **Keep the Credits Rolling.** A new setting (off by default). When it's on, the credits start
  again from the top when they finish — scroll and slideshow alike — so they can stay up as your
  end screen. While it's on, Credits Ended doesn't fire, so Firebot won't switch OBS to your
  "after the credits" scene; change scene yourself when you're done.

### Changed

- Credit headings and intro/outro titles carry their text in a `data-text` attribute too, so
  themes (and Custom CSS) can draw a copy of the title behind it, e.g. for a glow.

## [0.6.0] - 2026-12-03

### Added

- **Never Thank These People.** A new setting listing Twitch names to leave out of the credits and
  the `$gratitudeSummary` thank-you. Chat bots are usually mods, so they were being thanked as soon
  as they said anything. It comes pre-filled with common bots (StreamElements, Nightbot, Moobot,
  Sery_Bot, Fossabot, Streamlabs, RaidPal and others); add your own or remove any you do want
  thanked. Changes apply straight away, even to people already collected this stream. Upgrading
  needs only the new plugin file — no setup re-import.

### Changed

- Install guide: says that the `Credits` Browser source's URL stays empty until the credits first
  roll, and how to remove a bot from the credits.

## [0.5.0] - 2026-12-02

### Added

- **Web Server Host is now automatic.** Leave it blank (the new default) and the plugin finds this
  computer's network address by itself every time credits are generated — it prefers your real
  Ethernet/Wi-Fi adapter over VPNs and virtual-machine adapters, and a router handing out a new
  address no longer breaks the OBS link. The settings window shows the address it found. (Upgrading
  from 0.4.0 keeps the value you had saved; clear the field to switch to automatic.)

### Changed

- **Now a Firebot plugin — requires Firebot 5.67 or newer.** Firebot 5.67 replaced Startup Scripts
  with Plugins and refuses the old script format (`Only plugins are allowed` in the log, nothing under
  Installed Plugins, no effects or credits page). The script is rewritten against the new plugin API,
  so it loads, shows up under **Settings ▸ Plugins & Scripts**, and its settings are editable again
  via **Configure**. Effect ids, the Credits Ended event, `$gratitudeSummary`, and saved settings are
  unchanged, so existing effect lists and the imported Setup keep working.
- **Credits URLs moved** from `/integrations/stream-end-credits/…` to `/plugins/stream-end-credits/…`
  (Firebot serves plugin routes there). The URL the Generate Credits effect outputs updates
  automatically; only a hand-saved preview link needs changing.
- The **Web Server Host** setting now applies as soon as you save it (it used to need a restart).
- **Simpler settings.** The everyday ones (Theme, Credits Title, Tagline, Scroll Speed) come first,
  the two advanced ones last, all described in plain language.
- **Simpler setup import.** Three questions instead of four. The Discord thank-you and the on-screen
  farewell now arrive switched off as optional extras, so the sequence works straight after import.
- **Install guide rewritten** for a first-time, one-computer setup in five steps, with OBS on a
  second computer as its own short section. README and the setup's own notes rewritten to match.

### Removed

- The **Enabled** setting. Use Firebot's own per-plugin on/off switch instead.

### Fixed

- A blank **Scroll Speed** / **Slideshow Time Per Slide** now falls back to the default (60 px/s,
  5 s) instead of the slowest allowed value.

## [0.4.0] - 2026-07-08

### Changed

- **All 38 themes visually overhauled.** Every look now has a richer scene, a protagonist with a
  living motion beat (Arcade's cabinet plays its attract demo, The Crew's flashlight pans the
  blueprint, Final Round's fighters trade blows, Quest Log's candle flickers, Victory Fanfare's
  slime pet hops…), and hardened name legibility over bright scenery. Theme ids, names, dropdown
  order, and the Classic Film default are unchanged — existing selections keep working.
- **Neon Night Drive rebuilt** as a full OutRun night-drive: rolling striped sun, silhouetted city
  and mountains, a hero coupe on a neon road grid, rushing palms, and twin lasers whose beams
  scissor independently while cycling complementary hues.
- **Three themes redesigned from scratch**: End of Broadcast (a 3 a.m. living room lit only by a
  console TV cycling test bars → PLEASE STAND BY → static), Corkboard (a fairy-lit polaroid memory
  wall at 1 a.m.), and Aurora (vast dancing aurora curtains over a lone silhouetted witness).
- **Signature moments**: Space Crawl recedes to a true vanishing point; Chequered Flag ends on a
  PODIUM FINISH card; Block Party's wall got real bubble-letter graffiti; The Abyss anglerfish
  swims one smooth early pass; Junglist's spectrum pumps like live audio.
- **Accessibility & performance**: `prefers-reduced-motion` now reliably parks every animation,
  and all motion stays compositor-friendly for OBS browser sources at 60fps.
- **THEMES.md** re-shot for every theme, with scene descriptions rewritten to match.

### Added

- **`npm run gen:presets`** — regenerates `src/view/themes/presets.ts` deterministically from the
  theme lab (`prototype/variants/*`), with a drift guard. Contributor-facing; no runtime change.
- **Preview-harness params panel** (prototype) — the ⚙ button / `S` key opens a modal with a theme
  dropdown and every preview lever (mode, speed, jump, slide, bg check, custom CSS…).

## [0.3.0] - 2026-07-03

### Added

- **38 built-in credits themes**, selectable from a new **Theme** startup-script dropdown — no rebuilding. They span cinematic/classic (Classic Film, Space Crawl, Mission Control, Broadway Playbill, Quest Log), retro/synth/terminal (Neon Night Drive, VHS Home Video, Phosphor Terminal, Arcade High Score, Dot Matrix), music/DJ (Roller Disco with a choreographed seven-skater ensemble, On Deck, Warehouse Rave, Deep House (33⅓), Junglist, Block Party, Mainstage, Sunrise Set, Blue Note), gaming (Final Round, Victory Fanfare, Personal Best, Blocklight, Grand Finals, Chequered Flag), cyber/CTF (Digital Rain, Netrunner, Capture the Flag), sci-fi (Close Encounter, The Abyss, Aurora), and cozy/scene looks (Lo-Fi Room, Blue Plate Diner, Corkboard, The Crew, End of Broadcast, Neo-Noir, Silver Nocturne). Each is a self-contained CSS look tuned for OBS's Chromium browser source at 60fps. **Classic Film** stays the default. Browse the whole gallery — with intro/outro screenshots — in [`THEMES.md`](THEMES.md).
- **🎲 Random / Shuffle** theme option — rolls a different (non-default) theme each time the credits view loads, so every stream-end roll can look different.

### Changed

- **Custom CSS now layers *on top of* the selected theme** (it still always wins), so any built-in theme can be tweaked without rebuilding. Any `@import` rule in a theme or your Custom CSS (e.g. a Google Fonts import) is hoisted to the top of the served stylesheet, so imported fonts load instead of being silently dropped.
- **Smoother, judder-free scroll crawl** — the crawl is now snapped to whole device pixels and composited on its own layer, removing the shimmer/stutter that fine details (scanlines, ruled rows, pixel fonts) could show even at a steady frame rate.
- **Default scroll speed is now 60 px/s** (was 70) — exactly one pixel per frame on a 60 Hz display; multiples of your display's refresh rate (60, 120) give the smoothest crawl. The Scroll Speed param is otherwise unchanged.
- The credits **theme stylesheet is now served with `Cache-Control: no-store`**, so changing the Theme param — and the Random option's per-load re-roll — takes effect on the next credits view load without stale caching.
- **Docs:** the README and `docs/INSTALL.md` now cover picking a theme and theme/Custom CSS layering, and a new [`THEMES.md`](THEMES.md) gallery documents all 38 themes with intro/outro screenshots.

## [0.2.0] - 2026-07-01

### Added

- Added a **Watch Streaks** credit type ("streakers"): viewers who share a Twitch watch streak are credited with their streak count, sorted longest-first, with a 🔥 section in the Discord gratitude post. The credits crescendo now closes on New Followers just before the raid finale.
- Importable preset now ships a **Stream Credits** Event Set that wires every credit-capture event — follow, sub, cheer, raid, watch streak, mod/VIP (by role filter), and both gift-sub events — clears the store at stream start, and starts the credits roll on an outgoing raid. Gifted-sub counts stay accurate because Firebot's **Ignore Related Gift Sub Events** setting (`IgnoreSubsequentSubEventsAfterCommunitySub`) is on by default; `docs/INSTALL.md` notes it.

## [0.1.0] - 2026-06-16

First public release.

### Added

- **Credit store** with **Register Event** (automatic from Firebot event metadata, and manual),
  **Generate Credits**, and **Clear Credits** effects; built-in and custom credit types.
- **Credits view** served over Firebot's embedded web server for OBS as a **URL browser source**
  (works across a split host); **scroll** and **slideshow** modes; a live `/view` preview that
  re-renders the current credit store on each request.
- **Film-style credits** — in-code flourish cards (studio-ident intro, "The End" outro), film
  typography; configurable title/tagline; **tunable scroll speed and slideshow timing** via script
  params; fully themeable via a **Custom CSS** param.
- **Credits Ended** custom event for auto-hiding the source when the roll finishes.
- **`$gratitudeSummary`** replace variable: per-type counts, top-N names, or a rich Discord post with
  emoji sections and amounts — including an `all` cap to thank everyone with no truncation.
- Deliberate **gratitude crescendo** ordering shared by the credits view and the Discord post.
- Importable **`stream-end-sequence.firebotsetup`** with two presets: the live sequence and an
  **OFFLINE Test** (no Discord, no farewell) for safe testing.
- End-user **install guide** (`docs/INSTALL.md`) and GitHub Actions for **CI** and **tagged
  releases** (which attach the bundled `.js` and the `.firebotsetup`).

[Unreleased]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.8.3...HEAD
[0.8.3]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.8.2...v0.8.3
[0.8.2]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.8.1...v0.8.2
[0.8.1]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/releases/tag/v0.1.0
