# @mintelligence/eve-line-sales-core

[![npm](https://img.shields.io/npm/v/@mintelligence/eve-line-sales-core)](https://www.npmjs.com/package/@mintelligence/eve-line-sales-core)

The demo-booking rules on their own, with no LINE or eve dependency. [`@mintelligence/eve-line-sales`](https://www.npmjs.com/package/@mintelligence/eve-line-sales) uses them.

- **Dates:** booking runs on Bangkok time.
  - `bangkokNow`, `today` and `addDays`
  - `isBookableDay` (from tomorrow to 90 days ahead)
  - `thaiDate`, which writes "ศุกร์ 20 พ.ย. 69 10:00 น.", `englishDate`, which writes "Fri 20 Nov 2026, 10:00", and `formatDate`, which picks one by language
- **Languages:** `th` and `en`.
  - `detectLanguage`, which reads a customer's message as Thai when it has any Thai script and as English when it has other letters, and says nothing for emoji, numbers, links, email addresses or a `!` command
  - `nextLanguage`, the language to keep after a message: like `detectLanguage`, except that contact details typed in English (`hasContactDetails`: an email address or a phone number) keep a customer in Thai
  - `localized` and `localizedEntries`, which pick English content for English and fall back to the default content
- **Demo requests:**
  - `demoDetailsSchema` (zod);
  - `normalizeDemoDetails`, which trims the details and requires a phone number or an email. It also checks the email and that the preferred day can still be booked.
- **Salesforce:**
  - `salesforceConfig`, `createLead`, `updateDemoFields`, `leadUrl` and `SalesforceError`.
  - The client signs in with the client credentials flow of an External Client App and signs in again once when the token expires.
  - A repeated `Demo_Reference__c` counts as already saved, so a retried request never creates a second Lead.

```bash
npm install @mintelligence/eve-line-sales-core
```

```ts
import { createLead, salesforceConfig } from "@mintelligence/eve-line-sales-core";

const org = salesforceConfig({
  loginUrl: process.env.SALESFORCE_LOGIN_URL,
  clientId: process.env.SALESFORCE_CLIENT_ID,
  clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
});
if (org) {
  await createLead(org, { Company: "Acme", LastName: "Jaidee", Demo_Reference__c: "DEMO-ABC123" });
}
```

Source and tests are in the [repository](https://github.com/mintelligence-dev/eve-line-sales-extension).

## License

[MIT](LICENSE) © 2026 M Intelligence
