import {
  CREDITS_ENDED_EVENT_ID,
  CREDITS_EVENT_SOURCE,
  CREDITS_EVENT_SOURCE_ID,
  emitCreditsEnded,
} from "./credits-ended";

describe("Credits Ended event", () => {
  it("defines an event source exposing the Credits Ended event", () => {
    expect(CREDITS_EVENT_SOURCE.id).toBe(CREDITS_EVENT_SOURCE_ID);
    expect(CREDITS_EVENT_SOURCE.events.map((e) => e.id)).toContain(CREDITS_ENDED_EVENT_ID);
  });

  it("fires the Credits Ended event with metadata", () => {
    const calls: Array<{ sourceId: string; eventId: string; meta: unknown }> = [];
    const events = {
      trigger(sourceId: string, eventId: string, meta?: Record<string, unknown>) {
        calls.push({ sourceId, eventId, meta });
      },
    };

    emitCreditsEnded(events, { generationId: "gen-1" });

    expect(calls).toEqual([
      {
        sourceId: CREDITS_EVENT_SOURCE_ID,
        eventId: CREDITS_ENDED_EVENT_ID,
        meta: { generationId: "gen-1" },
      },
    ]);
  });
});
