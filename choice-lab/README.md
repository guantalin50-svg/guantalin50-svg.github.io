# Choice Lab

[Open the live demo](https://guantalin50-svg.github.io/choice-lab/dist/) · No sign-in or installation required.

**Find out what would change your mind.** Suppose you need to ship a tool in ten days. A static web app can ship faster with less maintenance, but a backend gives you room to grow. The quick-start demo shows exactly when flexibility starts to outweigh the other factors.

1. Open the demo. **Static web app** should rank first.
2. In **Flexibility (1–10)**, change **Weight** from 30 to 90. **Small backend** should take the lead.
3. Look below the ranking for the weight ranges where each option wins. **Full platform** remains out of the ranking because it misses the hard limits.

Use your own options and criteria or try the trip and workspace demos. The examples are illustrative, not benchmark data. Your inputs stay in your browser.

## Run locally

Requires Node.js 18+ for tests and Python 3 for the optional local preview:

```sh
npm test
python3 -m http.server 8080 --directory dist
```

## How scoring works

Choice Lab filters by hard limits, ranks eligible options using min–max normalization and a weighted sum, and keeps missing data separate. The what-if panel tests one weight at a time in five-point increments, using the same pool of eligible options. If a currently eligible option lacks a value for the criterion being tested, the tool identifies the missing entry instead of silently dropping that option. See the [maintenance case study](MAINTENANCE.md) for the regression and how to reproduce it.

The project was created with Codex. It has no runtime AI dependency, analytics, or third-party packages. [pyDecision](https://github.com/Valdecy/pyDecision) and [PySensMCDA](https://github.com/jwieckowski/pysensmcda) are method references; no third-party source is bundled.
