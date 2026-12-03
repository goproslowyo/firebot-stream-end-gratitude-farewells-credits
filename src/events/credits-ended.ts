import type { EventSource } from "@crowbartools/firebot-types";

/** Event source + event ids for the **Credits Ended** custom Firebot event. */
export const CREDITS_EVENT_SOURCE_ID = "stream-end-credits";
export const CREDITS_ENDED_EVENT_ID = "credits-ended";

/**
 * The Credits Ended event source, registered through the plugin's `registers.eventSources`. Users
 * attach effects (e.g. "Toggle OBS Source Visibility → Hide") to this event to auto-hide the credits
 * browser source when the roll finishes.
 */
export const CREDITS_EVENT_SOURCE: EventSource = {
  id: CREDITS_EVENT_SOURCE_ID,
  name: "Stream-End Credits",
  events: [
    {
      id: CREDITS_ENDED_EVENT_ID,
      name: "Credits Ended",
      description: "Fires when the credits finish rolling (end of the scroll, or the last slide).",
    },
  ],
};

/** The slice of Firebot's plugin events API used to fire an event (injectable for tests). */
export interface EventTrigger {
  trigger(sourceId: string, eventId: string, meta?: Record<string, unknown>): unknown;
}

/** Fire the Credits Ended event (called when the credits view signals completion). */
export function emitCreditsEnded(
  events: EventTrigger,
  meta: Record<string, unknown> = {},
): unknown {
  return events.trigger(CREDITS_EVENT_SOURCE_ID, CREDITS_ENDED_EVENT_ID, meta);
}
