import type { LineFlexMessage, LineLocationMessage, LineQuickReplyItem } from "@mintelligence/chat-adapter-line";
import type { CardElement } from "chat";
import { defineExtension } from "eve/extension";
import { z } from "zod";

const card = z.custom<CardElement>((value) => typeof value === "object" && value !== null, "a Chat SDK card");
const flex = z.custom<LineFlexMessage>(
  (value) => typeof value === "object" && value !== null && (value as { type?: unknown }).type === "flex",
  "a LINE Flex message"
);
const chip = z.custom<LineQuickReplyItem>(
  (value) => typeof value === "object" && value !== null && (value as { type?: unknown }).type === "action",
  "a LINE quick-reply item"
);

export default defineExtension({
  config: z.object({
    /** The business the LINE Official Account speaks for. */
    company: z.object({
      /** Shown on cards, such as "นัดเดโมกับ <name>", and as the bot's name. */
      name: z.string().min(1),
      /** Where the agent sends customers when a request can't be saved or they would rather email. */
      contactEmail: z.string().email(),
      website: z.string().url().optional(),
    }),
    /** Header and button colour of the demo cards. */
    brandColor: z.string().default("#1E40AF"),
    /** The demo form and the Leads it creates. */
    demo: z.object({
      /** Step 1 of the form: what the customer wants to see. */
      topics: z.array(z.string().min(1)).min(1),
      /** Step 3: parts of the day, by value: what the button says, and what the agent is told. */
      slots: z
        .record(z.string(), z.object({ label: z.string().min(1), text: z.string().min(1) }))
        .default({
          afternoon: { label: "ช่วงบ่าย", text: "สะดวกช่วงบ่าย" },
          any: { label: "ได้ทั้งวัน", text: "สะดวกได้ทั้งวัน" },
          morning: { label: "ช่วงเช้า", text: "สะดวกช่วงเช้า" },
        }),
      /** Lead Source on each Lead. */
      leadSource: z.string().min(1).default("LINE"),
      /**
       * Without Salesforce, requests are appended to this JSON Lines file. Defaults to
       * `.data/demo-requests.jsonl`, or `/tmp/demo-requests.jsonl` on Vercel.
       */
      requestsFile: z.string().optional(),
    }),
    /** External Client App with the client credentials flow. Leave a value out to keep requests locally. */
    salesforce: z
      .object({
        loginUrl: z.string().optional(),
        clientId: z.string().optional(),
        clientSecret: z.string().optional(),
      })
      .default({}),
    /** The sales team's LINE group, where new requests are posted and demos are booked. */
    salesGroupId: z.string().optional(),
    /**
     * Redis for Chat SDK state: reply tokens, subscriptions, the greeting flag, and demo bookings.
     * Without it state is kept in memory and lost on every cold start.
     */
    redisUrl: z.string().optional(),
    /** Ready-made content the LINE channel answers without the model. */
    cards: z.object({
      /** Sent the first time someone messages the account. Its button IDs should be keys of `info`. */
      welcome: card,
      /** Cards sent at once for a button or chip, by its action ID. */
      info: z.record(z.string(), flex).default({}),
      /** Questions the agent answers for an "Ask more" button, by its action ID. */
      askPrompts: z.record(z.string(), z.string()).default({}),
      /** Quick-reply chips under every answer. A chip is left out under the card it opened. */
      followUps: z.array(chip).default([]),
      /** Action ID that opens the demo form at once, for a "book a demo" button or chip. */
      demoActionId: z.string().default("ask:demo"),
    }),
    /**
     * "!" commands that show what LINE can render, with your own media. Leave out to turn them off.
     */
    showcase: z
      .object({
        /** 1536×1024 JPEG for cards and image samples. */
        photoUrl: z.string().url(),
        /** A second JPEG of the same size, for carousels. */
        secondPhotoUrl: z.string().url(),
        /** Square PNG for the sender icon and a quick-reply icon. */
        iconUrl: z.string().url(),
        /** The location sample. */
        location: z.custom<LineLocationMessage>(
          (value) => typeof value === "object" && value !== null,
          "a LINE location message"
        ),
      })
      .optional(),
  }),
});
