# @mintelligence/eve-line-sales

[![npm](https://img.shields.io/npm/v/@mintelligence/eve-line-sales)](https://www.npmjs.com/package/@mintelligence/eve-line-sales)

An [eve](https://eve.dev) extension for a LINE Official Account that sells. It answers on LINE, books product demos with step-by-step Flex cards, saves each request as a Salesforce Lead, and lets the sales team claim and schedule demos from a LINE group. The customer then confirms the date or asks for another in the same chat. LINE runs through [`@mintelligence/chat-adapter-line`](https://github.com/mintelligence-dev/chat-adapter-line).

Add it to an eve agent with one command, which installs this package and writes `agent/extensions/sales.ts`, a starting mount:

```bash
eve add https://cdn.jsdelivr.net/npm/@mintelligence/eve-line-sales/r/line-sales.json
```

Or install it and mount it yourself:

```bash
npm install @mintelligence/eve-line-sales
```

Needs eve 1.4 or later and Node.js 24. Source, the example bot, the Salesforce metadata and the Thai docs are in the [repository](https://github.com/mintelligence-dev/eve-line-sales-extension).

## Mount it

```ts
// agent/extensions/sales.ts
import sales from "@mintelligence/eve-line-sales";

export default sales({
  company: { name: "Acme", contactEmail: "sales@acme.example", website: "https://acme.example" },
  demo: { topics: ["Product A", "Product B"] },
  salesforce: {
    loginUrl: process.env.SALESFORCE_LOGIN_URL,
    clientId: process.env.SALESFORCE_CLIENT_ID,
    clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
  },
  salesGroupId: process.env.LINE_SALES_GROUP_ID,
  redisUrl: process.env.REDIS_URL,
  cards: {
    welcome: {
      type: "card",
      title: "Acme",
      children: [
        { type: "text", content: "Ask us anything about our products." },
        { type: "actions", children: [{ type: "button", id: "ask:demo", label: "Book a demo" }] },
      ],
    },
  },
});
```

Set `LINE_CHANNEL_ACCESS_TOKEN` and `LINE_CHANNEL_SECRET` in the agent's environment; the adapter reads them. Point the LINE channel's webhook at `https://<deployment>/eve/v1/line`.

The file name is the prefix. Mounted as `sales.ts`, the agent gets:

| Contribution | Name | What it does |
|---|---|---|
| Channel | `sales__line` | LINE webhook at `/eve/v1/line`: welcome card, ready-made cards and quick replies, the demo form's taps, the sales group's controls, and the agent's reply with any card a tool queued. |
| Tool | `sales__offer_demo_form` | Puts the first of three form cards (topic → day → part of the day) under the agent's reply. |
| Tool | `sales__show_demo_summary` | Puts a summary card with confirm, edit and cancel under the reply. |
| Tool | `sales__record_demo_request` | Saves the confirmed request as a Lead (or to a local file without Salesforce), shows the customer a card with the reference, and posts the request to the sales group. |
| Instructions | `1-line-messages.md`, `2-demo-booking.ts` | How to answer stickers and media, and the demo-booking steps. They don't set the agent's identity: give it one in your own instructions. |

Turn off eve's optional default tools in `agent/agent.ts` (`defaultTools: false`) unless your agent needs them: anyone who adds the account can talk to it.

## Settings

| Setting | Default | |
|---|---|---|
| `company.name` | required | On cards and as the bot's name. |
| `company.contactEmail` | required | Where the agent sends customers when a request can't be saved. |
| `company.website` | none | Used by the `!` commands. |
| `brandColor` | `#1E40AF` | Header and button colour of the demo cards. |
| `demo.topics` | required | Step 1 of the form. |
| `demo.slots` | morning / afternoon / any | Step 3: `{ value: { label, text } }`. |
| `demo.leadSource` | `"LINE"` | Lead Source on each Lead. |
| `demo.requestsFile` | `.data/demo-requests.jsonl` | Where requests go without Salesforce (`/tmp/…` on Vercel). |
| `salesforce.loginUrl`, `clientId`, `clientSecret` | none | An External Client App with the client credentials flow, on the org's My Domain. Leave any out to keep requests locally. |
| `salesGroupId` | none | The sales team's LINE group. Without it, requests are saved but no group is told. |
| `redisUrl` | none | Chat SDK state: reply tokens, subscriptions, the greeting flag and bookings. In memory without it, which loses everything on a cold start. |
| `cards.welcome` | required | A Chat SDK card sent the first time someone writes. |
| `cards.info` | `{}` | LINE Flex messages sent at once for a button or chip, by action ID. |
| `cards.askPrompts` | `{}` | Questions the agent answers for an "ask more" button, by action ID. |
| `cards.followUps` | `[]` | Quick-reply chips under every answer. |
| `cards.demoActionId` | `"ask:demo"` | Action ID that opens the demo form at once. |
| `showcase` | off | `{ photoUrl, secondPhotoUrl, iconUrl, location }` turns on the `!` commands that show what LINE can render. |

## Salesforce

The Lead fields (`Demo_Reference__c`, `Demo_Status__c`, `Demo_Date__c`, `Demo_Preferred_Date__c`), the External Client App and the permission sets are in the repository's [`salesforce/`](https://github.com/mintelligence-dev/eve-line-sales-extension/tree/main/salesforce) folder, ready to deploy with the `sf` CLI. The README explains the setup.

## License

[MIT](LICENSE) © 2026 M Intelligence
