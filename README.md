# eve LINE Sales Extension

Answer customers on a LINE Official Account, book product demos into Salesforce Leads with step-by-step Flex cards, and let the sales team schedule them from a LINE group. Built for [eve](https://eve.dev) agents, with M Intelligence's own bot as the example.

[![CI](https://github.com/mintelligence-dev/eve-line-sales-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/mintelligence-dev/eve-line-sales-extension/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![eve](https://img.shields.io/badge/eve-1.11-black)](https://eve.dev)
[![LINE](https://img.shields.io/badge/LINE-Messaging%20API-06C755?logo=line&logoColor=white)](https://developers.line.biz/en/docs/messaging-api/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![eve on npm](https://img.shields.io/npm/v/@mintelligence/eve-line-sales?label=eve)](https://www.npmjs.com/package/@mintelligence/eve-line-sales)
[![core on npm](https://img.shields.io/npm/v/@mintelligence/eve-line-sales-core?label=core)](https://www.npmjs.com/package/@mintelligence/eve-line-sales-core)

**English** · [ภาษาไทย](README.th.md)

Deploy your own copy of the example bot. The button asks for your LINE channel and an AI Gateway key, and sets up Redis ([step by step](#deploy-the-example-bot)):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-line-sales-extension&root-directory=examples%2Fmintel-line-agent&project-name=mintel-line-agent&repository-name=mintel-line-agent&env=LINE_CHANNEL_ACCESS_TOKEN%2CLINE_CHANNEL_SECRET%2CAI_GATEWAY_API_KEY&envDescription=LINE_CHANNEL_ACCESS_TOKEN%20and%20LINE_CHANNEL_SECRET%3A%20LINE%20Developers%20Console%20%3E%20your%20Messaging%20API%20channel.%20AI_GATEWAY_API_KEY%3A%20Vercel%20%3E%20AI%20Gateway%20%3E%20API%20Keys%2C%20with%20a%20budget.%20Redis%20%28Upstash%29%20is%20added%20on%20this%20page%3B%20Salesforce%20and%20the%20sales%20team%27s%20LINE%20group%20are%20optional%20%28see%20README%29.&envLink=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-line-sales-extension%23environment-variables&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%2C%22allowConnectExistingProduct%22%3Atrue%7D%5D)

> The packages were renamed: `@eve-line-sales-extension/eve` is now `@mintelligence/eve-line-sales`, and `@eve-line-sales-extension/core` is now `@mintelligence/eve-line-sales-core`. See the [changelog](CHANGELOG.md).

## What is in this repository

| | What it is | How to use it |
|---|---|---|
| [`packages/eve`](packages/eve) | The eve extension: a LINE channel, the three demo tools, the demo-booking instructions, the demo and sales-group cards, and optional `!` showcase commands | `eve add` with one command ([Quick start](#quick-start-add-it-to-your-agent)) |
| [`packages/core`](packages/core) | The rules on their own, with no LINE or eve dependency: Bangkok booking dates, demo request checks, and a Salesforce client for demo Leads | `npm install @mintelligence/eve-line-sales-core` |
| [`examples/mintel-line-agent`](examples/mintel-line-agent) | M Intelligence's own bot built on the extension: company knowledge, ready-made cards and quick replies | [Deploy your own copy](#deploy-the-example-bot) |
| [`salesforce/`](salesforce) | Org metadata: the External Client App, the Demo fields on Lead, and permission sets | [Set up Salesforce](#set-up-salesforce) |

## How it works

```
customer ── LINE ──▶ /eve/v1/line ── adapter: signature check · reply token kept in Redis
                          │
                          ├─ ! commands · ready-made card buttons · demo form steps ──▶ answered at once, no model
                          │
                          └─ eve agent ── offer_demo_form · show_demo_summary · record_demo_request
                                                                     │
customer ◀── answer + cards (reply) ◀───────────┘             Salesforce Lead
                                                                     │
sales LINE group ◀── new request card ── take it · book a date ──▶ customer confirms / asks for another day ──▶ Lead updated
```

1. **Answers customers on LINE** about the company, its services and published customer cases, in the language they write in, from the content in `examples/mintel-line-agent/agent/instructions/`. Short answers are plain text; answers with several headings or a table become Flex cards.
2. **Welcome card and ready-made cards:** a first message gets a card with Services / Customer cases / Contact sales, answered at once without the model, and quick-reply chips sit under every answer. **Every card follows the customer's language:** Thai for a customer who writes in Thai, English for one who writes in English. Cards in the sales team's group are in the team's language (Thai by default).
3. **Books demos:** three small cards, one at a time (topic → a day on LINE's calendar → part of the day) → a summary card to **confirm / edit / cancel** → a **Salesforce Lead**, with a card carrying the reference code for the customer.
4. **Sales schedule from a LINE group:** each new request is posted as a card in the sales team's group with **Take it** / **Book a date** / **Open the Lead in Salesforce**. Once booked, the customer gets a card to **confirm** or **ask for another day**, and the Lead follows every step.
5. **Showcase commands:** a message starting with `!` is answered with a ready-made sample in English, no model involved, covering every message type LINE can show (`!help` for the menu).
6. **Never quotes prices or invents facts:** anything it has no information on, or a request for a person, goes to the sales team's contact details.

## Safeguards

| Rule | How it is enforced |
|---|---|
| Forged webhooks are rejected | The adapter checks `x-line-signature` with `LINE_CHANNEL_SECRET`. Events LINE redelivers are dropped by `webhookEventId` in Redis. |
| The agent never quotes prices, invents facts, makes promises for the company, or asks for sensitive data | Rules in `examples/mintel-line-agent/agent/instructions.md`. Company facts come only from `examples/mintel-line-agent/agent/instructions/`; nothing is fetched from the web at answer time. |
| One request never becomes two Leads | Only the newest summary can be confirmed, and only once (`formTap()`). The reference code is derived from the tool call, so a replay gets the same one. `Demo_Reference__c` is unique in Salesforce. |
| Nobody else can press the booking buttons | Booking controls work only in the `LINE_SALES_GROUP_ID` group, and the confirm buttons only for the request's own customer (`handleBookingAction()`). The bot leaves any other group it is invited to. |
| Salesforce access is minimal | Signs in as an integration user with OAuth client credentials. Its permission set can create and edit Leads, never delete them, and opens no other object. |
| A Salesforce outage never misleads the customer | If saving fails, the agent gives no reference code and offers the sales email instead, and the whole request is logged for manual entry. If Salesforce refuses a booked date, the customer is not told and the group sees why. |
| LINE quota is not wasted | Reply tokens live in Redis, so answers go out as free replies even from a different function. Cards a tool asks for ride on the same reply (`takeAttachments()`). Pushes carry an `X-Line-Retry-Key`, so a retry never delivers twice. |

## Quick start: add it to your agent

Needs Node.js 24 and an eve project (`npx eve@latest init my-agent`). Add the extension with one command:

```bash
eve add https://cdn.jsdelivr.net/npm/@mintelligence/eve-line-sales/r/line-sales.json
```

This installs the package and writes `agent/extensions/sales.ts`. Put your company and demo topics in that file and set `LINE_CHANNEL_ACCESS_TOKEN` and `LINE_CHANNEL_SECRET`. Then set `defaultTools: false` in `agent/agent.ts`, because anyone who adds the account can talk to the agent.

Or install it yourself:

```bash
npm install @mintelligence/eve-line-sales
```

Then mount it with one file:

```ts
// agent/extensions/sales.ts
import sales from "@mintelligence/eve-line-sales";

export default sales({
  company: { name: "Acme", contactEmail: "sales@acme.example", website: "https://acme.example" },
  demo: { topics: ["Product A", "Product B"] },
  salesforce: {                                  // leave out to keep requests in a local file
    loginUrl: process.env.SALESFORCE_LOGIN_URL,
    clientId: process.env.SALESFORCE_CLIENT_ID,
    clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
  },
  salesGroupId: process.env.LINE_SALES_GROUP_ID, // leave out to tell no group
  redisUrl: process.env.REDIS_URL,               // leave out to keep state in memory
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

The extension's own cards (the demo form, the summary, the booked date, the sales group's cards) come in Thai and English. A customer gets the language of their latest message with words in it, remembered per LINE user; until they write, `language.customerDefault` (default `"th"`). The sales group always gets `language.salesGroup` (default `"th"`). Your own ready-made content goes in `cards`, with English versions for English-speaking customers in `cards.en` ([Languages](packages/eve#languages)).

Your agent gets the `sales__line` channel (webhook at `/eve/v1/line`), the `sales__offer_demo_form`, `sales__show_demo_summary` and `sales__record_demo_request` tools, and the demo-booking instructions. The extension only describes the booking flow; your agent keeps its own identity and model. Set `LINE_CHANNEL_ACCESS_TOKEN` and `LINE_CHANNEL_SECRET` in the agent's environment, and turn off eve's optional default tools with `defaultTools: false` in `agent/agent.ts`, because anyone who adds the account can talk to it.

[`examples/mintel-line-agent/line-sales.config.ts`](examples/mintel-line-agent/line-sales.config.ts) sets every value, including ready-made info cards and quick replies in Thai and English, and the `!` showcase. Every setting is described in [`packages/eve`](packages/eve#settings).

Needs eve 1.11 or later (below 2.0) and Node.js 24.

## Deploy the example bot

1. Click **Deploy with Vercel** and sign in.
2. Under **Add Products → Storage**, click **Add** on Upstash to create a Redis database (free plan works) or connect an existing one; `REDIS_URL` is set for you. Pick the same region as your functions (Vercel's default is Washington, D.C., `iad1`).
3. Fill in the 3 values (see [the table below](#values-asked-for-on-deploy)) and deploy.
4. In LINE Developers Console → your channel → **Messaging API**, set the **Webhook URL** to `https://<your-domain>/eve/v1/line`, press **Verify**, and turn on **Use webhook**. Turn off **Auto-reply messages** and **Greeting messages**, or LINE's canned replies will compete with the bot.
5. (Optional) To save demo requests in Salesforce, follow [Set up Salesforce](#set-up-salesforce).
6. (Optional) To post requests to the sales team, follow [Set up the sales team's LINE group](#set-up-the-sales-teams-line-group).
7. **Redeploy** after adding variables, then add the bot as a friend with the QR code on the Messaging API tab and say hello.

### Values asked for on deploy

| Variable | What it is | Where to get it |
|---|---|---|
| `LINE_CHANNEL_ACCESS_TOKEN` | Token for sending LINE messages | LINE Developers Console → channel → Messaging API → **Channel access token (long-lived)** → Issue |
| `LINE_CHANNEL_SECRET` | Verifies webhook signatures | LINE Developers Console → channel → Basic settings → **Channel secret** |
| `AI_GATEWAY_API_KEY` | Key for the model the bot answers with, through Vercel AI Gateway (`examples/mintel-line-agent/agent/agent.ts`). Give it a budget | Vercel → **AI Gateway** → API Keys → Create key, then AI Gateway → Budgets |

Since September 2024 a Messaging API channel can no longer be created directly in LINE Developers Console: create a LINE Official Account in [LINE Official Account Manager](https://manager.line.biz/) and enable the Messaging API from there.

## Set up Salesforce

Without it the bot still takes demo requests, but keeps them in a file (`.data/demo-requests.jsonl` locally, or `/tmp` plus the log on Vercel). Everything the org needs is in `salesforce/`, a Salesforce DX project. Once, as an org admin:

1. **Create the integration user.** Setup → Users → New User, license *Salesforce Integration*, profile *Minimum Access - API Only Integrations*, then add the permission set license *Salesforce API Integration*. Never use an admin.
2. **Deploy:**
   ```bash
   cd salesforce
   SF_RUN_AS_USERNAME=<integration username> sf project deploy start --source-dir force-app -o <org>
   sf org assign permset -n M_Intel_LINE_Agent_Integration -b <integration username> -o <org>
   ```
3. **Let sales see the booking.** Assign `M Intel LINE Agent - Sales` to the sales team and add the four Demo fields to the Lead page layout.
4. **Copy the credentials.** Setup → External Client App Manager → M Intel LINE Agent → Settings → OAuth Settings → *Consumer Key and Secret* give `SALESFORCE_CLIENT_ID` and `SALESFORCE_CLIENT_SECRET`; the org's My Domain URL is `SALESFORCE_LOGIN_URL`.
5. **Check routing.** Without an active Lead assignment rule, every Lead stays with the integration user. If Lead Source is a restricted picklist, add `LINE` to it or set `SALESFORCE_LEAD_SOURCE`.
6. **Let the bot edit Leads handed to sales.** With a *Private* or *Public Read Only* Lead sharing model, put the integration user in a public group and add a criteria-based sharing rule: Lead Source equals `LINE`, shared with that group as *Read/Write*. Without it, booking a date in the LINE group answers that Salesforce refused the update.

| Lead field | Filled from |
|---|---|
| First Name, Last Name, Company, Email, Phone | What the customer gave |
| Lead Source | `LINE`, or `SALESFORCE_LEAD_SOURCE` |
| Demo Reference | The customer's reference code; unique |
| Demo Preferred Date | The customer's preferred day; updated when they ask for another |
| Demo Status | `Requested` → `Scheduled` → `Confirmed` or `Reschedule Requested` |
| Demo Date | The date and time sales booked in the LINE group |
| Description | Reference, topic, preferred day and time, note, LINE name and user ID |

`client credentials flow not enabled` in the log means the flow is on in only one of OAuth Settings and OAuth Policies; `no client credentials user enabled` means the Run As user is missing.

## Set up the sales team's LINE group

1. LINE Developers Console → Messaging API → **Allow bot to join group chats** → Edit (opens LINE Official Account Manager) → accept invitations to groups and multi-person chats.
2. Add the bot as a friend and invite it to the sales group. It replies with the group ID.
3. Set `LINE_SALES_GROUP_ID` to that ID in Vercel and **Redeploy**.

Once it is set, the bot leaves any other group it is invited to, since it only talks to customers one to one. Customer contact details are posted in this group, so keep it to the sales team.

## The example bot

### Environment variables

Every variable is described in [`.env.example`](examples/mintel-line-agent/.env.example). **Never commit `.env.local` or real values.** Required: `LINE_CHANNEL_ACCESS_TOKEN`, `LINE_CHANNEL_SECRET`, `AI_GATEWAY_API_KEY`, and on Vercel `REDIS_URL` (without it state lives in memory, is lost on every cold start, and answers turn into pushes). For Salesforce: all three of `SALESFORCE_LOGIN_URL`, `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET` (otherwise requests go to a file), plus optional `SALESFORCE_LEAD_SOURCE` (default `LINE`). For the sales group: `LINE_SALES_GROUP_ID` (otherwise requests are saved but no group is told). Optional: `AI_MODEL` (any `provider/model` id on AI Gateway, default `anthropic/claude-sonnet-5`), `LINE_BOT_USER_ID` (normally looked up from LINE) and `DEMO_REQUESTS_FILE` (where requests go without Salesforce). Changes in Vercel take effect after a **Redeploy**.

### Costs

**LINE:** replies are free; pushes count against the LINE Official Account plan's monthly quota. This bot pushes in four cases: the first answer in a new chat (the welcome card used the reply), the new-request card to the group, the customer's answer to the group, and the booked date to the customer. **A push to a group counts once per member:** with ten people in the group, one booking the customer confirms uses about 21 messages. LINE Official Account Manager shows how much is left.

**Model:** billed per token through [AI Gateway](https://vercel.com/docs/ai-gateway/pricing) at the provider's list price; **not yet measured from live use**. Set a budget on the key as the hard spending cap. `!` commands, ready-made card buttons and the demo form steps never call the model.

**Other services:** the Vercel Hobby plan is fine for trying it out, but commercial use requires Pro. Upstash Redis has a free tier for testing; check each provider for current prices and limits.

### Showcase commands

| Group | Commands |
|---|---|
| Cards | `!card` `!buttons` `!table_card` |
| Pickers and quick replies | `!date_picker` `!time_picker` `!datetime_picker` `!quickreply` |
| LINE message types | `!flex` `!template` `!confirm` `!carousel` `!image_carousel` `!sticker` `!image` `!location` |
| Answers and more | `!markdown` `!table` `!wide_table` `!code` `!blockquote` `!long` `!emoji` `!sender` `!quote` `!loading` |

The samples are in English for everyone. Quick replies, the loading animation and the clipboard action work in the LINE mobile apps only.

## Develop

Requires **Node.js 24**.

```bash
npm install                                     # the whole workspace
cp examples/mintel-line-agent/.env.example examples/mintel-line-agent/.env.local   # fill in real values
npm run dev                                     # eve dev on http://127.0.0.1:2000
cloudflared tunnel --url http://localhost:2000  # LINE only calls HTTPS (or: ngrok http 2000)
```

Then set the channel's Webhook URL to `https://<tunnel>/eve/v1/line`.

| Command | |
|---|---|
| `npm run dev` | Run the example bot locally (builds core first) |
| `npm test` | Unit tests for `packages/core`, and the extension's cards in both languages |
| `npm run typecheck` | Type-check the whole workspace |
| `npm run build` | Build core, the extension and the example bot |
| `npm run probe` | Send a LINE-signed webhook to the local bot, no LINE account needed |
| `npm run deploy -w mintel-line-agent` | Deploy the example bot to Vercel production (`eve deploy`) |
| `npm run leads -w mintel-line-agent` | List demo requests kept in the local file |

Every level of testing is described in [TESTING.md](TESTING.md).

```
packages/
  core/                     @mintelligence/eve-line-sales-core · no LINE or eve dependency · unit tested
    src/dates.ts            Bangkok dates, the bookable window, Thai and English dates
    src/language.ts         which language a customer writes in, and English content with a fallback
    src/demo-details.ts     what a demo request holds, and its checks
    src/salesforce.ts       sign-in, Lead creation, and Demo field updates over the REST API
  eve/                      @mintelligence/eve-line-sales · the extension an agent mounts
    extension/extension.ts  config: company, demo topics, Salesforce, sales group, Redis, cards
    extension/channels/line.ts   the LINE channel: welcome card, buttons, group joins, cards on replies
    extension/tools/        offer_demo_form · show_demo_summary · record_demo_request
    extension/instructions/ the demo-booking steps, and how to answer stickers and media
    extension/lib/          adapter + state, demo and sales-group cards, their words in Thai and English, each customer's language, the ! commands
    test/                   the cards in both languages, and the showcase, against a stubbed LINE
examples/mintel-line-agent/ M Intelligence's bot, what the Deploy button installs
  line-sales.config.ts      company details, ready-made cards and quick replies in Thai and English, values from env
  agent/agent.ts            the model (AI_MODEL via AI Gateway) and defaultTools: false
  agent/extensions/sales.ts mounts the extension with the config above
  agent/instructions/       identity, rules, company, services and use cases
  scripts/                  probe-webhook.mjs, list-demo-requests.mjs
  .env.example              every environment variable
salesforce/                 org metadata: External Client App, Lead fields, permission sets
```

Built with [eve](https://eve.dev) · Vercel AI SDK 7 and AI Gateway · Vercel [Chat SDK](https://chat-sdk.dev) 4 with `@mintelligence/chat-adapter-line` · LINE Messaging API · Upstash Redis (`@chat-adapter/state-redis`) · Salesforce REST API · Zod 4 · TypeScript 7.

## Limits

- **The company knowledge is a snapshot** of the website from September 2026; update both `examples/mintel-line-agent/agent/instructions/` and `examples/mintel-line-agent/line-sales.config.ts` (both languages) together.
- **One sales group only**, and an org with a Private Lead sharing model needs a sharing rule before the bot can edit Leads.
- **The first answer in a new chat is a push**, because the welcome card used that message's reply token.
- **Two languages, told apart by script.** Cards come in Thai and English only. A message with words and no Thai script counts as English, so a Thai customer who writes a whole message in English gets English cards until they write Thai again. Contact details typed in English are the exception and keep Thai, but only when the message has an email address or a phone number: a name and company alone count as English.
- **Automated tests cover `packages/core` and the extension's cards.** The LINE channel and the tools are tested as described in [TESTING.md](TESTING.md), and there is no alerting yet.

## Contributing

Issues and pull requests are welcome. Please make sure `npm run typecheck`, `npm test` and `npm run build` pass before opening a PR, and open an issue first for larger changes. Never commit keys or `.env.local`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the rules, the [Code of Conduct](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## Contributors

- [Nattawut Tanthai](https://github.com/NattawutTanthai): author of the original LINE agent
- The M Intelligence team

## License

[MIT](LICENSE) © 2026 M Intelligence
