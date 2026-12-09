import { describe, expect, it } from "vitest";
import { detectLanguage, isLanguage, localized, localizedEntries } from "../src/language";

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
