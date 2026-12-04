/**
 * The **never-thank list**: Twitch names left out of the credits and the gratitude summary. Chat
 * bots are usually mods, so without this they get thanked as soon as they say anything.
 */

/** Common Twitch chat and stream bots, used as the setting's default. */
export const DEFAULT_NEVER_THANK = [
  "StreamElements",
  "Nightbot",
  "Moobot",
  "Sery_Bot",
  "Fossabot",
  "Streamlabs",
  "WizeBot",
  "BotRixOficial",
  "SoundAlerts",
  "Blerp",
  "KofiStreamBot",
  "StreamStickers",
  "PokemonCommunityGame",
  "RaidPal",
  "CommanderRoot",
].join(", ");

/**
 * Turns the setting's text into lowercase names. Names may be separated by commas, spaces or new
 * lines, and a leading `@` is ignored. `null`/`undefined` (never saved) means the default list.
 */
export function parseNeverThank(text: string | null | undefined): Set<string> {
  const source = text ?? DEFAULT_NEVER_THANK;
  const names = source
    .split(/[\s,;]+/)
    .map((name) => name.replace(/^@/, "").trim().toLowerCase())
    .filter((name) => name.length > 0);
  return new Set(names);
}
