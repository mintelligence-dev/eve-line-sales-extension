/**
 * LINE channel.
 *
 * Bridges the LINE Messaging API to this agent through the Chat SDK channel:
 * the adapter owns LINE auth, webhook signature verification, and delivery,
 * while eve owns session dispatch, typing, and the reply.
 *
 * Webhook URL: POST https://<deployment>/eve/v1/line
 */

import {
  decodeThreadId,
  lineText,
  withQuickReplies,
} from "@mintelligence/chat-adapter-line";
import type { ActionEvent, Message, Thread } from "chat";
import { chatSdkChannel } from "eve/channels/chat-sdk";
import {
  demoFormStart,
  FORM_ACTION_PREFIX,
  formTap,
  handleBookingAction,
  takeAttachments,
} from "../lib/demo-booking";
import { askPrompt, followUps, infoCard, welcomeCard } from "../lib/cards";
import { customerLanguage, noteCustomerLanguage, replyLanguageContext, salesLanguage } from "../lib/language";
import { line, state, withDisplayName } from "../lib/line";
import { salesGroupId, settings } from "../lib/settings";
import { handleShowcaseAction, runShowcaseCommand } from "../lib/showcase";
import { text } from "../lib/text";

const { bot, channel, send } = chatSdkChannel({
  adapters: { line },
  events: {
    /**
     * eve's default posts the answer as Markdown. Rendering it through the
     * adapter instead gives the same result — plain text for short answers,
     * a Flex card when the answer has headings or a table — plus quick-reply
     * chips under it, and any demo card a tool queued this turn (the form,
     * the summary to confirm, the saved request), all in the customer's
     * language.
     */
    async "content.completed"(event, context) {
      const { kind, phase, value } = event.data;
      // Narration is text written before a tool call; only the turn's reply is posted.
      if (kind !== "text" || phase === "narration" || typeof value !== "string" || !value) {
        return;
      }
      const thread = context.channel.thread;
      if (!thread) {
        return;
      }
      const messages = await line.renderLineMessages({
        markdown: value,
      });
      const { sourceId, sourceType } = decodeThreadId(thread.id);
      const customer = sourceType === "user" ? sourceId : undefined;
      if (customer) {
        messages.push(...(await takeAttachments(customer)));
      }
      const last = messages.at(-1);
      if (!last) {
        return;
      }
      messages[messages.length - 1] = withQuickReplies(last, followUps(await customerLanguage(customer)));
      await line.sendLineMessages(thread.id, messages);
    },
  },
  // LINE has no message-edit API, so a streamed reply cannot be edited in
  // place. One post per turn is the only shape the platform supports.
  streaming: false,
  state,
  userName: settings().company.name,
});

/**
 * An action event's thread, typed the way `send` takes it. Chat SDK types it
 * with unknown thread state, but it is the same adapter's thread.
 */
function sendThread(thread: Thread<unknown, unknown>): Parameters<typeof send>[1]["thread"] {
  return thread as Parameters<typeof send>[1]["thread"];
}

/**
 * The LINE user behind a turn, as eve session auth.
 *
 * The adapter has already verified the webhook signature, so the user ID is
 * LINE's own. Tools read it from `ctx.session.auth.current`; the demo-request
 * tool stores it so sales can follow up in the same chat.
 */
function lineCaller(author: { fullName?: string; userId: string }) {
  const attributes: Record<string, string> = {};
  // A bare user ID is not a name: it would end up on the sales group's card.
  if (author.fullName && author.fullName !== author.userId) {
    attributes.displayName = author.fullName;
  }
  return {
    attributes,
    authenticator: "line",
    principalId: author.userId,
    principalType: "user",
  };
}

/** Thread state: whether this conversation has already seen the welcome card. */
interface LineThreadState extends Record<string, unknown> {
  greeted?: boolean;
}

/**
 * A first message from someone new: greet, then let the agent answer it.
 *
 * The welcome card is in the language of that message. A showcase command
 * ("!help", "!date_picker", …) is answered without the agent and does not
 * subscribe the thread, so the next ordinary message still gets the welcome
 * card.
 */
bot.onDirectMessage(async (thread: Thread<LineThreadState>, message: Message) => {
  if (await runShowcaseCommand(line, thread, message)) {
    return;
  }

  const language = await noteCustomerLanguage(message.author.userId, message);
  const state = await thread.state;

  if (!state?.greeted) {
    try {
      await thread.post({ card: welcomeCard(language), fallbackText: settings().company.name });
      await thread.setState({ greeted: true });
    } catch (error) {
      // The customer's message still deserves an answer. Leave `greeted`
      // unset so the next message tries the welcome card again.
      console.error("[line] welcome card failed; answering without it", error);
    }
  }

  await thread.subscribe();
  await send(message.text, {
    auth: lineCaller(message.author),
    context: replyLanguageContext(language),
    thread,
    title: "LINE enquiry",
  });
});

/** Follow-up messages in a thread the agent is already subscribed to. */
bot.onSubscribedMessage(async (thread: Thread, message: Message) => {
  if (await runShowcaseCommand(line, thread, message)) {
    return;
  }
  const language = await noteCustomerLanguage(message.author.userId, message);
  await send(message.text, { auth: lineCaller(message.author), context: replyLanguageContext(language), thread });
});

/**
 * Card buttons, quick-reply chips, "Ask more" taps, demo booking controls,
 * and showcase controls.
 *
 * The three welcome-card buttons answer at once with ready-made cards, so
 * they cost no model call. An "Ask more" button on a card, and a tap on the
 * demo form, is turned into what a person would have typed and answered by
 * the agent. Booking controls in the sales group and the customer's answer to
 * a booked date are handled without the agent. A tap carries no text, so
 * everything answers in the language the customer last wrote in.
 */
bot.onAction(async (event: ActionEvent) => {
  if (!event.thread) {
    console.warn(`[line] action "${event.actionId}" arrived without a thread`);
    return;
  }

  if (await handleShowcaseAction(line, event)) {
    return;
  }
  if (await handleBookingAction(event)) {
    return;
  }

  if (event.actionId.startsWith(FORM_ACTION_PREFIX)) {
    if (!event.thread.isDM) {
      return;
    }
    const tap = await formTap(event.user.userId, event.actionId, event.value);
    if ("reply" in tap) {
      await line.sendLineMessages(event.thread.id, tap.reply);
      return;
    }
    await send(tap.text, {
      auth: lineCaller(await withDisplayName(event.user)),
      context: replyLanguageContext(await customerLanguage(event.user.userId)),
      thread: sendThread(event.thread),
    });
    return;
  }

  // "Book a demo" opens the demo form at once instead of asking the agent to.
  if (event.actionId === settings().cards.demoActionId && event.thread.isDM) {
    await line.sendLineMessages(event.thread.id, await demoFormStart(event.user.userId));
    return;
  }

  const language = await customerLanguage(event.user.userId);
  const card = infoCard(event.actionId, language);
  if (card) {
    await line.sendLineMessages(
      event.thread.id,
      withQuickReplies(card, followUps(language, event.actionId))
    );
    return;
  }

  const prompt = askPrompt(event.actionId, language);
  if (!prompt) {
    // Rich menu and LIFF postbacks reach here too; the adapter passes them
    // through rather than guessing. Log so a stray tap is diagnosable.
    console.warn(`[line] no prompt mapped for action "${event.actionId}"`);
    return;
  }

  await send(prompt, {
    auth: lineCaller(await withDisplayName(event.user)),
    context: replyLanguageContext(language),
    thread: sendThread(event.thread),
    title: "LINE enquiry",
  });
});

/**
 * The bot joined a group or a multi-person chat.
 *
 * It answers customers one to one only, so the one group it stays in is the
 * sales team's, where demo requests are posted. Until `salesGroupId`
 * is set, joining a group tells the team the ID to set; after that, any other
 * group or chat gets a short note, in the default customer language, and the
 * bot leaves.
 */
line.onLineEvent("join", async (_event, { threadId }) => {
  if (!threadId) {
    return;
  }
  const { sourceId, sourceType } = decodeThreadId(threadId);
  const salesGroup = salesGroupId();

  if (sourceType === "group" && sourceId === salesGroup) {
    await line.sendLineMessages(threadId, lineText(text(salesLanguage()).joinedSalesGroup));
    return;
  }
  if (sourceType === "group" && !salesGroup) {
    console.log(`[line] joined group ${sourceId}; set salesGroupId to it to post demo requests there`);
    await line.sendLineMessages(threadId, lineText(text(salesLanguage()).joinedOtherGroup(sourceId)));
    return;
  }
  await line.sendLineMessages(threadId, lineText(text(settings().language.customerDefault).leavingGroup));
  await line.leaveChat(threadId);
});

export default channel;
