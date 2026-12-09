/**
 * Showcase commands.
 *
 * A message that starts with "!" (for example `!date_picker`) is answered with
 * a ready-made LINE message instead of going to the model. Each command shows
 * one thing the adapter can render, including the ones the agent never
 * produces on its own — date pickers, templates, stickers — so every feature
 * can be demonstrated on demand. `!help` lists them all.
 *
 * The samples are in English, whatever language the customer writes in: they
 * show what LINE can render, not what the company says. Only the mount's own
 * content they reuse (`!flex` shows an info card, `!location` the mount's
 * location) comes from the mount, in its English version when it has one.
 *
 * Only what LINE itself can show is here: no samples of controls the adapter
 * has to fake, such as select menus or input fields. Quick replies, the
 * loading animation, and the clipboard action work in the LINE mobile apps
 * only, so their menu labels say so.
 *
 * Taps on the controls these messages carry arrive as actions whose ID starts
 * with `showcase:`; {@link handleShowcaseAction} answers them.
 */

import {
  cameraAction,
  cameraRollAction,
  clipboardAction,
  datetimePickerAction,
  encodePostbackData,
  type LineAdapter,
  type LineFlexBubble,
  type LineFlexComponent,
  type LineOutboundMessage,
  lineFlex,
  lineImage,
  lineSticker,
  lineTemplate,
  lineText,
  locationAction,
  messageAction,
  postbackAction,
  quickReplyItem,
  uriAction,
  withQuickReplies,
  withSender,
} from "@mintelligence/chat-adapter-line";
import type { ActionEvent, CardElement, Message, Thread } from "chat";
import { infoCards } from "./cards";
import { settings } from "./settings";

/** The mount's `showcase` media. Only read once a command runs, which needs it set. */
const media = () => {
  const showcase = settings().showcase;
  if (!showcase) {
    throw new Error("showcase is not configured");
  }
  return showcase;
};
const brand = (): string => settings().brandColor;
const website = (): string => settings().company.website ?? "https://developers.line.biz";
const contactEmail = (): string => settings().company.contactEmail;

/** Prefix of every action ID this module puts on a control. */
const ACTION_PREFIX = "showcase:";

type Send = (line: LineAdapter, thread: Thread, message: Message) => Promise<void>;

interface Command {
  /** Short description shown in the `!help` menu. */
  label: string;
  run: Send;
}

/** Today in Bangkok as YYYY-MM-DD, the form LINE's date picker wants. */
const today = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());

/** Send LINE message objects as they are. */
async function sendMessages(
  line: LineAdapter,
  thread: Thread,
  messages: LineOutboundMessage | LineOutboundMessage[]
): Promise<void> {
  await line.sendLineMessages(thread.id, messages);
}

/** Render a Chat SDK card the way `thread.post` would, then send it. */
async function sendCard(line: LineAdapter, thread: Thread, card: CardElement): Promise<void> {
  const messages = await line.renderLineMessages({ card, fallbackText: card.title ?? settings().company.name });
  await sendMessages(line, thread, messages);
}

async function sendMarkdown(line: LineAdapter, thread: Thread, markdown: string): Promise<void> {
  await sendMessages(line, thread, await line.renderLineMessages({ markdown }));
}

/**
 * A card child the bot's Chat SDK types do not list inside `actions`, such as
 * `date_input`. The adapter renders it as a LINE date picker all the same.
 */
type ActionChild = Extract<CardElement["children"][number], { type: "actions" }>["children"][number];
const asActionChild = (element: object): ActionChild => element as ActionChild;

// ---------------------------------------------------------------------------
// Chat SDK cards
// ---------------------------------------------------------------------------

/** Built when the command runs, because it reads the mounted showcase media. */
const card = (): CardElement => ({
  children: [
    { content: "A Chat SDK card, which the adapter turns into a Flex Message", type: "text" },
    { content: "Bold text", style: "bold", type: "text" },
    { content: "Muted text", style: "muted", type: "text" },
    {
      children: [
        { label: "Services", type: "field", value: "Salesforce, NetSuite" },
        { label: "Channels", type: "field", value: "LINE, Facebook" },
        { label: "Team", type: "field", value: "Consulting and Implementation" },
      ],
      type: "fields",
    },
    { type: "divider" },
    { label: "A link in the card body", type: "link", url: website() },
    {
      children: [
        { id: `${ACTION_PREFIX}card-primary`, label: "Primary", style: "primary", type: "button" },
        { id: `${ACTION_PREFIX}card-default`, label: "Default", type: "button" },
        { label: "Open website", type: "link-button", url: website() },
      ],
      type: "actions",
    },
  ],
  imageUrl: media().photoUrl,
  subtitle: "Subtitle, header image, text, fields, divider, link and buttons",
  title: "Everything in one card",
  type: "card",
});

const BUTTONS: CardElement = {
  children: [
    { content: "Three button styles: primary, default and danger", type: "text" },
    {
      children: [
        { id: `${ACTION_PREFIX}style-primary`, label: "primary", style: "primary", type: "button" },
        { id: `${ACTION_PREFIX}style-default`, label: "default", type: "button" },
        { id: `${ACTION_PREFIX}style-danger`, label: "danger", style: "danger", type: "button" },
      ],
      type: "actions",
    },
  ],
  title: "Button styles",
  type: "card",
};

const datePickerCard = (): CardElement => ({
  children: [
    { content: "Tap the button below to open LINE's calendar and pick a date", type: "text" },
    {
      children: [
        asActionChild({
          id: `${ACTION_PREFIX}date`,
          initialValue: today(),
          label: "Pick a date",
          type: "date_input",
        }),
      ],
      type: "actions",
    },
  ],
  title: "Date picker",
  type: "card",
});

const TABLE_CARD: CardElement = {
  children: [
    { content: "A table in a Chat SDK card", type: "text" },
    {
      headers: ["Model", "Best for"],
      rows: [
        ["Strategic consulting", "Planning a Digital Transformation"],
        ["Implementation", "Setting up and tailoring systems"],
        ["Managed services", "Looking after systems after go-live"],
      ],
      type: "table",
    },
  ],
  title: "Table in a card",
  type: "card",
};

// ---------------------------------------------------------------------------
// Native LINE messages
// ---------------------------------------------------------------------------

/** A buttons template whose only action is a date/time picker. */
async function pickerTemplate(
  mode: "datetime" | "time",
  title: string
): Promise<LineOutboundMessage> {
  const data = await encodePostbackData(`${ACTION_PREFIX}${mode}`, undefined, null);
  return lineTemplate(title, {
    actions: [datetimePickerAction(mode === "time" ? "Pick a time" : "Pick a date and time", data, mode)],
    text: mode === "time" ? "Tap the button to pick a time" : "Tap the button to pick a date and time",
    title,
    type: "buttons",
  });
}

async function quickReplies(): Promise<LineOutboundMessage> {
  const date = await encodePostbackData(`${ACTION_PREFIX}date`, undefined, null);
  const time = await encodePostbackData(`${ACTION_PREFIX}time`, undefined, null);
  return withQuickReplies(
    lineText("Quick replies above the keyboard come in many kinds. Try them one by one (the first has an icon)."),
    [
      quickReplyItem(
        postbackAction("Send a postback", `${ACTION_PREFIX}chip`, { displayText: "Tapped the postback chip" }),
        media().iconUrl
      ),
      quickReplyItem(messageAction("Send a message", "A message from a quick reply")),
      quickReplyItem(uriAction("Open website", website())),
      quickReplyItem(datetimePickerAction("Pick a date", date, "date")),
      quickReplyItem(datetimePickerAction("Pick a time", time, "time")),
      quickReplyItem(cameraAction("Open camera")),
      quickReplyItem(cameraRollAction("Pick a photo")),
      quickReplyItem(locationAction("Send location")),
      quickReplyItem(clipboardAction("Copy email", contactEmail())),
    ]
  );
}

const templateButtons = (): LineOutboundMessage =>
  lineTemplate("Buttons template sample", {
  actions: [
    postbackAction("Send a postback", `${ACTION_PREFIX}template`, { displayText: "Tapped a template button" }),
    messageAction("Send a message", "A message from a template"),
    uriAction("Open website", website()),
  ],
  text: "An image, a title, text and up to 4 buttons",
  thumbnailImageUrl: media().photoUrl,
  title: "Buttons template",
  type: "buttons",
});

const templateConfirm = (): LineOutboundMessage =>
  lineTemplate("Confirm template sample", {
  actions: [
    postbackAction("Confirm", `${ACTION_PREFIX}confirm-yes`, { displayText: "Confirm" }),
    postbackAction("Cancel", `${ACTION_PREFIX}confirm-no`, { displayText: "Cancel" }),
  ],
  text: "Book a demo with the sales team? (A sample only: nothing is saved.)",
  type: "confirm",
});

const templateCarousel = (): LineOutboundMessage =>
  lineTemplate("Carousel template sample", {
  columns: [
    {
      actions: [
        postbackAction("Interested", `${ACTION_PREFIX}carousel`, { displayText: "Interested in Sales solution" }),
        uriAction("View on website", website()),
      ],
      text: "CRM that helps sales teams close deals faster",
      thumbnailImageUrl: media().secondPhotoUrl,
      title: "Sales solution",
    },
    {
      actions: [
        postbackAction("Interested", `${ACTION_PREFIX}carousel`, { displayText: "Interested in Service solution" }),
        uriAction("View on website", website()),
      ],
      text: "Customer service across every touchpoint",
      thumbnailImageUrl: media().photoUrl,
      title: "Service solution",
    },
  ],
  type: "carousel",
});

const imageCarousel = (): LineOutboundMessage =>
  lineTemplate("Image carousel sample", {
  columns: [
    { action: uriAction("Open website", website()), imageUrl: media().secondPhotoUrl },
    {
      action: postbackAction("Tap image", `${ACTION_PREFIX}image`, { displayText: "Tapped image 2" }),
      imageUrl: media().photoUrl,
    },
  ],
  type: "image_carousel",
});

/** LINE emoji from LINE's own emoji list (product 5ac1bfd5040ab15980c9b435). */
function emojiText(): LineOutboundMessage {
  const text = "This message has LINE emoji $ and $ in the middle of a sentence";
  const first = text.indexOf("$");
  const second = text.indexOf("$", first + 1);
  return lineText(text, {
    emojis: [
      { emojiId: "001", index: first, productId: "5ac1bfd5040ab15980c9b435" },
      { emojiId: "002", index: second, productId: "5ac1bfd5040ab15980c9b435" },
    ],
  });
}

// ---------------------------------------------------------------------------
// Markdown answers
// ---------------------------------------------------------------------------

/** Several headings, which the adapter renders as a Flex card. Built from the mount's topics and contact. */
const mdHeadings = (): string => `## Demo topics
${settings()
  .demo.topics.map((topic) => `- **${topic}**`)
  .join("\n")}

## Contact us
- Website [${new URL(website()).host}](${website()})
- Email ${contactEmail()}`;

const MD_TABLE = `| Model | What it does | Best for |
| --- | --- | --- |
| Strategic consulting | Planning | Starting a project |
| Implementation | Setup and tailoring | A plan in hand |
| Managed services | Ongoing care | After go-live |`;

const MD_WIDE_TABLE = `| Customer | Industry | Sales | Service | Marketing |
| --- | --- | --- | --- | --- |
| Kiatnakin Phatra Bank | Banking | – | ✓ | ✓ |
| Siam Commercial Bank | Banking | ✓ | ✓ | ✓ |
| Sompo | Insurance | – | ✓ | – |`;

const MD_CODE = `## Code sample
Create an adapter, then send a message:

\`\`\`ts
const line = createLineAdapter();
await line.sendLineMessages(threadId, lineText("Hello"));
\`\`\``;

const MD_QUOTE = `## Who we are
> Your business partner to help drive revenue growth

## Note
A line that starts with > gets a green bar on its left`;

/** About 6,000 characters, more than one LINE text message can hold. */
function longText(): string {
  const sentence =
    "LINE takes at most 5,000 characters in one text message, so the adapter splits a longer answer into " +
    "several messages, at a word boundary rather than in the middle of a word. ";
  const paragraphs: string[] = [];
  for (let i = 1; paragraphs.join("\n\n").length < 6000; i++) {
    paragraphs.push(`Paragraph ${i}: ${sentence.repeat(3)}`);
  }
  return `This message is longer than 5,000 characters, so it is sent as several messages.\n\n${paragraphs.join("\n\n")}`;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

const COMMANDS: Record<string, Command> = {
  card: { label: "Everything in one card", run: (line, thread) => sendCard(line, thread, card()) },
  buttons: { label: "Button styles", run: (line, thread) => sendCard(line, thread, BUTTONS) },
  date_picker: { label: "Date picker", run: (line, thread) => sendCard(line, thread, datePickerCard()) },
  time_picker: {
    label: "Time picker",
    run: async (line, thread) => sendMessages(line, thread, await pickerTemplate("time", "Pick a time")),
  },
  datetime_picker: {
    label: "Date and time picker",
    run: async (line, thread) => sendMessages(line, thread, await pickerTemplate("datetime", "Pick a date and time")),
  },
  table_card: { label: "Table in a card", run: (line, thread) => sendCard(line, thread, TABLE_CARD) },
  quickreply: {
    label: "Every quick reply (mobile)",
    run: async (line, thread) => sendMessages(line, thread, await quickReplies()),
  },
  flex: {
    label: "Flex carousel",
    run: (line, thread) => {
      // The mount's own info card: one with an English version first.
      const english = settings().cards.en?.info ?? {};
      const any = infoCards("en");
      const card = english.services ?? Object.values(english)[0] ?? any.services ?? Object.values(any)[0];
      return sendMessages(line, thread, card ?? lineText("There is no info card to show yet."));
    },
  },
  template: { label: "Buttons template", run: (line, thread) => sendMessages(line, thread, templateButtons()) },
  confirm: { label: "Confirm template", run: (line, thread) => sendMessages(line, thread, templateConfirm()) },
  carousel: { label: "Carousel template", run: (line, thread) => sendMessages(line, thread, templateCarousel()) },
  image_carousel: { label: "Image carousel", run: (line, thread) => sendMessages(line, thread, imageCarousel()) },
  sticker: { label: "Sticker", run: (line, thread) => sendMessages(line, thread, lineSticker("446", "1988")) },
  image: { label: "Image", run: (line, thread) => sendMessages(line, thread, lineImage(media().photoUrl)) },
  location: {
    label: "Map pin",
    run: (line, thread) =>
      sendMessages(
        line,
        thread,
        media().location
      ),
  },
  emoji: { label: "LINE emoji", run: (line, thread) => sendMessages(line, thread, emojiText()) },
  sender: {
    label: "Another sender name and icon",
    run: (line, thread) =>
      sendMessages(
        line,
        thread,
        withSender(lineText("This message is sent with a different name and icon from the account's own"), {
          iconUrl: media().iconUrl,
          name: "Sales team (sample)",
        })
      ),
  },
  quote: {
    label: "Reply quoting your message",
    run: async (line, thread, message) => {
      await line.reply(thread.id, message.id, "This reply quotes your message above");
    },
  },
  markdown: { label: "Answer with headings, as a card", run: (line, thread) => sendMarkdown(line, thread, mdHeadings()) },
  table: { label: "Markdown table", run: (line, thread) => sendMarkdown(line, thread, MD_TABLE) },
  wide_table: { label: "Table wider than 4 columns", run: (line, thread) => sendMarkdown(line, thread, MD_WIDE_TABLE) },
  code: { label: "Code block", run: (line, thread) => sendMarkdown(line, thread, MD_CODE) },
  blockquote: { label: "Blockquote", run: (line, thread) => sendMarkdown(line, thread, MD_QUOTE) },
  long: { label: "Long text, split up", run: (line, thread) => sendMarkdown(line, thread, longText()) },
  loading: {
    label: "Loading animation (mobile)",
    run: async (line, thread) => {
      await line.startTyping(thread.id);
      await sleep(5000);
      await sendMessages(
        line,
        thread,
        lineText("That was the loading animation, shown while the bot is thinking")
      );
    },
  },
};

/** Menu sections, in order. Every command appears in exactly one. */
const MENU: { commands: string[]; title: string }[] = [
  { commands: ["card", "buttons", "table_card"], title: "Cards" },
  {
    commands: ["date_picker", "time_picker", "datetime_picker", "quickreply"],
    title: "Pickers and quick replies",
  },
  {
    commands: ["flex", "template", "confirm", "carousel", "image_carousel", "sticker", "image", "location"],
    title: "LINE message types",
  },
  {
    commands: ["markdown", "table", "wide_table", "code", "blockquote", "long", "emoji", "sender", "quote", "loading"],
    title: "Answers and more",
  },
];

function menuBubble(title: string, commands: string[]): LineFlexBubble {
  const rows: LineFlexComponent[] = commands.map((name) => ({
    action: messageAction(COMMANDS[name]?.label ?? name, `!${name}`),
    height: "sm",
    style: "link",
    type: "button",
  }));
  return {
    body: { contents: rows, layout: "vertical", spacing: "none", type: "box" },
    header: {
      backgroundColor: brand(),
      contents: [
        { color: "#FFFFFFB3", size: "xxs", text: "Type !command or tap a button", type: "text" },
        { color: "#FFFFFF", size: "lg", text: title, type: "text", weight: "bold", wrap: true },
      ],
      layout: "vertical",
      paddingAll: "16px",
      type: "box",
    },
    size: "kilo",
    type: "bubble",
  };
}

const help = (): LineOutboundMessage =>
  lineFlex("Showcase commands. Type !help to see them again", {
  contents: MENU.map((section) => menuBubble(section.title, section.commands)),
  type: "carousel",
});

/**
 * Answer a showcase command, if the message is one.
 *
 * @returns true when the message started with "!" and was handled here, so
 *   it must not go on to the model
 */
export async function runShowcaseCommand(
  line: LineAdapter,
  thread: Thread,
  message: Message
): Promise<boolean> {
  const match = /^!\s*([a-z_]+)/i.exec(message.text.trim());
  if (!(match && settings().showcase)) {
    return false;
  }
  const name = (match[1] ?? "").toLowerCase();
  const command = COMMANDS[name];
  try {
    if (command) {
      await command.run(line, thread, message);
    } else {
      const intro =
        name === "help" || name === "demo" ? null : lineText(`Unknown command !${name}. Pick one from this menu.`);
      await sendMessages(line, thread, intro ? [intro, help()] : help());
    }
  } catch (error) {
    // One broken sample must not take the others down, nor reach the model.
    console.error(`[showcase] !${name} failed`, error);
    await sendMessages(line, thread, lineText(`Couldn't send the !${name} sample. See the bot's log for details.`));
  }
  return true;
}

/** What each showcase action reports back, by action ID. */
const ACTION_REPLIES: Record<string, (value: string | undefined) => string> = {
  [`${ACTION_PREFIX}date`]: (value) => `Got the date ${value ?? "-"} from the calendar`,
  [`${ACTION_PREFIX}time`]: (value) => `Got the time ${value ?? "-"}`,
  [`${ACTION_PREFIX}datetime`]: (value) => `Got the date and time ${value?.replace("T", " ") ?? "-"}`,
};

/**
 * Answer a tap on a control from a showcase message.
 *
 * @returns true when the action belonged to a showcase message
 */
export async function handleShowcaseAction(line: LineAdapter, event: ActionEvent): Promise<boolean> {
  if (!(event.thread && event.actionId.startsWith(ACTION_PREFIX) && settings().showcase)) {
    return false;
  }
  const reply = ACTION_REPLIES[event.actionId];
  const text = reply
    ? reply(event.value)
    : `The bot received a tap (action ${event.actionId.slice(ACTION_PREFIX.length)})`;
  await line.sendLineMessages(event.thread.id, lineText(text));
  return true;
}
