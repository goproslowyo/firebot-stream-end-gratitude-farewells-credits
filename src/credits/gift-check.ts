import { type Log, noLog } from "../log";
import type { CreditStore } from "./store";

/**
 * The **gift check**: a safety net for gifted subs that Firebot never reports as an event.
 *
 * Twitch announces a "Gift 'Em All" as a `gifted_drops_summary` chat notification. Twurple 8.2.0 (in
 * Firebot 5.67.0) throws on that type, so no event fires and the gifter goes unthanked. A normal
 * gift bomb can go missing too: Firebot only fires *Community Subs Gifted* once it has counted every
 * recipient, and (by default) hides the per-recipient events. So the plugin also asks Twitch for the
 * channel's subscriber list when the stream starts and again when the credits roll: a gifted sub on
 * the second list but not the first was gifted this stream. Whatever that finds beyond what the
 * events already credited is added, so nothing is counted twice.
 */

/** The fields read from Twitch's subscriber list (a twurple `HelixSubscription`). */
export interface SubscriptionLike {
  userId: string;
  isGift: boolean;
  gifterDisplayName?: string | null;
}

/** Firebot's name for an anonymous gifter (eventsub-client.ts), so both sources make one credit. */
const ANONYMOUS_GIFTER = "An Anonymous Gifter";

function gifterName(sub: SubscriptionLike): string {
  const name = sub.gifterDisplayName?.trim();
  if (!name || name.toLowerCase() === "ananonymousgifter") {
    return ANONYMOUS_GIFTER;
  }
  return name;
}

/**
 * Gifted subs on `after` that weren't on `before`, counted per gifter (first-seen casing; one count
 * per gifter whatever the casing).
 */
export function giftsSince(
  before: SubscriptionLike[],
  after: SubscriptionLike[],
): Map<string, number> {
  const existing = new Set(before.map((sub) => sub.userId));
  const names = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const sub of after) {
    if (!sub.isGift || existing.has(sub.userId)) {
      continue;
    }
    const name = gifterName(sub);
    const key = name.toLowerCase();
    const shown = names.get(key) ?? name;
    names.set(key, shown);
    counts.set(shown, (counts.get(shown) ?? 0) + 1);
  }
  return counts;
}

/** Default time allowed for each Twitch lookup when the credits roll. */
const DEFAULT_TIMEOUT_MS = 5000;

const TIMED_OUT = Symbol("timed out");

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export class GiftCheck {
  /** The start-of-stream list; `null` when fetching it failed. */
  private start: Promise<SubscriptionLike[] | null> | undefined;

  /**
   * @param fetchSubs Twitch's full subscriber list. Must reject on failure, not return `[]`, or a
   * failed start list would make every existing gifted sub look new.
   */
  constructor(
    private readonly fetchSubs: () => Promise<SubscriptionLike[]>,
    private readonly log: Log = noLog,
    private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS,
  ) {}

  /** Take the start-of-stream list, in the background (called when the credits are cleared). */
  begin(): void {
    this.start = this.fetchSubs().then(
      (subs) => {
        this.log(
          `gift check: noted ${subs.length} current subscriber${subs.length === 1 ? "" : "s"} at the start`,
        );
        return subs;
      },
      (error: unknown) => {
        this.log(`gift check: couldn't get the subscriber list at the start (${describe(error)})`);
        return null;
      },
    );
  }

  /** Compare with the subscriber list now and credit gifted subs the events missed. */
  async addMissedGifts(store: CreditStore): Promise<void> {
    if (!this.start) {
      this.log("gift check: skipped, no subscriber list from the start of the stream");
      return;
    }
    try {
      const before = await withTimeout(this.start, this.timeoutMs);
      if (before === TIMED_OUT || before === null) {
        this.log(
          `gift check: skipped, ${before === null ? "no subscriber list from the start of the stream" : "the start list took too long"}`,
        );
        return;
      }
      const after = await withTimeout(this.fetchSubs(), this.timeoutMs);
      if (after === TIMED_OUT) {
        this.log("gift check: skipped, Twitch took too long to send the subscriber list");
        return;
      }
      const gifts = giftsSince(before, after);
      if (gifts.size === 0) {
        this.log("gift check: no new gifted subs since the start");
        return;
      }
      for (const [gifter, count] of gifts) {
        const caught = store.amountFor("gift-sub", gifter);
        const missing = count - caught;
        if (missing > 0) {
          this.log(
            `gift check: ${gifter} gifted ${count} sub${count === 1 ? "" : "s"} this stream, events caught ${caught}, adding ${missing}`,
          );
          store.addCredit({ type: "gift-sub", username: gifter, amount: missing });
        }
      }
    } catch (error) {
      this.log(`gift check: skipped, couldn't get the subscriber list (${describe(error)})`);
    }
  }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
