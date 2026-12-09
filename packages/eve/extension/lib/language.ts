/**
 * Which language each person sees the bot's cards in.
 *
 * A customer gets the language of their latest message with words in it:
 * Thai when it has any Thai script, English otherwise. Stickers, media,
 * emoji, numbers and `!` commands change nothing, and neither do contact
 * details typed in English by a customer who writes Thai (see
 * `nextLanguage`). The language is kept per LINE user in the Chat SDK state,
 * so cards sent after a button tap, when there is no text to read, and cards
 * sent days later, such as the booked date, still use it. Until a customer
 * writes a word, the mount's `language.customerDefault` applies.
 *
 * The sales group always gets the mount's `language.salesGroup`.
 */

import { getLineMessageData } from "@mintelligence/chat-adapter-line";
import { isLanguage, type Language, nextLanguage } from "@mintelligence/eve-line-sales-core";
import type { Message } from "chat";
import { state } from "./line";
import { settings } from "./settings";

/** A customer's language outlives any sales cycle, and is renewed each time they write. */
const LANGUAGE_TTL_MS = 365 * 24 * 60 * 60 * 1000;

const languageKey = (userId: string) => `m-intel:lang:${userId}`;

/** The language kept for a customer, if they have written a word yet. */
async function savedLanguage(userId: string): Promise<Language | undefined> {
  await state.connect();
  const saved = await state.get<Language>(languageKey(userId));
  return isLanguage(saved) ? saved : undefined;
}

/** The language a customer's cards use: the one they last wrote in, or the default. */
export async function customerLanguage(userId: string | undefined): Promise<Language> {
  return (userId && (await savedLanguage(userId))) || settings().language.customerDefault;
}

/**
 * Remember the language of a message a customer just wrote, and return the
 * language their cards use from now on. Only text messages count, without
 * their LINE emoji.
 */
export async function noteCustomerLanguage(userId: string, message: Message): Promise<Language> {
  const current = await savedLanguage(userId);
  const data = getLineMessageData(message);
  const next = data && data.type !== "text" ? current : nextLanguage(current, message.text, data?.emojis ?? []);
  if (!next) {
    return settings().language.customerDefault;
  }
  await state.set(languageKey(userId), next, LANGUAGE_TTL_MS);
  return next;
}

/**
 * The note that tells the agent which language to answer in, passed as `context`
 * with each customer message: the language the customer's cards use. The
 * instructions and company knowledge are usually written in one language, and
 * without the note the model sometimes answers an English question in Thai.
 */
const REPLY_LANGUAGE_NOTE: Record<Language, string> = {
  en: "[Language: the customer is writing in English. Write your whole answer in English.]",
  th: "[Language: the customer is writing in Thai. Write your whole answer in Thai.]",
};

/** `context` for a customer's turn: which language to answer in. */
export const replyLanguageContext = (language: Language): string[] => [REPLY_LANGUAGE_NOTE[language]];

/** The sales team's language, for the sales group and the Lead. */
export const salesLanguage = (): Language => settings().language.salesGroup;
