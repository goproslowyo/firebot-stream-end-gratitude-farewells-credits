# The ready-made Firebot Setup

`stream-end-sequence.firebotsetup` wires the whole end-of-stream sequence into Firebot for you, so
you don't have to build it by hand. **Follow [docs/INSTALL.md](../docs/INSTALL.md)** — importing this
file is step 4 of that guide.

## What it adds

**Preset Effect Lists**

- **Stream End Sequence** — the real one. Builds the credits, points your OBS Browser source at
  them, and switches to your credits scene.
- **Stream End Sequence (OFFLINE Test)** — the same thing with sample names. Run it to check
  everything works; it never posts anywhere. Don't run it while you're live: it swaps the names
  collected so far for the samples.

**Events ▸ Stream Credits** (one event set, switched on)

- One event for each thing to thank: follows, subs, gift subs, cheers, tips (StreamElements,
  Streamlabs and TipeeeStream), incoming raids, watch streaks, and mods and VIPs arriving. A tip
  event for a service you don't use simply never fires.
- **Clear on Stream Start** — each stream begins with an empty list.
- **Start Credits Roll on Outgoing Raid** — runs **Stream End Sequence** when you raid someone.
- **Return to scene when credits end** — switches OBS to the scene you chose when the roll finishes.

## Import it

1. Install the plugin first (the setup uses effects the plugin adds).
2. In Firebot: **File ▸ Firebot Setups ▸ Import Firebot Setup…** (on a Mac it's under the **Firebot**
   menu) and pick the file.
3. Answer three questions — keep the suggested answers if you used the names from the guide:
   - *In OBS, what is your credits Browser source called?* (suggested: `Credits`)
   - *In OBS, which scene shows the credits?* (suggested: `Ending Credits Roll`)
   - *Which OBS scene should come up after the credits finish?* (suggested: `Starting Soon`)

You can change any of these later by opening the effect and picking from its dropdown.

## Optional extras (switched off until you want them)

**Stream End Sequence** also contains two effects that are disabled by default:

- **Send Discord Message** — posts `$gratitudeSummary[discord]`, a thank-you naming everyone, to a
  Discord channel you pick.
- **Show HTML** — a short goodbye message on your Firebot overlay.

To use one: **Preset Effect Lists ▸ Stream End Sequence ▸ ⋯ ▸ Edit**, click the **⋮** next to the
effect and choose **Enable Effect**. The guide's
[Optional extras](../docs/INSTALL.md#optional-extras) section walks through both.

> ⚠️ Once the Discord effect is on, **Stream End Sequence** posts to Discord every time it runs.
> Always test with the **OFFLINE Test** version.

Everything here is ordinary Firebot events and effects — open them and change whatever you like.
