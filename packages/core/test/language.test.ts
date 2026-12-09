import { describe, expect, it } from "vitest";
import {
  detectLanguage,
  hasContactDetails,
  isLanguage,
  localized,
  localizedEntries,
  nextLanguage,
} from "../src/language";

describe("detectLanguage", () => {
  it("reads Thai script as Thai, even among English words", () => {
    expect(detectLanguage("สวัสดีครับ")).toBe("th");
    expect(detectLanguage("อยากดูเดโม Salesforce ครับ")).toBe("th");
    expect(detectLanguage("ok ครับ")).toBe("th");
  });

  it("reads other letters as English", () => {
    expect(detectLanguage("What does M Intelligence do?")).toBe("en");
    expect(detectLanguage("hi")).toBe("en");
  });

  it("says nothing for messages without words", () => {
    expect(detectLanguage("")).toBeUndefined();
    expect(detectLanguage("   ")).toBeUndefined();
    expect(detectLanguage("👍🙏")).toBeUndefined();
    expect(detectLanguage("081-000-0000")).toBeUndefined();
    expect(detectLanguage("2026-12-15 10:00 ?!")).toBeUndefined();
  });

  it("ignores links and email addresses", () => {
    expect(detectLanguage("somchai@example.com")).toBeUndefined();
    expect(detectLanguage("https://example.com/path")).toBeUndefined();
    expect(detectLanguage("www.example.com 0810000000")).toBeUndefined();
    expect(detectLanguage("my email is somchai@example.com")).toBe("en");
  });

  it("ignores showcase commands", () => {
    expect(detectLanguage("!help")).toBeUndefined();
    expect(detectLanguage("  !date_picker")).toBeUndefined();
  });

  it("leaves out the stretches it is told to, such as LINE emoji", () => {
    expect(detectLanguage("(love)(smile)", [{ index: 0, length: 6 }, { index: 6, length: 7 }])).toBeUndefined();
    expect(detectLanguage("ขอบคุณ (love)", [{ index: 7, length: 6 }])).toBe("th");
    expect(detectLanguage("thanks (love)", [{ index: 7, length: 6 }])).toBe("en");
  });
});

describe("hasContactDetails", () => {
  it("finds email addresses and phone numbers", () => {
    expect(hasContactDetails("somchai@example.com")).toBe(true);
    expect(hasContactDetails("Somchai Jaidee, Acme, 081-234-5678")).toBe(true);
    expect(hasContactDetails("call +66 81 234 5678")).toBe(true);
    expect(hasContactDetails("02 123 4567")).toBe(true);
  });

  it("does not take a date, a time or a small number for a phone number", () => {
    expect(hasContactDetails("2026-12-15")).toBe(false);
    expect(hasContactDetails("Can we meet at 10:00 on the 15th?")).toBe(false);
    expect(hasContactDetails("a team of 20 people")).toBe(false);
  });
});

describe("nextLanguage", () => {
  it("follows the language the customer writes in", () => {
    expect(nextLanguage(undefined, "Hello")).toBe("en");
    expect(nextLanguage("th", "Do you have an English brochure?")).toBe("en");
    expect(nextLanguage("en", "ขอเป็นภาษาไทยครับ")).toBe("th");
  });

  it("keeps the current language for a message without words", () => {
    expect(nextLanguage("th", "👍")).toBe("th");
    expect(nextLanguage("en", "0810000000")).toBe("en");
    expect(nextLanguage(undefined, "!help")).toBeUndefined();
  });

  it("keeps Thai for contact details typed in English", () => {
    expect(nextLanguage("th", "Somchai Jaidee, Acme Co., 081-234-5678")).toBe("th");
    expect(nextLanguage("th", "Somchai, Acme, somchai@acme.example")).toBe("th");
    // A first message decides, contact details or not.
    expect(nextLanguage(undefined, "Hi, I'm John from Acme, john@acme.example")).toBe("en");
    expect(nextLanguage("th", "สมชาย ใจดี บริษัท Acme 0812345678")).toBe("th");
  });
});

describe("localized", () => {
  it("picks the English value for English when there is one", () => {
    expect(localized("en", "สวัสดี", "Hello")).toBe("Hello");
    expect(localized("th", "สวัสดี", "Hello")).toBe("สวัสดี");
    expect(localized("en", "สวัสดี", undefined)).toBe("สวัสดี");
  });

  it("puts English entries over the default ones, key by key", () => {
    const values = { a: "ก", b: "ข" };
    expect(localizedEntries("en", values, { b: "B", c: "C" })).toEqual({ a: "ก", b: "B", c: "C" });
    expect(localizedEntries("th", values, { b: "B" })).toEqual(values);
    expect(localizedEntries("en", values, undefined)).toEqual(values);
  });

  it("knows its languages", () => {
    expect(isLanguage("th")).toBe(true);
    expect(isLanguage("en")).toBe(true);
    expect(isLanguage("ja")).toBe(false);
    expect(isLanguage(undefined)).toBe(false);
  });
});
