/**
 * Demo booking between a customer's chat and the sales team's LINE group.
 *
 * 1. The agent offers a form (`offer_demo_form`): three small cards, one at a
 *    time — a topic, a day on LINE's date picker, a part of the day. The bot
 *    answers each tap with the next card itself, then hands the agent all
 *    three choices as the sentence the customer would have typed.
 * 2. The agent shows a summary card (`show_demo_summary`) with confirm, edit,
 *    and cancel buttons; those taps reach it as sentences too.
 * 3. `record_demo_request` saves the Lead, answers with a card of what was
 *    saved, and posts a card to the sales group named by
 *    `salesGroupId` in the mount.
 * 4. In the group, someone taps "Take it" to take it, and "Book a date" to
 *    pick a date and time. The bot writes it to the Lead and sends the
 *    customer a card to confirm or ask for another day.
 * 5. The customer's answer goes back to the Lead and to the group.
 *
 * Cards meant for the customer's chat ride on the agent's reply: a tool only
 * queues them, and the LINE channel attaches them to the reply it sends.
 *
 * Everything the customer sees is in their language, and everything the
 * sales group sees in the team's (`lib/language.ts`); the words are in
 * `lib/text.ts`. What is saved, such as topics and reference codes, is the
 * same in both.
 *
 * Only step 3 and the customer's answer in 5 push to the group, and pushes
 * to a group are metered per member. Everything said to whoever tapped a
 * button is a reply, which is free.
 */

import { createHash } from "node:crypto";
import {
  datetimePickerAction,
  decodeThreadId,
  encodePostbackData,
  encodeThreadId,
  type LineFlexBubble,
  type LineFlexComponent,
  type LineOutboundMessage,
  lineFlex,
  lineTemplate,
  lineText,
  postbackAction,
  uriAction,
} from "@mintelligence/chat-adapter-line";
import {
  addDays,
  bangkokNow,
  DATETIME_PATTERN,
  type DemoDetails,
  type DemoLeadFields,
  type DemoStatus,
  formatDate,
  instant,
  isBookableDay,
  type Language,
  leadUrl,
  localized,
  PICKER_DAYS,
  today,
  updateDemoFields,
} from "@mintelligence/eve-line-sales-core";
import type { ActionEvent, Author } from "chat";
import { customerLanguage, salesLanguage } from "./language";
import { line, state, withDisplayName } from "./line";
import { salesforce, salesGroupId, settings } from "./settings";
import { type Text, text } from "./text";

export { formatDate, isBookableDay };

const ON_BRAND_MUTED = "#FFFFFFB3";
const BODY = "#1F2937";
const MUTED = "#6B7280";

/** Bookings outlive any sensible sales cycle, then expire from state. */
const BOOKING_TTL_MS = 90 * 24 * 60 * 60 * 1000;
/** Queued cards only have to last until the agent's reply goes out. */
const ATTACHMENT_TTL_MS = 10 * 60 * 1000;
/** A summary can be confirmed for a day; after that the customer starts over. */
const SUMMARY_TTL_MS = 24 * 60 * 60 * 1000;
/** The form's cards stay usable as long as a summary does. */
const WIZARD_TTL_MS = SUMMARY_TTL_MS;

/** Header and primary-button colour, from the mount's `brandColor`. */
const brand = (): string => settings().brandColor;
/** Topics on the form, from the mount's `demo.topics`. */
const topics = (): string[] => settings().demo.topics;
/** Parts of the day, from the mount's `demo.slots`, by value. */
const slots = () => settings().demo.slots;
/** A part of the day in a language: what the button says, and what the agent is told. */
function slotIn(value: string, language: Language): { label: string; text: string } | undefined {
  const slot = slots()[value];
  return slot && localized(language, { label: slot.label, text: slot.text }, slot.en);
}
/** The date step's "not yet" button, told apart from a picked day. */
const NO_DATE = "none";

/** Action IDs of the customer's form and summary. Taps go to the agent as text. */
export const FORM_ACTION_PREFIX = "demo-form:";
/** Action IDs of booking controls: `demo:<step>:<reference>`. */
const ACTION_PREFIX = "demo:";

/** A demo request as the bot tracks it after the Lead exists. */
export interface DemoBooking {
  claimedBy?: string;
  company: string;
  createdAt: string;
  /** LINE user ID of the customer, when the request came from LINE. */
  customerUserId?: string;
  email?: string;
  interest: string;
  leadId?: string;
  /** LINE display name of the customer. */
  lineDisplayName?: string;
  name: string;
  phone?: string;
  /** YYYY-MM-DD. */
  preferredDate?: string;
  /** The customer's own words, such as "ช่วงเช้า" or "mornings". */
  preferredTime?: string;
  reference: string;
  /** When sales booked the demo: YYYY-MM-DDTHH:mm, Bangkok time. */
  scheduledAt?: string;
  status: DemoStatus;
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const bookingKey = (reference: string) => `m-intel:demo:${reference}`;
const attachmentsKey = (userId: string) => `m-intel:demo-attach:${userId}`;
const summaryKey = (userId: string) => `m-intel:demo-summary:${userId}`;
const wizardKey = (userId: string) => `m-intel:demo-wizard:${userId}`;
const notifiedKey = (reference: string) => `m-intel:demo-notified:${reference}`;

async function getBooking(reference: string): Promise<DemoBooking | null> {
  await state.connect();
  return state.get<DemoBooking>(bookingKey(reference));
}

async function putBooking(booking: DemoBooking): Promise<void> {
  await state.connect();
  await state.set(bookingKey(booking.reference), booking, BOOKING_TTL_MS);
}

/** A card a tool asked for, sent under the agent's next reply in that chat. */
export type Attachment =
  | { kind: "form" }
  | { details: DemoDetails; id: string; kind: "summary" }
  | { details: DemoDetails; kind: "saved"; reference: string };

/** Queue a card for the agent's next reply to this LINE user. */
export async function attach(userId: string, attachment: Attachment): Promise<void> {
  await state.connect();
  const queued = (await state.get<Attachment[]>(attachmentsKey(userId))) ?? [];
  await state.set(attachmentsKey(userId), [...queued, attachment], ATTACHMENT_TTL_MS);
}

/** The cards queued for this reply, rendered, and the queue cleared. */
export async function takeAttachments(userId: string): Promise<LineOutboundMessage[]> {
  await state.connect();
  const queued = (await state.get<Attachment[]>(attachmentsKey(userId))) ?? [];
  if (queued.length === 0) {
    return [];
  }
  await state.delete(attachmentsKey(userId));
  const language = await customerLanguage(userId);
  return Promise.all(
    queued.map((attachment) => {
      switch (attachment.kind) {
        case "form":
          return startForm(userId, language);
        case "summary":
          return summaryCard(attachment.details, attachment.id, language);
        default:
          return savedCard(attachment.details, attachment.reference, language);
      }
    })
  );
}

/** The summary the customer can still confirm; one per customer, newest wins. */
interface PendingSummary {
  confirmedAt?: string;
  details: DemoDetails;
  id: string;
}

/** A short random ID that ties a card's buttons to one form or summary. */
const newId = (userId: string) =>
  createHash("sha256").update(`${userId}:${Date.now()}:${Math.random()}`).digest("hex").slice(0, 8);

/** Remember a summary as the one to confirm, and queue its card. */
export async function offerSummary(userId: string, details: DemoDetails): Promise<void> {
  const id = newId(userId);
  await state.connect();
  await state.set<PendingSummary>(summaryKey(userId), { details, id }, SUMMARY_TTL_MS);
  await attach(userId, { details, id, kind: "summary" });
}

/** The request was saved: no summary is left to confirm, and its card goes out. */
export async function settleSummary(userId: string, details: DemoDetails, reference: string): Promise<void> {
  await state.connect();
  await state.delete(summaryKey(userId));
  await attach(userId, { details, kind: "saved", reference });
}

// ---------------------------------------------------------------------------
// Threads
// ---------------------------------------------------------------------------


/** Whether a thread is the sales team's group. */
export function isSalesGroup(threadId: string): boolean {
  const groupId = salesGroupId();
  if (!groupId) {
    return false;
  }
  const { sourceId, sourceType } = decodeThreadId(threadId);
  return sourceType === "group" && sourceId === groupId;
}

/**
 * The sales group's thread, or undefined when no group is configured. Outside
 * the channel the adapter may not know its own bot ID yet; a customer's 1:1
 * thread gives it away without an API call.
 */
async function salesGroupThreadId(customerUserId?: string): Promise<string | undefined> {
  const groupId = salesGroupId();
  if (!groupId) {
    return undefined;
  }
  const botUserId =
    line.botUserId ?? (customerUserId ? decodeThreadId(await line.openDM(customerUserId)).botUserId : undefined);
  return botUserId ? encodeThreadId({ botUserId, sourceId: groupId, sourceType: "group" }) : undefined;
}

/**
 * Who someone in the sales group is, as kept on a booking: their LINE name,
 * or their LINE user ID when LINE gives no name.
 */
const personName = async (author: Author): Promise<string> => (await withDisplayName(author)).fullName;

/** A name kept on a booking, for a message: never a bare LINE user ID. */
function personLabel(name: string, t: Text): string {
  return /^U[0-9a-f]{32}$/.test(name) ? t.salesTeam : name;
}

/** LINE's retry key: a UUID that is the same every time for the same push. */
function retryKey(seed: string): string {
  const hex = createHash("sha256").update(seed).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

// ---------------------------------------------------------------------------
// Flex building blocks
// ---------------------------------------------------------------------------

const header = (caption: string, title: string): LineFlexComponent => ({
  backgroundColor: brand(),
  contents: [
    { color: ON_BRAND_MUTED, size: "xs", text: caption, type: "text" },
    { color: "#FFFFFF", size: "lg", text: title, type: "text", weight: "bold", wrap: true },
  ],
  layout: "vertical",
  paddingAll: "16px",
  type: "box",
});

const row = (label: string, value: string): LineFlexComponent => ({
  contents: [
    // A label longer than the column, such as "Preferred day", wraps instead of being cut off.
    { color: MUTED, flex: 2, size: "sm", text: label, type: "text", wrap: true },
    { color: BODY, flex: 5, size: "sm", text: value, type: "text", wrap: true },
  ],
  layout: "baseline",
  spacing: "sm",
  type: "box",
});

const heading = (text: string): LineFlexComponent => ({
  color: BODY,
  margin: "lg",
  size: "sm",
  text,
  type: "text",
  weight: "bold",
});

function bubble(top: LineFlexComponent, body: LineFlexComponent[], footer: LineFlexComponent[]): LineFlexBubble {
  const container: LineFlexBubble = {
    body: { contents: body, layout: "vertical", spacing: "sm", type: "box" },
    header: top as LineFlexBubble["header"],
    size: "mega",
    type: "bubble",
  };
  if (footer.length > 0) {
    container.footer = { contents: footer, layout: "vertical", spacing: "sm", type: "box" };
  }
  return container;
}

const encode = (actionId: string, value?: string) => encodePostbackData(actionId, value, null);

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

/** The customer's choices so far on the form; one form per customer, newest wins. */
interface DemoForm {
  /** YYYY-MM-DD, or NO_DATE when the customer has no day in mind yet. */
  date?: string;
  id: string;
  slot?: string;
  topic?: string;
}

/** A form step's button. Its action ID names the step and the form. */
async function stepButton(
  form: DemoForm,
  step: string,
  label: string,
  value: string,
  displayText: string,
  style: "primary" | "secondary" = "secondary"
): Promise<LineFlexComponent> {
  return {
    action: postbackAction(label, await encode(`${FORM_ACTION_PREFIX}${step}:${form.id}`, value), { displayText }),
    height: "sm",
    style,
    type: "button",
    ...(style === "primary" ? { color: brand() } : {}),
  };
}

/** What the customer picked so far, shown on the next card. */
function chosen(form: DemoForm, language: Language): LineFlexComponent[] {
  const t = text(language);
  const rows: LineFlexComponent[] = [];
  if (form.topic) {
    rows.push(row(t.topic, form.topic));
  }
  if (form.date) {
    rows.push(row(t.date, form.date === NO_DATE ? t.notSet : formatDate(form.date, language)));
  }
  return rows.length > 0 ? [...rows, { margin: "md", type: "separator" }] : [];
}

const stepCard = (t: Text, step: number, title: string, body: LineFlexComponent[]): LineOutboundMessage =>
  lineFlex(t.formAltText(step, title), bubble(header(t.formCaption(step), title), body, []));

/** Step 1: the topic. */
async function topicCard(form: DemoForm, language: Language): Promise<LineOutboundMessage> {
  const t = text(language);
  const buttons = await Promise.all(
    topics().map((topic) => stepButton(form, "topic", topic, topic, t.wantsTopic(topic)))
  );
  return stepCard(t, 1, t.topicTitle, buttons);
}

/** Step 2: a day on LINE's date picker, or none yet. */
async function dateCard(form: DemoForm, language: Language): Promise<LineOutboundMessage> {
  const t = text(language);
  return stepCard(t, 2, t.dateTitle, [
    ...chosen(form, language),
    {
      action: datetimePickerAction(t.pickDay, await encode(`${FORM_ACTION_PREFIX}date:${form.id}`), "date", {
        max: addDays(today(), PICKER_DAYS),
        min: addDays(today(), 1),
      }),
      color: brand(),
      height: "sm",
      style: "primary",
      type: "button",
    },
    await stepButton(form, "date", t.noDay, NO_DATE, t.noDaySaid),
  ]);
}

/** Step 3: the part of the day. */
async function slotCard(form: DemoForm, language: Language): Promise<LineOutboundMessage> {
  const t = text(language);
  const buttons = await Promise.all(
    Object.keys(slots()).map((value) => {
      const slot = slotIn(value, language);
      return slot ? stepButton(form, "slot", slot.label, value, slot.text) : undefined;
    })
  );
  return stepCard(t, 3, t.slotTitle, [
    ...chosen(form, language),
    ...buttons.filter((button): button is LineFlexComponent => button !== undefined),
  ]);
}

/** Start a fresh form for this customer and give its first card. */
async function startForm(userId: string, language: Language): Promise<LineOutboundMessage> {
  const form: DemoForm = { id: newId(userId) };
  await state.connect();
  await state.set(wizardKey(userId), form, WIZARD_TTL_MS);
  return topicCard(form, language);
}

/**
 * The form started by a button rather than the agent: a line of guidance and
 * the first card, for a reply of its own.
 */
export async function demoFormStart(userId: string): Promise<LineOutboundMessage[]> {
  const language = await customerLanguage(userId);
  return [lineText(text(language).formIntro), await startForm(userId, language)];
}

/** The finished form as one sentence for the agent, in the customer's language. */
function formSentence(form: DemoForm, language: Language): string {
  const t = text(language);
  return [
    form.topic && t.wantsTopic(form.topic),
    form.date && form.date !== NO_DATE ? t.daySaid(formatDate(form.date, language), form.date) : t.noDaySaid,
    form.slot && slotIn(form.slot, language)?.text,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** A demo request's details as card rows. */
function detailRows(details: DemoDetails, language: Language): LineFlexComponent[] {
  const t = text(language);
  const rows = [row(t.name, details.name), row(t.company, details.company)];
  if (details.phone) {
    rows.push(row(t.phone, details.phone));
  }
  if (details.email) {
    rows.push(row(t.email, details.email));
  }
  rows.push(row(t.interest, details.interest));
  const when = [details.preferredDate && formatDate(details.preferredDate, language), details.preferredTime].filter(
    Boolean
  );
  rows.push(row(t.preferredDay, when.length > 0 ? when.join(" · ") : t.notSet));
  if (details.note) {
    rows.push(row(t.note, details.note));
  }
  return rows;
}

const smallPrint = (text: string): LineFlexComponent => ({
  color: MUTED,
  margin: "lg",
  size: "xs",
  text,
  type: "text",
  wrap: true,
});

/** The details to confirm before saving, with confirm, edit, and cancel. */
async function summaryCard(details: DemoDetails, id: string, language: Language): Promise<LineOutboundMessage> {
  const t = text(language);
  const button = async (
    label: string,
    step: string,
    displayText: string,
    style: "primary" | "secondary"
  ): Promise<LineFlexComponent> => ({
    action: postbackAction(label, await encode(`${FORM_ACTION_PREFIX}${step}`, id), { displayText }),
    flex: 1,
    height: "sm",
    style,
    type: "button",
    ...(style === "primary" ? { color: brand() } : {}),
  });
  return lineFlex(
    t.summaryAltText(details.company),
    bubble(
      header(t.summaryCaption, t.summaryTitle),
      [...detailRows(details, language), smallPrint(t.summaryPrivacy)],
      [
        await button(t.confirm, "confirm", t.confirmSaid, "primary"),
        {
          contents: [
            await button(t.edit, "edit", t.editSaid, "secondary"),
            await button(t.cancel, "cancel", t.cancelSaid, "secondary"),
          ],
          layout: "horizontal",
          spacing: "sm",
          type: "box",
        },
      ]
    )
  );
}

/** What was saved, for the customer to keep. */
async function savedCard(details: DemoDetails, reference: string, language: Language): Promise<LineOutboundMessage> {
  const t = text(language);
  return lineFlex(
    t.savedAltText(reference),
    bubble(
      header(t.savedCaption, `✅ ${reference}`),
      [...detailRows(details, language), smallPrint(t.savedNext)],
      []
    )
  );
}

/** What the customer wanted, for a card row. */
function preference(booking: DemoBooking, language: Language): string {
  const parts = [booking.preferredDate && formatDate(booking.preferredDate, language), booking.preferredTime].filter(
    Boolean
  );
  return parts.length > 0 ? parts.join(" · ") : text(language).notSet;
}

/** Initial value of the sales date-time picker: the customer's day, mid-slot. */
function pickerStart(booking: DemoBooking): string | undefined {
  if (!(booking.preferredDate && booking.preferredDate > today())) {
    return undefined;
  }
  const afternoon = /บ่าย|afternoon/i.test(booking.preferredTime ?? "");
  return `${booking.preferredDate}T${afternoon ? "14:00" : "10:00"}`;
}

/** The sales group's controls for one booking. */
async function salesControls(booking: DemoBooking, claim: boolean, t: Text): Promise<LineFlexComponent[]> {
  const controls: LineFlexComponent[] = [];
  if (claim) {
    controls.push({
      action: postbackAction(t.take, await encode(`${ACTION_PREFIX}claim:${booking.reference}`), {
        displayText: t.takeSaid(booking.reference),
      }),
      height: "sm",
      style: "secondary",
      type: "button",
    });
  }
  const initial = pickerStart(booking);
  controls.push({
    action: datetimePickerAction(
      t.book,
      await encode(`${ACTION_PREFIX}schedule:${booking.reference}`),
      "datetime",
      {
        max: `${addDays(today(), PICKER_DAYS)}T23:59`,
        min: bangkokNow(),
        ...(initial ? { initial } : {}),
      }
    ),
    color: brand(),
    height: "sm",
    style: "primary",
    type: "button",
  });
  const org = salesforce();
  if (org && booking.leadId) {
    controls.push({
      action: uriAction(t.openLead, leadUrl(org, booking.leadId)),
      height: "sm",
      style: "link",
      type: "button",
    });
  }
  return controls;
}

function customerRows(booking: DemoBooking, language: Language): LineFlexComponent[] {
  const t = text(language);
  const rows = [
    row(t.name, booking.name),
    row(t.company, booking.company),
    row(t.interest, booking.interest),
    row(t.preferredDay, preference(booking, language)),
  ];
  if (booking.phone) {
    rows.push(row(t.phone, booking.phone));
  }
  if (booking.email) {
    rows.push(row(t.email, booking.email));
  }
  if (booking.lineDisplayName) {
    rows.push(row("LINE", booking.lineDisplayName));
  }
  return rows;
}

/** The card a new request posts to the sales group, in the team's language. */
async function newRequestCard(booking: DemoBooking): Promise<LineOutboundMessage> {
  const language = salesLanguage();
  const t = text(language);
  return lineFlex(
    t.newRequestAltText(booking.reference, booking.company),
    bubble(
      header(t.newRequestCaption(booking.reference), `🔔 ${booking.company}`),
      customerRows(booking, language),
      await salesControls(booking, true, t)
    )
  );
}

/** The card a customer's request for another day posts to the sales group, in the team's language. */
async function rescheduleCard(booking: DemoBooking, by: string): Promise<LineOutboundMessage> {
  const language = salesLanguage();
  const t = text(language);
  return lineFlex(
    t.rescheduleAltText(booking.reference, booking.company),
    bubble(
      header(t.rescheduleCaption(booking.reference), `🔁 ${booking.company}`),
      [
        row(t.customer, by),
        row(t.newPreferredDay, preference(booking, language)),
        ...(booking.claimedBy ? [row(t.handledBy, personLabel(booking.claimedBy, t))] : []),
      ],
      await salesControls(booking, false, t)
    )
  );
}

/** The card that tells the customer when sales booked the demo. */
async function appointmentCard(booking: DemoBooking, changed: boolean, language: Language): Promise<LineOutboundMessage> {
  const t = text(language);
  const when = formatDate(booking.scheduledAt ?? "", language);
  const rows = [row(t.topic, booking.interest), row(t.reference, booking.reference)];
  if (booking.claimedBy) {
    rows.push(row(t.handledBy, personLabel(booking.claimedBy, t)));
  }
  return lineFlex(
    t.appointmentAltText(when),
    bubble(
      header(changed ? t.appointmentChangedCaption : t.appointmentCaption(settings().company.name), when),
      [
        {
          color: BODY,
          size: "sm",
          text: t.appointmentAsk,
          type: "text",
          wrap: true,
        },
        { margin: "md", type: "separator" },
        ...rows,
      ],
      [
        {
          action: postbackAction(t.accept, await encode(`${ACTION_PREFIX}confirm:${booking.reference}`), {
            displayText: t.acceptSaid,
          }),
          color: brand(),
          height: "sm",
          style: "primary",
          type: "button",
        },
        {
          action: postbackAction(t.anotherDay, await encode(`${ACTION_PREFIX}reschedule:${booking.reference}`), {
            displayText: t.anotherDaySaid,
          }),
          height: "sm",
          style: "secondary",
          type: "button",
        },
      ]
    )
  );
}

async function newDayPicker(booking: DemoBooking, language: Language): Promise<LineOutboundMessage> {
  const t = text(language);
  return lineTemplate(t.newDayAltText, {
    actions: [
      datetimePickerAction(t.pickNewDay, await encode(`${ACTION_PREFIX}newdate:${booking.reference}`), "date", {
        max: addDays(today(), PICKER_DAYS),
        min: addDays(today(), 1),
      }),
    ],
    text: t.newDayAsk,
    type: "buttons",
  });
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

/**
 * Track a new request and post it to the sales group, once per reference: a
 * replayed tool call finds the booking it already saved and does not post
 * again. A failed post is logged and never fails the request itself.
 */
export async function announceBooking(booking: DemoBooking): Promise<void> {
  await state.connect();
  const saved = await state.setIfNotExists(bookingKey(booking.reference), booking, BOOKING_TTL_MS);
  const current = saved ? booking : ((await getBooking(booking.reference)) ?? booking);

  if (!salesGroupId()) {
    console.warn(`[demo] ${booking.reference}: salesGroupId is not set, so no group was told`);
    return;
  }
  const threadId = await salesGroupThreadId(booking.customerUserId);
  if (!threadId) {
    console.warn(
      `[demo] ${booking.reference}: the bot's LINE user ID is unknown outside a LINE chat, so no group was told. ` +
        "Set LINE_BOT_USER_ID to post requests from other channels."
    );
    return;
  }
  if (!(await state.setIfNotExists(notifiedKey(booking.reference), true, BOOKING_TTL_MS))) {
    return;
  }
  try {
    await line.sendLineMessages(threadId, await newRequestCard(current), {
      retryKey: retryKey(`notify:${booking.reference}`),
    });
  } catch (error) {
    // Let a replay try again; the retry key keeps LINE from showing it twice.
    await state.delete(notifiedKey(booking.reference));
    console.error(
      `[demo] ${booking.reference}: could not post to the sales group: ${error instanceof Error ? error.message : error}`
    );
  }
}

/** Write demo fields to the Lead, when there is one. */
async function writeLead(booking: DemoBooking, fields: DemoLeadFields): Promise<void> {
  const org = salesforce();
  if (!(org && booking.leadId)) {
    console.log(`[demo] ${booking.reference}: no Lead to update`, JSON.stringify(fields));
    return;
  }
  await updateDemoFields(org, booking.leadId, fields);
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** The parts of a booking control's action ID. */
function parseAction(actionId: string): { reference: string; step: string } | undefined {
  const match = /^demo:(claim|schedule|confirm|reschedule|newdate):(DEMO-[0-9A-F]{6})$/.exec(actionId);
  return match ? { reference: match[2] ?? "", step: match[1] ?? "" } : undefined;
}

/**
 * Answer a tap on a booking control: in the team's language in the sales
 * group, in the customer's language in their chat.
 *
 * @returns true when the action was one of ours
 */
export async function handleBookingAction(event: ActionEvent): Promise<boolean> {
  const action = parseAction(event.actionId);
  if (!(action && event.thread)) {
    return false;
  }
  const threadId = event.thread.id;
  const reply = (messages: LineOutboundMessage | LineOutboundMessage[]) => line.sendLineMessages(threadId, messages);

  const fromSales = isSalesGroup(threadId);
  const booking = await getBooking(action.reference);
  if (!booking) {
    const language = fromSales ? salesLanguage() : await customerLanguage(event.user.userId);
    await reply(lineText(text(language).notFound(action.reference)));
    return true;
  }

  const fromCustomer =
    !fromSales && booking.customerUserId !== undefined && event.user.userId === booking.customerUserId;

  if (action.step === "claim" || action.step === "schedule") {
    if (!fromSales) {
      console.warn(`[demo] ${action.step} for ${booking.reference} from outside the sales group was ignored`);
      return true;
    }
    if (action.step === "claim") {
      await claim(booking, event.user, reply);
    } else {
      await schedule(booking, event.user, event.value, reply);
    }
    return true;
  }

  if (!fromCustomer) {
    console.warn(`[demo] ${action.step} for ${booking.reference} from someone other than the customer was ignored`);
    return true;
  }
  const language = await customerLanguage(booking.customerUserId);
  if (action.step === "confirm") {
    await confirm(booking, reply, language);
  } else if (action.step === "reschedule") {
    await reply(await newDayPicker(booking, language));
  } else {
    await requestNewDay(booking, event.value, reply, language);
  }
  return true;
}

type Reply = (messages: LineOutboundMessage | LineOutboundMessage[]) => Promise<unknown>;

async function claim(booking: DemoBooking, by: Author, reply: Reply): Promise<void> {
  const t = text(salesLanguage());
  const name = await personName(by);
  if (booking.claimedBy && booking.claimedBy !== name) {
    await reply(lineText(t.alreadyTaken(booking.reference, personLabel(booking.claimedBy, t))));
    return;
  }
  await putBooking({ ...booking, claimedBy: name });
  await reply(lineText(t.taken(personLabel(name, t), booking.reference, booking.company)));
}

async function schedule(booking: DemoBooking, by: Author, value: string | undefined, reply: Reply): Promise<void> {
  const language = salesLanguage();
  const t = text(language);
  if (!(value && DATETIME_PATTERN.test(value) && instant(value).getTime() > Date.now())) {
    await reply(lineText(t.badTime(value ?? "")));
    return;
  }
  const changed = booking.scheduledAt !== undefined;
  const next: DemoBooking = {
    ...booking,
    claimedBy: booking.claimedBy ?? (await personName(by)),
    scheduledAt: value,
    status: "Scheduled",
  };

  try {
    await writeLead(next, { Demo_Date__c: instant(value).toISOString(), Demo_Status__c: "Scheduled" });
  } catch (error) {
    console.error(`[demo] ${booking.reference}: Lead not updated: ${errorText(error)}`);
    await reply(lineText(t.dateNotSaved(booking.reference)));
    return;
  }
  await putBooking(next);

  const when = formatDate(value, language);
  if (!next.customerUserId) {
    await reply(lineText(t.bookedNotFromLine(booking.reference, when)));
    return;
  }
  try {
    await line.sendLineMessages(
      await line.openDM(next.customerUserId),
      await appointmentCard(next, changed, await customerLanguage(next.customerUserId))
    );
  } catch (error) {
    console.error(`[demo] ${booking.reference}: customer not told: ${errorText(error)}`);
    await reply(lineText(t.customerNotTold(booking.reference, when)));
    return;
  }
  await reply(lineText(t.booked(booking.reference, booking.company, when)));
}

/** Push an update to the sales group; a failure only costs the group a line. */
async function tellSales(booking: DemoBooking, messages: LineOutboundMessage | LineOutboundMessage[]): Promise<void> {
  const threadId = await salesGroupThreadId(booking.customerUserId);
  if (!threadId) {
    return;
  }
  try {
    await line.sendLineMessages(threadId, messages);
  } catch (error) {
    console.error(`[demo] ${booking.reference}: sales group not told: ${errorText(error)}`);
  }
}

async function confirm(booking: DemoBooking, reply: Reply, language: Language): Promise<void> {
  const t = text(language);
  if (booking.status === "Confirmed") {
    await reply(lineText(t.alreadyConfirmed));
    return;
  }
  if (!(booking.status === "Scheduled" && booking.scheduledAt)) {
    await reply(lineText(t.awaitingNewTime));
    return;
  }
  const next: DemoBooking = { ...booking, status: "Confirmed" };
  await putBooking(next);
  await reply(lineText(t.confirmed(formatDate(booking.scheduledAt, language))));

  const sales = text(salesLanguage());
  let leadNote = "";
  try {
    await writeLead(next, { Demo_Status__c: "Confirmed" });
  } catch (error) {
    console.error(`[demo] ${booking.reference}: Lead not updated: ${errorText(error)}`);
    leadNote = sales.statusNotSaved;
  }
  const when = formatDate(booking.scheduledAt, salesLanguage());
  await tellSales(next, lineText(`${sales.customerConfirmed(booking.reference, booking.company, when)}${leadNote}`));
}

async function requestNewDay(
  booking: DemoBooking,
  value: string | undefined,
  reply: Reply,
  language: Language
): Promise<void> {
  const t = text(language);
  if (!(value && isBookableDay(value))) {
    await reply(lineText(t.newDayNotBookable));
    return;
  }
  const next: DemoBooking = {
    ...booking,
    preferredDate: value,
    preferredTime: undefined,
    scheduledAt: undefined,
    status: "Reschedule Requested",
  };
  await putBooking(next);
  await reply(lineText(t.newDayRequested(formatDate(value, language))));

  try {
    await writeLead(next, { Demo_Preferred_Date__c: value, Demo_Status__c: "Reschedule Requested" });
  } catch (error) {
    console.error(`[demo] ${booking.reference}: Lead not updated: ${errorText(error)}`);
  }
  await tellSales(next, await rescheduleCard(next, booking.lineDisplayName ?? booking.name));
}

/**
 * Answer a tap on the customer's form or summary, in the customer's
 * language: either a card or notice to reply with, or a sentence to hand the
 * agent as if the customer had typed it.
 *
 * The form's first two steps are answered with the next card; the last hands
 * the agent all three choices at once. Only the newest summary can be
 * confirmed, and only once: a second tap, or one on an older card, would
 * otherwise save the same request twice.
 */
export async function formTap(
  userId: string,
  actionId: string,
  value: string | undefined
): Promise<{ reply: LineOutboundMessage } | { text: string }> {
  const language = await customerLanguage(userId);
  const t = text(language);
  const notice = (words: string) => ({ reply: lineText(words) });
  const expired = notice(t.formExpired);
  const match = /^demo-form:(topic|date|slot|confirm|edit|cancel)(?::([0-9a-f]{8}))?$/.exec(actionId);
  if (!(match && value)) {
    return expired;
  }
  const step = match[1] ?? "";
  await state.connect();

  if (step === "topic" || step === "date" || step === "slot") {
    const form = await state.get<DemoForm>(wizardKey(userId));
    if (!(form && form.id === match[2])) {
      return expired;
    }
    if (step === "topic") {
      if (!topics().includes(value)) {
        return expired;
      }
      const next = { ...form, topic: value };
      await state.set(wizardKey(userId), next, WIZARD_TTL_MS);
      return { reply: await dateCard(next, language) };
    }
    if (step === "date") {
      if (!(value === NO_DATE || isBookableDay(value))) {
        return notice(t.dayNotBookable);
      }
      const next = { ...form, date: value };
      await state.set(wizardKey(userId), next, WIZARD_TTL_MS);
      return { reply: await slotCard(next, language) };
    }
    if (!slots()[value]) {
      return expired;
    }
    const done = { ...form, slot: value };
    await state.set(wizardKey(userId), done, WIZARD_TTL_MS);
    return { text: formSentence(done, language) };
  }

  const summary = await state.get<PendingSummary>(summaryKey(userId));
  if (!(summary && summary.id === value)) {
    return notice(t.summaryStale);
  }
  if (summary.confirmedAt) {
    return notice(t.summarySaving);
  }
  if (step === "confirm") {
    await state.set<PendingSummary>(summaryKey(userId), { ...summary, confirmedAt: new Date().toISOString() }, SUMMARY_TTL_MS);
    return { text: t.confirmToAgent };
  }
  if (step === "cancel") {
    await state.delete(summaryKey(userId));
    return { text: t.cancelSaid };
  }
  return { text: t.editSaid };
}
