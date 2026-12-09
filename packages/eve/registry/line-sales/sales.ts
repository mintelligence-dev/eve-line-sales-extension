import sales from "@mintelligence/eve-line-sales";

// LINE sales: the LINE channel (webhook /eve/v1/line), the demo tools (sales__offer_demo_form,
// sales__show_demo_summary, sales__record_demo_request) and the demo-booking instructions.
// LINE_CHANNEL_ACCESS_TOKEN and LINE_CHANNEL_SECRET are read from the environment.
// Anyone who adds your LINE account can talk to the agent: turn off eve's optional default
// tools with `defaultTools: false` in agent/agent.ts.
// Every setting: https://github.com/mintelligence-dev/eve-line-sales-extension/tree/main/packages/eve
export default sales({
  company: {
    name: "REPLACE_WITH_YOUR_COMPANY", // shown on the cards and as the bot's name
    contactEmail: "sales@your-company.example", // where customers go when a request can't be saved
    // website: "https://your-company.example",
  },

  // Step 1 of the demo form: what the customer can ask to see.
  demo: { topics: ["Product A", "Product B"] },

  // Demo requests become Salesforce Leads (see the README, "Set up Salesforce"). Without these,
  // requests are appended to a local file instead.
  salesforce: {
    loginUrl: process.env.SALESFORCE_LOGIN_URL,
    clientId: process.env.SALESFORCE_CLIENT_ID,
    clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
  },

  // The sales team's LINE group, where new requests are posted and demos are booked.
  salesGroupId: process.env.LINE_SALES_GROUP_ID,

  // Redis keeps reply tokens and bookings across serverless functions. Without it, state lives
  // in memory and is lost on every cold start.
  redisUrl: process.env.REDIS_URL,

  cards: {
    // Sent the first time someone messages the account, answered without the model.
    welcome: {
      type: "card",
      title: "REPLACE_WITH_YOUR_COMPANY",
      children: [
        { type: "text", content: "Ask us anything about our products." },
        { type: "actions", children: [{ type: "button", id: "ask:demo", label: "Book a demo" }] },
      ],
    },
  },
});
