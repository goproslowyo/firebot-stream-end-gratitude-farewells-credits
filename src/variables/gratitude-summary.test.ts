import { CreditStore } from "../credits/store";
import type { Credit } from "../credits/types";
import {
  GRATITUDE_DISCORD_HEADER,
  GRATITUDE_SUMMARY_HANDLE,
  buildGratitudeSummaryVariable,
  formatGratitudeDiscord,
  formatGratitudeSummary,
} from "./gratitude-summary";

type Variable = ReturnType<typeof buildGratitudeSummaryVariable>;
const trigger = {} as Parameters<Variable["evaluator"]>[0];

function evaluate(store: CreditStore, ...args: unknown[]): string {
  const variable = buildGratitudeSummaryVariable(store);
  return variable.evaluator(trigger, ...args) as string;
}

describe("formatGratitudeSummary", () => {
  it("returns an empty string for an empty store", () => {
    expect(formatGratitudeSummary([], { includeNames: false, maxNames: 5 })).toBe("");
  });

  it("counts-only: one segment per type, empty types omitted", () => {
    const credits: Credit[] = [
      { type: "follow", username: "alice" },
      { type: "follow", username: "bob" },
      { type: "sub", username: "carol" },
    ];
    expect(formatGratitudeSummary(credits, { includeNames: false, maxNames: 5 })).toBe(
      "Subscribers: 1, Followers: 2",
    );
  });

  it("names: lists names per type", () => {
    const credits: Credit[] = [
      { type: "follow", username: "alice" },
      { type: "follow", username: "bob" },
    ];
    expect(formatGratitudeSummary(credits, { includeNames: true, maxNames: 5 })).toBe(
      "Followers: alice, bob",
    );
  });

  it("names: truncates with “…and X more” past the cap", () => {
    const credits: Credit[] = ["a", "b", "c", "d"].map((u) => ({ type: "follow", username: u }));
    expect(formatGratitudeSummary(credits, { includeNames: true, maxNames: 2 })).toBe(
      "Followers: a, b, …and 2 more",
    );
  });
});

describe("formatGratitudeDiscord", () => {
  it("returns an empty string for an empty store", () => {
    expect(formatGratitudeDiscord([], { maxNames: 5 })).toBe("");
  });

  it("emits a warm header + per-type emoji sections with amounts, in crescendo order", () => {
    const credits: Credit[] = [
      { type: "follow", username: "alice" },
      { type: "follow", username: "bob" },
      { type: "cheer", username: "carol", amount: 500 },
      { type: "gift-sub", username: "dave", amount: 10 },
      { type: "raid", username: "erin", amount: 200 },
    ];
    expect(formatGratitudeDiscord(credits, { maxNames: 5 })).toBe(
      [
        GRATITUDE_DISCORD_HEADER,
        "🎉 **Cheers:** **carol** (500 bits)",
        "🎁 **Gift subs:** **dave** (10 subs)",
        "👋 **New followers:** alice, bob",
        "🚀 **Raids:** **erin** (200 viewers)",
      ].join("\n"),
    );
  });

  it("tip: 💸 section right after VIPs with amounts in their currency", () => {
    const credits: Credit[] = [
      { type: "cheer", username: "carol", amount: 500 },
      { type: "tip", username: "small_tip", amount: 3, moneyFormat: "$#" },
      { type: "tip", username: "big", amount: 25.5, moneyFormat: "$#" },
      { type: "vip", username: "v" },
    ];
    expect(formatGratitudeDiscord(credits, { maxNames: 5 })).toBe(
      [
        GRATITUDE_DISCORD_HEADER,
        "💎 **VIPs:** v",
        "💸 **Tips:** **big** ($25.50), **small\\_tip** ($3.00)",
        "🎉 **Cheers:** **carol** (500 bits)",
      ].join("\n"),
    );
  });

  it("has a section for every kind of thanks, in crescendo order", () => {
    const credits: Credit[] = [
      { type: "raid", username: "raider", amount: 30 },
      { type: "follow", username: "follower" },
      { type: "watch-streak", username: "streaker", amount: 7 },
      { type: "gift-sub", username: "gifter", amount: 5 },
      { type: "cheer", username: "cheerer", amount: 100 },
      { type: "sub", username: "subber" },
      { type: "tip", username: "tipper", amount: 10, moneyFormat: "$#" },
      { type: "vip", username: "vipper" },
      { type: "mod", username: "modder" },
      { type: "art-share", username: "artist" },
    ];
    expect(formatGratitudeDiscord(credits, { maxNames: 5 })).toBe(
      [
        GRATITUDE_DISCORD_HEADER,
        "🛡️ **Moderators:** modder",
        "💎 **VIPs:** vipper",
        "💸 **Tips:** **tipper** ($10.00)",
        "⭐ **New subs:** subber",
        "🎉 **Cheers:** **cheerer** (100 bits)",
        "🎁 **Gift subs:** **gifter** (5 subs)",
        "🔥 **Watch streaks:** **streaker** (7 streams)",
        "👋 **New followers:** follower",
        "✨ **Art Share:** artist",
        "🚀 **Raids:** **raider** (30 viewers)",
      ].join("\n"),
    );
  });

  // Firebot cuts Discord messages at 1999 characters, which would chop off the last sections
  // (the raid finale) mid-name. The post shortens each section's list instead, so every section stays.
  it("fits Discord's 2000-character limit by naming fewer people, never dropping a section", () => {
    const many = (type: string, n: number): Credit[] =>
      Array.from({ length: n }, (_, i) => ({ type, username: `${type}_viewer_number_${i}` }));
    const credits: Credit[] = [
      ...many("follow", 80),
      ...many("sub", 40),
      ...many("mod", 10),
      { type: "raid", username: "the_raider", amount: 50 },
    ];
    const out = formatGratitudeDiscord(credits, { maxNames: Number.POSITIVE_INFINITY });
    expect(out.length).toBeLessThanOrEqual(2000);
    expect(out).toContain("🛡️ **Moderators:**");
    expect(out).toContain("⭐ **New subs:**");
    expect(out).toContain("👋 **New followers:**");
    expect(out).toContain("🚀 **Raids:** **the\\_raider** (50 viewers)");
    expect(out).toMatch(/New followers:.*…and \d+ more/);
  });

  it("keeps everyone when the full list already fits", () => {
    const credits: Credit[] = ["a", "b", "c", "d", "e", "f", "g"].map((u) => ({
      type: "follow",
      username: u,
    }));
    expect(formatGratitudeDiscord(credits, { maxNames: Number.POSITIVE_INFINITY })).toContain(
      "👋 **New followers:** a, b, c, d, e, f, g",
    );
  });

  it("pluralizes singular amounts", () => {
    const credits: Credit[] = [
      { type: "gift-sub", username: "g", amount: 1 },
      { type: "raid", username: "r", amount: 1 },
    ];
    const out = formatGratitudeDiscord(credits, { maxNames: 5 });
    expect(out).toContain("**g** (1 sub)");
    expect(out).toContain("**r** (1 viewer)");
  });

  it("lists the biggest contributors first within a section", () => {
    const credits: Credit[] = [
      { type: "cheer", username: "small", amount: 100 },
      { type: "cheer", username: "big", amount: 250 },
    ];
    expect(formatGratitudeDiscord(credits, { maxNames: 5 })).toContain(
      "🎉 **Cheers:** **big** (250 bits), **small** (100 bits)",
    );
  });

  it("caps each section with “…and X more”", () => {
    const credits: Credit[] = ["a", "b", "c", "d"].map((u) => ({ type: "follow", username: u }));
    expect(formatGratitudeDiscord(credits, { maxNames: 2 })).toContain(
      "👋 **New followers:** a, b, …and 2 more",
    );
  });

  it("escapes Discord markdown in usernames so underscores survive", () => {
    const credits: Credit[] = [
      { type: "follow", username: "holms_b" },
      { type: "gift-sub", username: "orbitalgun__", amount: 5 },
    ];
    const out = formatGratitudeDiscord(credits, { maxNames: 5 });
    expect(out).toContain("👋 **New followers:** holms\\_b");
    expect(out).toContain("🎁 **Gift subs:** **orbitalgun\\_\\_** (5 subs)");
    // The raw (unescaped) underscores must not appear — that is the Discord-mangling bug.
    expect(out).not.toContain("holms_b");
    expect(out).not.toContain("orbitalgun__");
  });

  it("watch-streak: 🔥 section with 'N streams' amounts, longest first, singular for 1", () => {
    const credits: Credit[] = [
      { type: "watch-streak", username: "alice", amount: 12 },
      { type: "watch-streak", username: "bob", amount: 1 },
    ];
    expect(formatGratitudeDiscord(credits, { maxNames: 5 })).toContain(
      "🔥 **Watch streaks:** **alice** (12 streams), **bob** (1 stream)",
    );
  });
});

describe("$gratitudeSummary variable", () => {
  it("defines the expected handle and text output", () => {
    const variable = buildGratitudeSummaryVariable(new CreditStore());
    expect(variable.definition.handle).toBe(GRATITUDE_SUMMARY_HANDLE);
    expect(variable.definition.possibleDataOutput).toContain("text");
  });

  it("defaults to counts-only from the current store", () => {
    const store = new CreditStore();
    store.addCredit({ type: "follow", username: "alice" });
    store.addCredit({ type: "cheer", username: "bob", amount: 100 });
    expect(evaluate(store)).toBe("Cheers: 1, Followers: 1");
  });

  it("includes names when called with the names argument", () => {
    const store = new CreditStore();
    store.addCredit({ type: "follow", username: "alice" });
    store.addCredit({ type: "follow", username: "bob" });
    expect(evaluate(store, "names")).toBe("Followers: alice, bob");
  });

  it("honours a numeric truncation cap argument", () => {
    const store = new CreditStore();
    for (const u of ["a", "b", "c"]) {
      store.addCredit({ type: "follow", username: u });
    }
    expect(evaluate(store, "names", "1")).toBe("Followers: a, …and 2 more");
  });

  it("emits the rich Discord post with the discord argument", () => {
    const store = new CreditStore();
    store.addCredit({ type: "follow", username: "alice" });
    store.addCredit({ type: "raid", username: "bob", amount: 50 });
    const out = evaluate(store, "discord");
    expect(out).toContain(GRATITUDE_DISCORD_HEADER);
    expect(out).toContain("👋 **New followers:** alice");
    expect(out).toContain("🚀 **Raids:** **bob** (50 viewers)");
  });

  it("caps Discord sections with a numeric argument", () => {
    const store = new CreditStore();
    for (const u of ["a", "b", "c"]) {
      store.addCredit({ type: "follow", username: u });
    }
    expect(evaluate(store, "discord", "1")).toContain("👋 **New followers:** a, …and 2 more");
  });

  it("lists everyone in Discord mode with the 'all' cap (no truncation)", () => {
    const store = new CreditStore();
    for (const u of ["a", "b", "c", "d", "e", "f"]) {
      store.addCredit({ type: "follow", username: u });
    }
    const out = evaluate(store, "discord", "all");
    expect(out).toContain("👋 **New followers:** a, b, c, d, e, f");
    expect(out).not.toContain("more");
  });

  it("lists everyone in names mode with the 'all' cap", () => {
    const store = new CreditStore();
    for (const u of ["a", "b", "c", "d", "e", "f"]) {
      store.addCredit({ type: "follow", username: u });
    }
    expect(evaluate(store, "names", "all")).toBe("Followers: a, b, c, d, e, f");
  });
});
