/**
 * Show the customer a summary of their demo request to confirm.
 *
 * Like the form, the card rides on the agent's reply, in the customer's
 * language. Its buttons come back as sentences in that language, such as
 * "The details are correct. Please save my request." (`lib/text.ts`). Only
 * the newest summary can be confirmed, and only once, so an old card or a
 * double tap cannot save the request twice.
 */

import { defineTool } from "eve/tools";
import { demoDetailsSchema, normalizeDemoDetails } from "@mintelligence/eve-line-sales-core";
import { offerSummary } from "../lib/demo-booking";
import { customerLanguage } from "../lib/language";
import { text } from "../lib/text";

export default defineTool({
  description:
    "Show the customer a card summarising their demo request, with buttons to confirm, edit, or cancel. " +
    "Call it once you have their name, company, a phone number or an email, and what they want to see, " +
    "instead of writing the summary yourself. Call it again after any change. " +
    "When they confirm, call record_demo_request with exactly the same details.",
  inputSchema: demoDetailsSchema,
  async execute(raw, ctx) {
    const details = normalizeDemoDetails(raw);
    const caller = ctx.session.auth.current;
    if (caller?.authenticator !== "line") {
      return {
        shown: false,
        nextStep: "This chat is not on LINE, so there is no card. Write the summary and ask the customer to confirm it.",
      };
    }
    await offerSummary(caller.principalId, details);
    // The buttons as the customer's card labels them, so the reply names them right.
    const t = text(await customerLanguage(caller.principalId));
    return {
      shown: true,
      nextStep:
        "The summary card appears under your reply. In one short sentence, in the customer's language, ask them " +
        `to check it and tap "${t.confirm}", or "${t.edit}" to change something. Do not repeat the details.`,
    };
  },
});
