/**
 * The ready-made content from the mount's `cards`, which the LINE channel
 * answers without the model.
 */

import type { LineQuickReplyItem } from "@mintelligence/chat-adapter-line";
import { settings } from "./settings";

/** Quick-reply chips for under a message, minus the one that produced it. */
export function followUps(except?: string): LineQuickReplyItem[] {
  return settings().cards.followUps.filter((item) => (item.action as { data?: string }).data !== except);
}
