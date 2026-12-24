# Stream-End Credits — setup guide

Roll movie-style credits at the end of your stream, thanking everyone who followed, subbed, gifted,
cheered, tipped or raided — collected for you automatically while you're live.

**Setup takes about 10 minutes and five steps.** No coding. You can test everything without going
live.

> **One computer or two?** Most people run Firebot and OBS on the same computer — this guide is
> written for that. If your OBS is on a *different* computer, do the same five steps, then read
> [OBS on a different computer](#obs-on-a-different-computer).

## What you need

- **Firebot 5.67 or newer**, signed in to your Twitch account.
- **OBS 28 or newer.**
- These two files from the
  [latest release](https://github.com/goproslowyo/firebot-stream-end-gratitude-farewells-credits/releases/latest):
  - `firebot-stream-end-credits.js` — the plugin
  - `stream-end-sequence.firebotsetup` — a ready-made setup that wires everything for you

---

## Step 1 — Let Firebot control OBS

*Already use Firebot to change OBS scenes? Skip to step 2.*

1. In **OBS**: **Tools ▸ WebSocket Server Settings**. Tick **Enable WebSocket server**, then click
   **Show Connect Info** and keep that window open — you need the **Server Password**.
2. In **Firebot**: **Settings ▸ Integrations**, find **OBS** and click **Configure**.
   - **IP Address:** `localhost`
   - **Port:** `4455`
   - **Password:** the Server Password from OBS
3. Click **Save**.

## Step 2 — Install the plugin

1. In **Firebot**: **Settings ▸ Plugins & Scripts**. (If the banner at the top says plugins are
   disabled, click **Enable**.)
2. Click **Install From File** and choose `firebot-stream-end-credits.js`.

It now shows under **Installed Plugins**. You don't need to change any of its settings.

## Step 3 — Make a credits scene in OBS

1. Add a new **scene** and name it exactly: `Ending Credits Roll`
2. In that scene, add a **Browser** source and name it exactly: `Credits`
3. In the Browser source's settings:
   - **Width** and **Height:** your stream size (usually `1920` and `1080`)
   - Tick **Shutdown source when not visible**
   - Tick **Refresh browser when scene becomes active**
   - Leave the URL as it is. Firebot fills it in each time the credits roll, so until your first
     test it can look empty or wrong — that's normal.
4. Click **OK**.

> **Want sound during the credits?** If your music or microphone are sources inside your other
> scenes, add them to this scene too.

## Step 4 — Import the ready-made setup

1. In **Firebot**, open the **File** menu (on a Mac: the **Firebot** menu) ▸ **Firebot Setups ▸
   Import Firebot Setup…** and choose `stream-end-sequence.firebotsetup`.
2. Firebot asks three questions. If you used the names from step 3, keep the first two answers as
   they are:

   | Firebot asks | Answer |
   |---|---|
   | *In OBS, what is your credits Browser source called?* | `Credits` |
   | *In OBS, which scene shows the credits?* | `Ending Credits Roll` |
   | *Which OBS scene should come up after the credits finish?* | The scene you want to end on — for example `Starting Soon`. Type its name exactly as it appears in OBS. |

3. Finish the import.

## Step 5 — Try it

In **Firebot**, open **Preset Effect Lists** and click the **▶** button next to
**Stream End Sequence (OFFLINE Test)**.

OBS should switch to your credits scene, roll a few sample names (alice, bob, carol…), and then
switch to the scene you chose in step 4. That's the whole thing working. Run it as often as you
like — it never posts anywhere.

> **Only test when you're not live.** The test swaps the names collected so far for the sample
> names. (When your next stream starts, the samples are cleared away by themselves.)

**If nothing happens,** see [Troubleshooting](#troubleshooting).

---

## You're done — here's what happens on stream

- **While you're live**, Firebot quietly collects everyone to thank: new followers, subs, gift subs,
  cheers, tips, raids, watch streaks, and your mods and VIPs (the first time they chat). Common chat bots
  like StreamElements and Nightbot are left out — see **Never Thank These People** below.
- **Bits count however they're spent**: cheers, Power-ups (Gigantify an Emote, On-Screen Celebration,
  Message Effects) and your own custom Power-ups add up to one total per person. Bits spent in Twitch
  extensions aren't counted, because Twitch doesn't report them to Firebot.
- **Gift subs are double-checked.** When the credits roll, the plugin compares your subscriber
  list with the one from the start of the stream, to catch gifts Firebot didn't report. Firebot
  5.67.0 doesn't report Twitch's **Gift 'Em All** button at all. The double-check may catch it; on a
  Mac with Apple Silicon you can also install an unofficial
  [Firebot with the Gift 'Em All fix](https://github.com/goproslowyo/Firebot/releases/tag/v5.67.0-giftfix.1).
- **When you raid someone at the end of your stream**, the credits roll automatically.
- **When the credits finish**, OBS switches to the scene you chose.
- **When your next stream starts**, the list starts fresh.

**Don't end with a raid?** Click **▶** next to **Stream End Sequence** in **Preset Effect Lists**
whenever you want the credits to roll (or set up a hotkey or Stream Deck button that runs it).

---

## Make it yours

In **Firebot**: **Settings ▸ Plugins & Scripts**, then **Configure** on the plugin. Changes are used
the next time the credits roll.

| Setting | What it does |
|---|---|
| **Theme** | The look of the credits. There are 40 — see them all in the [theme gallery](../THEMES.md). **🎲 Random / Shuffle** picks a different one every time. |
| **Credits Title** | The big title on the opening card, usually your channel name. Blank shows "Tonight's Stream". |
| **Credits Tagline** | The small line under the title. Blank shows "Filmed before a live audience". |
| **Scroll Speed** | How fast the credits move. `60` is comfortable; lower is slower. |
| **Seconds Per Slide** | Only for slideshow style (see below). |
| **Keep the Credits Rolling** | Off: the credits roll once, then OBS goes to your "after" scene. On: they start again from the top when they finish, so they can stay up as your end screen — OBS stays on them until you change scene yourself. |
| **Never Thank These People** | Names to leave out of the credits and the Discord thank-you — usually chat bots. Common bots are already listed; add your own (commas or one per line). Takes effect straight away, even for people already collected. |
| **Web Server Host** | Leave blank. |
| **Custom CSS** | Leave blank unless you know CSS. |

**Prefer a slideshow to a scroll?** Open **Preset Effect Lists ▸ Stream End Sequence ▸ ⋯ ▸ Edit**,
click the pencil on **Stream Credits: Generate Credits**, and change **Display Mode** to
**Slideshow**.

---

## Tips

Tips come from StreamElements, Streamlabs or TipeeeStream, not from Twitch, so Firebot has to be
connected to the one you use. If your tip alerts already go through Firebot, it is. If not: in
Firebot, open **Settings ▸ Integrations** and click **Link** next to your tip service.

That's all. Tips show up in the credits and the Discord post with the tipper's name and amount (for
example **Skittle $25.00**), right after your VIPs. Several tips from one person are added together.
The name is whatever the tipper typed, the same name your tip alert shows on stream, so someone who
tipped as "Anonymous" stays anonymous.

**Imported the setup before version 0.8.0?** Add the tip event yourself, once: in **Events**, open
the **Stream Credits** set and click **New Event**. For **Event**, pick your tip service's
**Donation** (for example *StreamElements: Donation*). Under **Effects**, add **Stream Credits:
Register Event**, set **Credit Type** to `tip`, and save. (Or re-import the setup, which adds all
three.)

> Firebot's **Test** button on a StreamElements or Streamlabs tip event sends a fake tip from
> "StreamElements" or "StreamLabs". Those names are on **Never Thank These People**, so the test tip
> won't appear in the credits. Use **Stream End Sequence (OFFLINE Test)** instead; it includes a
> sample tip.

## Optional extras

Both are included but switched off, so nothing surprising happens on your first stream. To turn one
on: **Preset Effect Lists ▸ Stream End Sequence ▸ ⋯ ▸ Edit**, click the **⋮** next to the effect,
and choose **Enable Effect**.

### A thank-you post in Discord

Posts a message to your Discord when the credits roll, like:
`🎁 Gift subs: gail (20 subs)` · `🚀 Raids: boss (412 viewers)`

1. **In Discord**, give Firebot a way to post: open the channel's settings (**Edit Channel**) ▸
   **Integrations** ▸ **Webhooks** ▸ **New Webhook**, then click **Copy Webhook URL**. (You need to
   be allowed to manage the server or channel.)
2. **In Firebot**: **Settings ▸ Integrations ▸ Discord ▸ Configure**. Under **Saved Channels**, add
   a channel: give it a name you'll recognise and paste the webhook URL. Save.
3. Enable the **Send Discord Message** effect (as above), click its pencil, and pick that channel.

> This posts for real every time **Stream End Sequence** runs. Test with the **OFFLINE Test**
> version — it never posts.

The post has a line for everything there was that stream: mods, VIPs, tips, subs, cheers, gift subs,
watch streaks, followers, your own credit types, and raids. Discord allows 2000 characters per
message, so on a busy stream each line names the top few and ends with "…and 12 more"; every line
still makes it in.

### A goodbye message on screen

Shows a short "Thanks for watching" message over the credits.

1. Enable the **Show HTML** effect (as above). Click its pencil to change the wording.
2. It appears on your Firebot overlay, which OBS shows through a Browser source. In the
   `Ending Credits Roll` scene, above `Credits`, add a **Browser** source with the URL
   `http://localhost:7472/overlay/` and your stream size (`1920` × `1080`). If you already have a
   Firebot overlay source in another scene, you can add that same source here instead.

---

## OBS on a different computer

Do steps 1–5 above, with these differences:

1. **Step 1 (Firebot ▸ OBS):** instead of `localhost`, type the **OBS computer's address** — it's
   shown as **Server IP** in OBS's **Show Connect Info** window.
2. **Allow the two computers to talk** (both are one-time firewall prompts or rules):
   - On the **OBS computer**, allow incoming connections on port **4455** (so Firebot can control
     OBS).
   - On the **Firebot computer**, allow incoming connections on port **7472** (so OBS can load the
     credits).
3. **Check it:** on the **OBS computer**, open a web browser and go to
   `http://FIREBOT-COMPUTER-ADDRESS:7472/plugins/stream-end-credits/view`
   You should see a (probably empty) credits page. If you do, you're set.

Good to know:

- **You don't need to type the Firebot computer's address into the plugin.** It finds it by itself
  each time the credits roll, even if your router changes it. (The **Configure** window shows the
  address it found, next to **Web Server Host**.)
- Both computers must be on the same home network. Never open these ports to the internet.
- Using the **goodbye message** extra? Its overlay Browser source in OBS needs the Firebot
  computer's address too, e.g. `http://FIREBOT-COMPUTER-ADDRESS:7472/overlay/`.

---

## Updating to a new version

1. Download the new `firebot-stream-end-credits.js`.
2. In Firebot: **File ▸ Open Data Folder** (on a Mac: the **Firebot** menu), open the `scripts`
   folder, and **replace the old file** with the new one.
3. **Quit Firebot completely and open it again.** Until you do, Firebot keeps running the old
   version, even though Plugin Manager already shows the new version number.

Your settings are kept. The release notes say if there's anything else to do, such as adding a new
event.

> ⚠️ **Don't update with *Install From File*.** Each time you do, Firebot adds *another copy* of the
> plugin with default settings, and the old version keeps running until you restart. (The **⋮ ▸
> Update** button doesn't work either: Firebot refuses a new file with the same name.)
>
> **Already have several copies in Plugin Manager?** Keep the **top** one (it has your settings and
> is the one Firebot runs), delete the others with **⋮ ▸ Delete**, then quit and reopen Firebot.

## Troubleshooting

| What you see | What to check |
|---|---|
| **OBS doesn't switch scenes** | Firebot isn't connected to OBS. Redo step 1 — the password is the usual culprit. OBS must be open. |
| **OBS switches, but the credits are blank** | The Browser source must be named exactly `Credits` and be inside the credits scene (step 3). On two computers, do the browser check in [OBS on a different computer](#obs-on-a-different-computer). |
| **The credits start halfway through, or it switches back too early** | Tick **Shutdown source when not visible** on the `Credits` Browser source (step 3). |
| **It never switches back after the credits** | The "scene to show after" name doesn't match OBS. Fix it in **Events ▸ Stream Credits ▸ Return to scene when credits end**. |
| **A bot shows up in the credits** | Add its Twitch name to **Never Thank These People** (see [Make it yours](#make-it-yours)). It disappears straight away, no restart needed. |
| **Tips don't show up** | Check, in order: you restarted Firebot after updating; Firebot is linked to your tip service (**Settings ▸ Integrations**) and the tip appears in Firebot's **Activity Feed**; **Events ▸ Stream Credits** has the **Tip** event for that service (imported the setup before 0.8.0? see [Tips](#tips)); and you aren't testing with the event's **Test** button (its fake tip is from a bot name, so it's left out). |
| **Nobody shows up in the credits** | In **Events**, make sure the **Stream Credits** set is switched on. Only things that happen while Firebot is running and connected are collected. |
| **The plugin's effects are missing in Firebot** | You need Firebot **5.67 or newer**, with plugins enabled (step 2). |
| **A test posted to Discord** | You ran **Stream End Sequence** with the Discord extra on. Use **Stream End Sequence (OFFLINE Test)** for testing. |
| **The plugin shows up several times in Plugin Manager** | It was updated with *Install From File*. See [Updating to a new version](#updating-to-a-new-version). |
| **Something new from an update doesn't work** | Quit Firebot completely and reopen it. Firebot keeps running the old version until it restarts. |
| **Still stuck?** | Firebot's log says what the plugin did: **File ▸ Open Logs Folder** (on a Mac: the **Firebot** menu), open today's file and search for `stream-end-credits`. There's a line for each person credited (or left out), each roll of the credits, and each Discord post. Send that part along when you ask for help. |
| **Upgraded Firebot and the plugin vanished** | See "Upgrading from 0.4.0 or earlier" below. |

---

## More detail (you probably don't need this)

<details>
<summary>What the setup adds to Firebot</summary>

- **Preset Effect Lists**
  - **Stream End Sequence** — builds the credits, points your `Credits` Browser source at them,
    switches to your credits scene. (Plus the two optional extras, switched off.)
  - **Stream End Sequence (OFFLINE Test)** — the same with sample names, no extras.
- **Events ▸ Stream Credits** — one event per thing to thank (follow, sub, gift subs, cheer, tip
  from StreamElements / Streamlabs / TipeeeStream, raid, watch streak, mod arrived, VIP arrived), plus: clear the list when your stream starts, roll the
  credits when you start a raid, and switch scenes when the credits end.

Everything is ordinary Firebot events and effects, so you can open and change any of it.
</details>

<details>
<summary>Thanking someone by hand, or adding your own credit types</summary>

Use the **Stream Credits: Register Event (Manual)** effect anywhere in Firebot (a command, a channel
reward, a hotkey). Give it a **Credit Type**, a **Username** and an optional **Amount**. The built-in
types are `follow`, `sub`, `gift-sub`, `cheer`, `tip`, `raid`, `watch-streak`, `mod` and `vip`; anything
else you type (say `Artist` or `Clip of the night`) becomes its own titled section in the credits.

To credit people automatically from another Firebot event, add **Stream Credits: Register Event** to
that event and pick the matching type.
</details>

<details>
<summary>Only thank long watch streaks</summary>

Open **Events ▸ Stream Credits ▸ Watch Streak** and add Firebot's **Watch Streak Count** filter (for
example, 5 or more).
</details>

<details>
<summary>Gift sub counts</summary>

The setup listens to both of Firebot's gift-sub events. Counts stay correct as long as Firebot's
**Settings ▸ Triggers ▸ Ignore Related Gift Sub Events** stays on (it is on by default).
</details>

<details>
<summary>Using <code>$gratitudeSummary</code> in your own messages</summary>

Type it into any Firebot text box:

| You type | You get |
|---|---|
| `$gratitudeSummary` | Counts only: `Followers: 1, Subscribers: 1, Cheers: 1` |
| `$gratitudeSummary[names]` | Up to 5 names per type |
| `$gratitudeSummary[names, 3]` | Up to 3 names per type, then "…and X more" |
| `$gratitudeSummary[discord]` | The ready-made Discord post, with emoji and amounts |
| `$gratitudeSummary[discord, all]` | The Discord post naming everyone |
</details>

<details>
<summary>Styling with Custom CSS</summary>

Custom CSS is layered on top of whichever theme you picked, and always wins. For example:

```css
:root { --credits-color: #ffd54a; --credits-font: "Comic Sans MS", cursive; }
.credits-block__title { text-transform: uppercase; }
```
</details>

<details>
<summary>Upgrading from 0.4.0 or earlier</summary>

Firebot 5.67 replaced "Startup Scripts" with "Plugins", and versions up to 0.4.0 stopped loading
(nothing shows under Installed Plugins).

1. In Firebot: **File ▸ Open Data Folder** (on a Mac: the **Firebot** menu), open the `scripts` folder, and replace the old
   `firebot-stream-end-credits.js` with the new one. Restart Firebot. Your settings carry over.
   (Don't use *Install From File* for this upgrade — it would add a second copy.)
2. The old **Enabled** setting is gone — use the plugin's **⋮** menu ▸ **Disable** instead.
3. If you saved the credits preview link anywhere, change `/integrations/` in it to `/plugins/`.
   Nothing else needs changing.
</details>


<details>
<summary>Building everything by hand instead of importing</summary>

Make a preset effect list with, in order:

1. **Stream Credits: Generate Credits**
2. **Set OBS Browser Source URL** — your `Credits` source, URL `$effectOutput[creditsUrl]`
3. **Change OBS Scene** — your credits scene

Then add an event on **Stream-End Credits ▸ Credits Ended** that changes to the scene you want
afterwards, **Stream Credits: Register Event** on each Twitch event you want to thank, and
**Stream Credits: Clear Credits** on **Stream Online**.
</details>

<details>
<summary>Building from source (developers)</summary>

`npm install`, then `npm run build`. The plugin is written to `dist/firebot-stream-end-credits.js`;
the setup file is `presets/stream-end-sequence.firebotsetup`.
</details>
