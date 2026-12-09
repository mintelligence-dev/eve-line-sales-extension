# Changelog

Changes that matter to people who install the packages. Versions follow [Semantic Versioning](https://semver.org).

## Unreleased

- **Cards in the customer's language.** A customer who writes in English now gets English cards: the demo form, the summary, the saved request, the booked date and every notice, with dates such as "Tue 15 Dec 2026, 10:00". A customer who writes in Thai gets the same Thai cards as before. The language comes from the customer's latest message with words in it (Thai script → Thai, otherwise English; stickers, emoji, numbers and `!` commands change nothing; contact details typed in English keep a Thai customer in Thai) and is kept per LINE user in the Chat SDK state. New optional settings, so existing mounts work unchanged:
  - `language.customerDefault` (default `"th"`): the language before a customer writes a word
  - `language.salesGroup` (default `"th"`): the sales team's language, for the sales group's cards and notices and the Lead's Description
  - `cards.en`: English `welcome`, `info`, `askPrompts` and `followUps`, falling back to the default ones
  - `demo.slots[].en`: English label and sentence for each part of the day (defaults: Morning, Afternoon, Any time)

  What is saved to Salesforce does not change: topics, reference codes and Demo Status values are the same in both languages. `@mintelligence/eve-line-sales` needs the next `@mintelligence/eve-line-sales-core`, which adds `detectLanguage`, `nextLanguage`, `hasContactDetails`, `localized`, `localizedEntries`, `englishDate` and `formatDate`; release the two together.
- **The `!` showcase commands are in English only**, whoever sends them.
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
