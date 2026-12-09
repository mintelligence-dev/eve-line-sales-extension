/**
 * Which language each person sees the bot's cards in.
 *
 * A customer gets the language of their latest message with words in it:
 * Thai when it has any Thai script, English otherwise. Stickers, media,
 * emoji, numbers and `!` commands change nothing. The language is kept per
 * LINE user in the Chat SDK state, so cards sent after a button tap, when
 * there is no text to read, and cards sent days later, such as the booked
 * date, still use it. Until a customer writes a word, the mount's
 * `language.customerDefault` applies.
 *
 * The sales group always gets the mount's `language.salesGroup`.
 */

import { getLineMessageData } from "@mintelligence/chat-adapter-line";
import { detectLanguage, isLanguage, type Language } from "@mintelligence/eve-line-sales-core";
import type { Message } from "chat";
import { state } from "./line";
import { settings } from "./settings";

/** A customer's language outlives any sales cycle, and is renewed each time they write. */
const LANGUAGE_TTL_MS = 365 * 24 * 60 * 60 * 1000;

const languageKey = (userId: string) => `m-intel:lang:${userId}`;

/** The language a message is written in, if it says: text messages only, without LINE emoji. */
export function messageLanguage(message: Message): Language | undefined {
  const data = getLineMessageData(message);
  if (data && data.type !== "text") {
    return undefined;
  }
  return detectLanguage(message.text, data?.emojis ?? []);
}

/** The language a customer's cards use: the one they last wrote in, or the default. */
export async function customerLanguage(userId: string | undefined): Promise<Language> {
  if (userId) {
    await state.connect();
    const saved = await state.get<Language>(languageKey(userId));
    if (isLanguage(saved)) {
      return saved;
    }
  }
  return settings().language.customerDefault;
}

/**
 * Remember the language of a message a customer just wrote, when it says
 * one, and return the language their cards use from now on.
 */
export async function noteCustomerLanguage(userId: string, message: Message): Promise<Language> {
  const language = messageLanguage(message);
  if (!language) {
    return customerLanguage(userId);
  }
  await state.connect();
  await state.set(languageKey(userId), language, LANGUAGE_TTL_MS);
  return language;
}

/** The sales team's language, for the sales group and the Lead. */
export const salesLanguage = (): Language => settings().language.salesGroup;
