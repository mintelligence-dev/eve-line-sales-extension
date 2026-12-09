/**
 * The ready-made content from the mount's `cards`, which the LINE channel
 * answers without the model, in the customer's language: the English
 * versions in `cards.en` for English, falling back to the default content.
 */

import type { LineFlexMessage, LineQuickReplyItem } from "@mintelligence/chat-adapter-line";
import { type Language, localized, localizedEntries } from "@mintelligence/eve-line-sales-core";
import type { CardElement } from "chat";
import { settings } from "./settings";

const cards = () => settings().cards;

/** The card sent the first time someone writes. */
export const welcomeCard = (language: Language): CardElement =>
  localized(language, cards().welcome, cards().en?.welcome);

/** Every card sent at once for a button or chip, by action ID. */
export const infoCards = (language: Language): Record<string, LineFlexMessage> =>
  localizedEntries(language, cards().info, cards().en?.info);

/** The card for a button or chip, if it opens one. */
export const infoCard = (actionId: string, language: Language): LineFlexMessage | undefined =>
  infoCards(language)[actionId];

/** The question behind an "Ask more" button, if it has one. */
export const askPrompt = (actionId: string, language: Language): string | undefined =>
  localizedEntries(language, cards().askPrompts, cards().en?.askPrompts)[actionId];

/** Quick-reply chips for under a message, minus the one that produced it. */
export function followUps(language: Language, except?: string): LineQuickReplyItem[] {
  return localized(language, cards().followUps, cards().en?.followUps).filter(
    (item) => (item.action as { data?: string }).data !== except
  );
}
