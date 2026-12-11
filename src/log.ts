/**
 * One line to Firebot's log (`[Plugin: …]`-prefixed by Firebot). Firebot rotates its log files
 * daily and keeps 7 days, so the plugin logs one short line per thing that happens (a credit, a
 * left-out name, a clear, a roll, a Discord post), never per-frame or per-request chatter.
 */
export type Log = (message: string) => void;

/** For tests and for code that runs before Firebot hands over its logger. */
export const noLog: Log = () => {};
