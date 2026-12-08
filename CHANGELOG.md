# Changelog

Changes that matter to people who install the packages. Versions follow [Semantic Versioning](https://semver.org).

## New package names (unreleased)

The packages move to M Intelligence's npm scope, `@mintelligence`, like the company's other open-source packages:

| Before | Now |
|---|---|
| `@eve-line-sales-extension/eve` | `@mintelligence/eve-line-sales` |
| `@eve-line-sales-extension/core` | `@mintelligence/eve-line-sales-core` |

The first release under the new names is 0.1.0 of both, the same code as the old 0.1.0. The old packages stay on npm, deprecated, with a pointer to the new names. To move, replace the package names in `package.json` and in your imports; nothing else changes.

## 0.1.0

First release on npm, as `@eve-line-sales-extension/eve` and `@eve-line-sales-extension/core`.
