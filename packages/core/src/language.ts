/**
 * The languages the bot shows its cards in, and how to tell which one a
 * customer writes in. Only display text follows the language: values saved to
 * Salesforce, such as topics and reference codes, are the same in both.
 */

export const LANGUAGES = ["th", "en"] as const;

/** `th` for Thai, `en` for English. */
export type Language = (typeof LANGUAGES)[number];

export const isLanguage = (value: unknown): value is Language => value === "th" || value === "en";

/** A stretch of text to leave out, such as a LINE emoji's placeholder "(love)". */
export interface TextSpan {
  index: number;
  length: number;
}

const THAI_SCRIPT = /[฀-๿]/;
const LETTER = /\p{L}/u;
/** Links and email addresses: letters, but no sign of the language around them. */
const ADDRESSES = /(?:https?:\/\/|www\.)\S+|[^\s@]+@[^\s@]+\.[^\s@]+/giu;

/**
 * The language a customer wrote a message in: Thai when it has any Thai
 * script, English when it has other letters.
 *
 * Undefined when the message says nothing about the language, so the last
 * one known still applies: only emoji, numbers, punctuation, links or email
 * addresses, or a `!` command.
 *
 * @param ignore stretches of the text that are not the customer's words, such
 *   as LINE emoji placeholders
 */
export function detectLanguage(text: string, ignore: readonly TextSpan[] = []): Language | undefined {
  const words = [...ignore]
    .sort((a, b) => b.index - a.index)
    .reduce((rest, span) => `${rest.slice(0, span.index)} ${rest.slice(span.index + span.length)}`, text)
    .trim();
  if (!words || words.startsWith("!")) {
    return undefined;
  }
  if (THAI_SCRIPT.test(words)) {
    return "th";
  }
  return LETTER.test(words.replace(ADDRESSES, " ")) ? "en" : undefined;
}

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/u;
const NUMBER_RUN = /\+?\d[\d\s().-]*\d/gu;

/** Whether a message gives contact details: an email address, or a phone number of 9 digits or more. */
export function hasContactDetails(text: string): boolean {
  return EMAIL.test(text) || [...text.matchAll(NUMBER_RUN)].some(([run]) => run.replace(/\D/g, "").length >= 9);
}

/**
 * The language to keep for a customer after their message: the one it is
 * written in, or the current one when it says nothing.
 *
 * Once the language is known, a message with contact details and no Thai
 * script, such as "Somchai Jaidee, Acme, 081-234-5678", keeps it: customers
 * who write Thai often type names, company names and email addresses in
 * English. Thai script always means Thai.
 */
export function nextLanguage(
  current: Language | undefined,
  text: string,
  ignore: readonly TextSpan[] = []
): Language | undefined {
  const detected = detectLanguage(text, ignore);
  if (!detected) {
    return current;
  }
  if (detected === "en" && current === "th" && hasContactDetails(text)) {
    return current;
  }
  return detected;
}

/** The English value for English when there is one; otherwise the default one. */
export function localized<T>(language: Language, value: T, english: T | undefined): T {
  return language === "en" && english !== undefined ? english : value;
}

/** For English, the English entries over the default ones, key by key; otherwise the default ones. */
export function localizedEntries<T>(
  language: Language,
  values: Readonly<Record<string, T>>,
  english: Readonly<Record<string, T>> | undefined
): Record<string, T> {
  return language === "en" && english ? { ...values, ...english } : { ...values };
}
