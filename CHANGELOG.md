# Changelog

Changes that matter to people who install the packages. Versions follow [Semantic Versioning](https://semver.org).

## Unreleased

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
