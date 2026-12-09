/**
 * Cards in the customer's language, and in the team's language in the sales
 * group. The extension is mounted with a made-up config, LINE and Salesforce
 * are stubbed, and every message the bot would send is checked: English
 * cards and the showcase must carry no Thai script at all.
 */

import {
  decodePostbackData,
  encodeThreadId,
  type LineFlexBubble,
  type LineQuickReplyItem,
  lineFlex,
  lineLocation,
  quickReplyItem,
  validateLineMessages,
} from "@mintelligence/chat-adapter-line";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

process.env.LINE_CHANNEL_ACCESS_TOKEN ??= "test-token";
process.env.LINE_CHANNEL_SECRET ??= "test-secret";

const THAI = /[฀-๿]/;
const BOT = `U${"b".repeat(32)}`;
const SALES = `U${"2".repeat(32)}`;
const SALES2 = `U${"3".repeat(32)}`;
const GROUP = `C${"9".repeat(32)}`;

let users = 0;
/** A fresh LINE user ID per test, so state from one test never leaks into the next. */
const newUser = () => `U${(++users).toString(16).padStart(32, "0")}`;
let references = 0;
const newReference = () => `DEMO-${(++references).toString(16).toUpperCase().padStart(6, "0")}`;

const dmOf = (userId: string) => encodeThreadId({ botUserId: BOT, sourceId: userId, sourceType: "user" });
const GROUP_THREAD = encodeThreadId({ botUserId: BOT, sourceId: GROUP, sourceType: "group" });

const bubble = (title: string): LineFlexBubble => ({
  body: { contents: [{ text: title, type: "text" }], layout: "vertical", type: "box" },
  type: "bubble",
});
const chip = (data: string, label: string): LineQuickReplyItem =>
  quickReplyItem({ data, displayText: label, label, type: "postback" });

const baseConfig = {
  cards: {
    askPrompts: { "ask:a": "เล่าเรื่องสินค้า A ให้ฟังหน่อย", "ask:b": "เล่าเรื่องสินค้า B ให้ฟังหน่อย" },
    en: {
      askPrompts: { "ask:a": "Tell me about Product A" },
      followUps: [chip("products", "Products"), chip("ask:demo", "Book a demo")],
      info: { products: lineFlex("Our products", bubble("Our products")) },
      welcome: {
        children: [
          { content: "Ask us anything about our products.", type: "text" as const },
          { children: [{ id: "products", label: "Products", type: "button" as const }], type: "actions" as const },
        ],
        title: "Acme",
        type: "card" as const,
      },
    },
    followUps: [chip("products", "ดูสินค้า"), chip("ask:demo", "ขอนัดเดโม")],
    info: {
      pricing: lineFlex("ราคา", bubble("ราคา")),
      products: lineFlex("สินค้าของเรา", bubble("สินค้าของเรา")),
    },
    welcome: {
      children: [
        { content: "สอบถามเรื่องสินค้าได้เลยครับ", type: "text" as const },
        { children: [{ id: "products", label: "ดูสินค้า", type: "button" as const }], type: "actions" as const },
      ],
      title: "Acme",
      type: "card" as const,
    },
  },
  company: { contactEmail: "sales@acme.example", name: "Acme", website: "https://acme.example" },
  demo: { topics: ["Product A", "Product B"] },
  salesforce: { clientId: "id", clientSecret: "secret", loginUrl: "https://acme.my.salesforce.com" },
  salesGroupId: GROUP,
  showcase: {
    iconUrl: "https://acme.example/icon.png",
    location: lineLocation({ address: "1 Example Road, Bangkok", latitude: 13.73, longitude: 100.57, title: "Head office" }),
    photoUrl: "https://acme.example/photo.jpg",
    secondPhotoUrl: "https://acme.example/photo-2.jpg",
  },
};

// Loaded once the environment above is set: the LINE adapter reads it on import.
let mount: (config: object) => unknown;
let line: typeof import("../extension/lib/line").line;
let booking: typeof import("../extension/lib/demo-booking");
let language: typeof import("../extension/lib/language");
let cards: typeof import("../extension/lib/cards");
let showcase: typeof import("../extension/lib/showcase");
let text: typeof import("../extension/lib/text").text;

/** Everything the bot sent, by thread. */
let sent: { messages: unknown; threadId: string }[] = [];

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-09T03:00:00Z"));
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.stubGlobal("fetch", async (url: string) =>
    String(url).endsWith("/services/oauth2/token")
      ? new Response(JSON.stringify({ access_token: "t", instance_url: "https://acme.my.salesforce.com" }))
      : new Response(null, { status: 204 })
  );

  mount = (await import("../extension/extension")).default as unknown as (config: object) => unknown;
  mount(baseConfig);
  line = (await import("../extension/lib/line")).line;
  booking = await import("../extension/lib/demo-booking");
  language = await import("../extension/lib/language");
  cards = await import("../extension/lib/cards");
  showcase = await import("../extension/lib/showcase");
  text = (await import("../extension/lib/text")).text;

  vi.spyOn(line, "sendLineMessages").mockImplementation(async (threadId, messages) => {
    // What LINE would refuse, such as a label over its length limit, fails the test.
    validateLineMessages(Array.isArray(messages) ? messages : [messages]);
    sent.push({ messages, threadId });
    return {} as never;
  });
  vi.spyOn(line, "openDM").mockImplementation(async (userId) => dmOf(userId));
  vi.spyOn(line, "reply").mockImplementation(async (threadId, _id, message) => {
    sent.push({ messages: message, threadId });
    return {} as never;
  });
  vi.spyOn(line, "startTyping").mockResolvedValue(undefined);
});

afterAll(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A customer's message as the LINE adapter hands it over. */
function message(userId: string, content: Record<string, unknown>) {
  const text = typeof content.text === "string" ? content.text : `[${String(content.type)}]`;
  return {
    author: { fullName: "Somchai", isBot: false, isMe: false, userId, userName: "Somchai" },
    raw: { event: { message: { id: "1", ...content }, source: { type: "user", userId }, type: "message" } },
    text,
  } as never;
}

/** Every postback or picker action in a message, in order. */
function actions(node: unknown, found: { data: string }[] = []): { data: string }[] {
  if (node && typeof node === "object") {
    const action = (node as { action?: { data?: unknown } }).action;
    if (typeof action?.data === "string") {
      found.push(action as { data: string });
    }
    for (const value of Object.values(node)) {
      actions(value, found);
    }
  }
  return found;
}

async function decode(action: { data: string }) {
  return decodePostbackData(action.data, null);
}

const details = {
  company: "Acme Co., Ltd.",
  email: "somchai@example.com",
  interest: "Product A",
  name: "Somchai Jaidee",
  note: "Team of 20",
  phone: "0810000000",
  preferredDate: "2026-12-15",
  preferredTime: "Afternoon",
};

/**
 * Walk one customer through the whole demo booking, every notice included,
 * and return what the customer saw, what the agent was told, and what the
 * sales group saw.
 */
async function bookDemo(customer: string) {
  const reference = newReference();
  const dm = dmOf(customer);
  sent = [];
  const replies: unknown[] = [];
  const toAgent: string[] = [];
  const tap = async (actionId: string, value: string | undefined) => {
    const result = await booking.formTap(customer, actionId, value);
    if ("reply" in result) {
      validateLineMessages([result.reply]);
      replies.push(result.reply);
      return result.reply;
    }
    toAgent.push(result.text);
    return undefined;
  };
  const tapButton = async (action: { data: string }, picked?: string) => {
    const decoded = await decode(action);
    return tap(decoded.actionId, picked ?? decoded.value);
  };

  // The form, one card at a time.
  const start = await booking.demoFormStart(customer);
  replies.push(...start);
  const dateCard = await tapButton(actions(start[1])[0]);
  const [picker, noDay] = actions(dateCard);
  const slotCard = await tapButton(picker, "2026-12-15");
  for (const button of actions(slotCard)) {
    await tapButton(button);
  }
  const slotCardNoDay = await tapButton(noDay);
  await tapButton(actions(slotCardNoDay)[0]);
  await tapButton(picker, "2020-01-01");
  await tap("demo-form:topic:00000000", "x");
  await booking.attach(customer, { kind: "form" });
  replies.push(...(await booking.takeAttachments(customer)));

  // The summary, with each of its buttons.
  await booking.offerSummary(customer, details);
  const [summary] = await booking.takeAttachments(customer);
  replies.push(summary);
  const [confirm, edit] = actions(summary);
  await tapButton(edit);
  await tap((await decode(confirm)).actionId, "deadbeef");
  await tapButton(confirm);
  await tapButton(confirm);
  await booking.offerSummary(customer, { company: "Bare Co.", interest: "Product B", name: "Jane", phone: "0820000000" });
  const [second] = await booking.takeAttachments(customer);
  replies.push(second);
  await tapButton(actions(second)[2]);

  // The saved request.
  await booking.settleSummary(customer, details, reference);
  replies.push(...(await booking.takeAttachments(customer)));

  // The sales group books it, the customer answers.
  await booking.announceBooking({
    company: details.company,
    createdAt: "2026-12-09T03:00:00.000Z",
    customerUserId: customer,
    email: details.email,
    interest: details.interest,
    leadId: "00Q000000000001",
    lineDisplayName: "Somchai",
    name: details.name,
    phone: details.phone,
    preferredDate: details.preferredDate,
    preferredTime: details.preferredTime,
    reference,
    status: "Requested",
  });
  const press = (threadId: string, step: string, userId: string, fullName: string, value?: string, ref = reference) =>
    booking.handleBookingAction({
      actionId: `demo:${step}:${ref}`,
      thread: { id: threadId, isDM: threadId === dm },
      user: { fullName, isBot: false, isMe: false, userId, userName: fullName },
      value,
    } as never);
  await press(GROUP_THREAD, "claim", SALES, SALES);
  await press(GROUP_THREAD, "claim", SALES2, "Pim");
  await press(GROUP_THREAD, "schedule", SALES, SALES, "2020-01-01T10:00");
  await press(GROUP_THREAD, "schedule", SALES, SALES, "2026-12-16T10:00");
  await press(dm, "confirm", customer, "Somchai");
  await press(dm, "confirm", customer, "Somchai");
  await press(dm, "reschedule", customer, "Somchai");
  await press(dm, "newdate", customer, "Somchai", "2020-01-01");
  await press(dm, "newdate", customer, "Somchai", "2026-12-20");
  await press(dm, "confirm", customer, "Somchai");
  await press(GROUP_THREAD, "schedule", SALES, SALES, "2026-12-21T14:00");
  await press(GROUP_THREAD, "claim", SALES, SALES, undefined, "DEMO-FFFFFF");
  await press(dm, "confirm", customer, "Somchai", undefined, "DEMO-FFFFFF");

  return {
    toAgent,
    toCustomer: [...replies, ...sent.filter((item) => item.threadId === dm).map((item) => item.messages)],
    toGroup: sent.filter((item) => item.threadId === GROUP_THREAD).map((item) => item.messages),
  };
}

const json = (value: unknown) => JSON.stringify(value);

describe("the customer's language", () => {
  it("follows the customer's latest message with words in it", async () => {
    const customer = newUser();
    expect(await language.customerLanguage(customer)).toBe("th");
    expect(await language.noteCustomerLanguage(customer, message(customer, { text: "Hello there", type: "text" }))).toBe(
      "en"
    );
    // Stickers, media, emoji, numbers and ! commands leave it alone.
    const keep = [
      message(customer, { keywords: ["สวัสดี"], packageId: "1", stickerId: "2", type: "sticker" }),
      message(customer, { type: "image" }),
      message(customer, { text: "👍 0810000000", type: "text" }),
      message(customer, { text: "!help", type: "text" }),
      message(customer, {
        emojis: [{ emojiId: "001", index: 0, length: 6, productId: "5ac1bfd5040ab15980c9b435" }],
        text: "(love)",
        type: "text",
      }),
    ];
    for (const item of keep) {
      expect(await language.noteCustomerLanguage(customer, item)).toBe("en");
    }
    expect(await language.noteCustomerLanguage(customer, message(customer, { text: "สวัสดีครับ", type: "text" }))).toBe(
      "th"
    );
    // Contact details typed in English while booking keep the Thai cards.
    const details = message(customer, { text: "Somchai Jaidee, Acme Co., 081-234-5678", type: "text" });
    expect(await language.noteCustomerLanguage(customer, details)).toBe("th");
    expect(await language.customerLanguage(customer)).toBe("th");
  });

  it("starts from the mount's default until the customer writes", async () => {
    mount({ ...baseConfig, language: { customerDefault: "en" } });
    try {
      expect(await language.customerLanguage(newUser())).toBe("en");
      expect(await language.customerLanguage(undefined)).toBe("en");
    } finally {
      mount(baseConfig);
    }
  });

  it("tells the agent which language to answer in", async () => {
    const customer = newUser();
    const english = await language.noteCustomerLanguage(customer, message(customer, { text: "Hi", type: "text" }));
    expect(language.replyLanguageContext(english)).toEqual([expect.stringContaining("writing in English")]);
    expect(language.replyLanguageContext("th")).toEqual([expect.stringContaining("writing in Thai")]);
  });
});

describe("cards for an English customer", () => {
  it("have no Thai script, from the form to the booked date", async () => {
    const customer = newUser();
    await language.noteCustomerLanguage(customer, message(customer, { text: "I'd like a demo", type: "text" }));
    const { toAgent, toCustomer } = await bookDemo(customer);

    expect(toCustomer.length).toBeGreaterThan(20);
    for (const item of toCustomer) {
      expect(json(item)).not.toMatch(THAI);
    }
    for (const sentence of toAgent) {
      expect(sentence).not.toMatch(THAI);
    }
    const all = json(toCustomer);
    expect(all).toContain("Book a demo, step 1/3: What would you like to see?");
    expect(all).toContain("Tue 15 Dec 2026");
    expect(all).toContain("Wed 16 Dec 2026, 10:00");
    expect(all).toContain("Demo request summary");
    expect(toAgent).toContain("I'd like a demo of Product A · Preferred day: Tue 15 Dec 2026 (2026-12-15) · Morning suits me");
    expect(toAgent).toContain("I'd like a demo of Product A · No preferred day yet · Morning suits me");
    expect(toAgent).toContain("The details are correct. Please save my request.");
  });

  it("use the English welcome card, info cards, questions and chips", () => {
    expect(json(cards.welcomeCard("en"))).not.toMatch(THAI);
    expect(json(cards.infoCard("products", "en"))).not.toMatch(THAI);
    expect(cards.askPrompt("ask:a", "en")).toBe("Tell me about Product A");
    expect(json(cards.followUps("en"))).not.toMatch(THAI);
    expect(cards.followUps("en", "products").map((item) => item.action.label)).toEqual(["Book a demo"]);
  });

  it("fall back to the default content where there is no English version", () => {
    expect(cards.infoCard("pricing", "en")).toBe(baseConfig.cards.info.pricing);
    expect(cards.askPrompt("ask:b", "en")).toBe("เล่าเรื่องสินค้า B ให้ฟังหน่อย");
  });
});

describe("cards for a Thai customer", () => {
  it("stay in Thai, with Thai dates", async () => {
    const customer = newUser();
    await language.noteCustomerLanguage(customer, message(customer, { text: "อยากดูเดโมครับ", type: "text" }));
    const { toAgent, toCustomer } = await bookDemo(customer);

    const all = json(toCustomer);
    expect(all).toContain("นัดเดโม ขั้นที่ 1/3: อยากดูเดโมเรื่องไหน");
    expect(all).toContain("อังคาร 15 ธ.ค. 69");
    expect(all).toContain("พุธ 16 ธ.ค. 69 10:00 น.");
    expect(toAgent).toContain("อยากดูเดโมเรื่อง Product A · วันที่สะดวก: อังคาร 15 ธ.ค. 69 (2026-12-15) · สะดวกช่วงเช้า");
    expect(toAgent).toContain("ยืนยันข้อมูลถูกต้อง บันทึกคำขอได้เลย");
    expect(json(cards.welcomeCard("th"))).toBe(json(baseConfig.cards.welcome));
    expect(cards.followUps("th")).toEqual(baseConfig.cards.followUps);
  });
});

describe("the sales group", () => {
  it("sees the team's language, not the customer's", async () => {
    const customer = newUser();
    await language.noteCustomerLanguage(customer, message(customer, { text: "Hello", type: "text" }));
    const { toCustomer, toGroup } = await bookDemo(customer);

    expect(json(toCustomer)).not.toMatch(THAI);
    const group = json(toGroup);
    expect(group).toContain("คำขอเดโมใหม่");
    expect(group).toContain("✋ รับเรื่อง");
    expect(group).toContain("✅ ลูกค้ายืนยันนัด");
    expect(group).toContain("อังคาร 15 ธ.ค. 69");
    // A claim by someone LINE gave no name for shows the team, never the user ID.
    expect(group).toContain("คุณทีมขาย");
    expect(group).not.toContain(SALES);
  });

  it("can be English while the customer writes Thai", async () => {
    mount({ ...baseConfig, language: { salesGroup: "en" } });
    try {
      const customer = newUser();
      await language.noteCustomerLanguage(customer, message(customer, { text: "สวัสดีครับ", type: "text" }));
      const { toCustomer, toGroup } = await bookDemo(customer);

      expect(json(toCustomer)).toContain("นัดเดโม ขั้นที่ 1/3");
      for (const item of toGroup) {
        expect(json(item)).not.toMatch(THAI);
      }
      const group = json(toGroup);
      expect(group).toContain("New demo request");
      expect(group).toContain("✋ Take it");
      expect(group).toContain("Tue 15 Dec 2026");
      expect(group).toContain("Sales team took");
    } finally {
      mount(baseConfig);
    }
  });
});

describe("English words", () => {
  it("have no Thai script, channel notices and the Lead's Description included", () => {
    for (const [key, value] of Object.entries(text("en"))) {
      const words = typeof value === "function" ? (value as (...args: unknown[]) => string)("X", "Y", "Z") : value;
      expect(words, key).not.toMatch(THAI);
    }
  });
});

describe("showcase commands", () => {
  async function run(command: string) {
    const thread = { id: dmOf(newUser()) } as never;
    return showcase.runShowcaseCommand(line, thread, { id: "1", text: command } as never);
  }

  it("are in English only, whatever the customer writes", async () => {
    sent = [];
    expect(await run("!help")).toBe(true);
    const menu = json(sent);
    const commands = [...menu.matchAll(/"text":"!([a-z_]+)"/g)].map((match) => match[1]);
    expect(commands.length).toBe(25);

    vi.useFakeTimers({ toFake: ["Date", "setTimeout"] });
    try {
      for (const command of commands) {
        const done = run(`!${command}`);
        await vi.advanceTimersByTimeAsync(5000);
        expect(await done).toBe(true);
      }
    } finally {
      vi.useFakeTimers({ toFake: ["Date"] });
    }
    await run("!nope");
    for (const actionId of ["showcase:date", "showcase:time", "showcase:datetime", "showcase:chip"]) {
      await showcase.handleShowcaseAction(line, {
        actionId,
        thread: { id: dmOf(newUser()) },
        value: "2026-12-15T10:00",
      } as never);
    }

    expect(sent.length).toBeGreaterThan(commands.length);
    for (const item of sent) {
      expect(json(item.messages)).not.toMatch(THAI);
    }
    expect(json(sent)).not.toContain("Couldn't send");
  });
});
