import { DEFAULT_NEVER_THANK, parseNeverThank } from "./never-thank";

describe("parseNeverThank", () => {
  it("splits on commas, spaces and new lines, lowercases, and drops a leading @", () => {
    expect(parseNeverThank("Nightbot, @Sery_Bot\nraidpal  moobot;")).toEqual(
      new Set(["nightbot", "sery_bot", "raidpal", "moobot"]),
    );
  });

  it("treats an empty setting as nobody left out", () => {
    expect(parseNeverThank("")).toEqual(new Set());
    expect(parseNeverThank("  \n ")).toEqual(new Set());
  });

  it("uses the default bots when the setting was never saved", () => {
    expect(parseNeverThank(null)).toEqual(parseNeverThank(DEFAULT_NEVER_THANK));
    expect(parseNeverThank(undefined)).toContain("streamelements");
  });

  it("includes the bots people see most often by default", () => {
    const defaults = parseNeverThank(DEFAULT_NEVER_THANK);
    for (const bot of ["streamelements", "nightbot", "sery_bot", "raidpal"]) {
      expect(defaults).toContain(bot);
    }
  });
});
