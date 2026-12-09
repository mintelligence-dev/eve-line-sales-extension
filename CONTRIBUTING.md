# Contributing

Thanks for helping. Issues and pull requests are welcome in English or Thai.

## Before you start

- **A bug or a small fix:** open a pull request directly.
- **A new feature or a change in behaviour:** open an issue first, so we can agree on the shape before you write it.
- **A security problem:** do not open an issue. See [SECURITY.md](SECURITY.md).

## What this project will not accept

The rules below are the point of the project. A change that weakens one will be declined, however useful it is otherwise.

- Nothing is saved until the customer confirms the summary card, and a request is saved once.
- The agent never quotes prices, makes promises for the company, or asks for sensitive data such as ID card or credit card numbers.
- The agent answers only from the company content it is given. It never invents customers, figures or features.
- Only the configured sales group can claim and schedule requests.
- Company-specific content stays in the example's config and instructions, not in `packages/`.
- Test and sample data are made up. Do not add real names, phone numbers, LINE IDs, channel secrets or Salesforce credentials.

## Set up

Needs Node 24.

```bash
git clone https://github.com/mintelligence-dev/eve-line-sales-extension.git
cd eve-line-sales-extension
npm install
npm test
```

The repository is an npm workspace:

| Folder | What it is |
|---|---|
| `packages/core` | Booking dates, demo request checks and the Salesforce client. No LINE or eve dependency. |
| `packages/eve` | The eve extension: the LINE channel, the demo tools, the instructions, and the cards. |
| `examples/mintel-line-agent` | M Intelligence's bot, which mounts the extension with its own config. |
| `salesforce/` | Org metadata: the External Client App, Lead fields and permission sets. |

Run the example locally with `npm run dev`. [TESTING.md](TESTING.md) describes every level of testing, from unit tests to a real LINE channel.

## Before you open a pull request

```bash
npm run typecheck
npm test
npm run build
```

- Add or update a test for any change to `packages/core`, and run `packages/eve/test` for any change to a card.
- For changes to the channel or the tools, run level 2 of [TESTING.md](TESTING.md) and say in the pull request what you tested and what you could not test.
- If you change how something behaves, update the README in both languages, or say in the pull request that the Thai text needs doing.
- Never commit keys, `.env.local` or `.data/`.

## Style

- Code, comments, commit messages and pull requests are in English.
- Text shown to customers is in Thai first, with English when the customer writes in English. The extension's own words live in `packages/eve/extension/lib/text.ts`, once per language: add a new one to both. The `!` showcase is English only.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat: …`, `fix: …`, `docs: …`.

## Conduct

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
