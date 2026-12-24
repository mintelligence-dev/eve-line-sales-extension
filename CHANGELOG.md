# Changelog

Changes that matter to people who install the packages. Versions follow [Semantic Versioning](https://semver.org).

## 0.3.0

`@mintelligence/eve-line-sales` 0.3.0 and `@mintelligence/eve-line-sales-core` 0.2.0.

- **Needs eve 1.11 or later.** The extension is now built with eve 1.11.0, and its `eve` peer range is `>=1.11.0 <2.0.0` (before, any version was accepted). Update `eve` in your agent to at least 1.11.0 together with this release.
- **Cards in the customer's language.** A customer who writes in English now gets English cards: the demo form, the summary, the saved request, the booked date and every notice, with dates such as "Tue 15 Dec 2026, 10:00". A customer who writes in Thai gets the same Thai cards as before. The language comes from the customer's latest message with words in it (Thai script → Thai, otherwise English; stickers, emoji, numbers and `!` commands change nothing; contact details typed in English keep a Thai customer in Thai) and is kept per LINE user in the Chat SDK state. New optional settings, so existing mounts work unchanged:
  - `language.customerDefault` (default `"th"`): the language before a customer writes a word
  - `language.salesGroup` (default `"th"`): the sales team's language, for the sales group's cards and notices and the Lead's Description
  - `cards.en`: English `welcome`, `info`, `askPrompts` and `followUps`, falling back to the default ones
  - `demo.slots[].en`: English label and sentence for each part of the day (defaults: Morning, Afternoon, Any time)

  What is saved to Salesforce does not change: topics, reference codes and Demo Status values are the same in both languages. `@mintelligence/eve-line-sales` needs `@mintelligence/eve-line-sales-core` 0.2.0, which it installs for you and which adds `detectLanguage`, `nextLanguage`, `hasContactDetails`, `localized`, `localizedEntries`, `englishDate` and `formatDate`.
- **The `!` showcase commands are in English only**, whoever sends them.
- **The agent answers in the customer's language more reliably.** Each customer message now reaches the agent with a short note, `[Language: the customer is writing in English. …]` (or Thai), the same language the cards use. Instructions and company knowledge written in Thai no longer pull an answer to an English question into Thai.
- **Names on button taps.** LINE sends no name with a button tap, so the customer's LINE row on the sales group's card and "… took DEMO-…" showed a bare user ID or "Sales team". The display name is now looked up from the LINE profile; a person who never added the bot as a friend keeps the old behaviour, and a bare user ID is never shown as a name.
- Card labels that are longer than their column, such as "Preferred day" and "Handled by", wrap instead of being cut off.
- The default parts of the day are offered in the order of the day: Morning, Afternoon, Any time. A mount that sets `demo.slots` keeps its own order.
- The example bot has English versions of its welcome card, info cards, "Ask more" questions and quick-reply chips. Its company knowledge stays Thai; the agent answers in the customer's language.

- The example bot's model now goes through Vercel AI Gateway, like the other eve extension examples: set `AI_GATEWAY_API_KEY` (and optionally `AI_MODEL`, a `provider/model` id; default `anthropic/claude-sonnet-5`, the same model as before). `ANTHROPIC_API_KEY` is no longer read, and the Deploy button asks for `AI_GATEWAY_API_KEY` instead. **An existing deployment must add `AI_GATEWAY_API_KEY` and redeploy** (on Vercel the OIDC token works without it, with no spending limit of its own). The packages did not change.

## 0.2.0

- `eve add https://cdn.jsdelivr.net/npm/@mintelligence/eve-line-sales/r/line-sales.json` installs the extension and writes `agent/extensions/sales.ts`, a starting mount with every required setting. The package now ships that registry item in `r/`. The extension itself did not change.

## New package names (unreleased)

The packages move to M Intelligence's npm scope, `@mintelligence`, like the company's other open-source packages:

| Before | Now |
|---|---|
| `@eve-line-sales-extension/eve` | `@mintelligence/eve-line-sales` |
| `@eve-line-sales-extension/core` | `@mintelligence/eve-line-sales-core` |

The first release under the new names is 0.1.0 of both, the same code as the old 0.1.0. The old packages stay on npm, deprecated, with a pointer to the new names. To move, replace the package names in `package.json` and in your imports; nothing else changes.

## 0.1.0

First release on npm, as `@eve-line-sales-extension/eve` and `@eve-line-sales-extension/core`.
