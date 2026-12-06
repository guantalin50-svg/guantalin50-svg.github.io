# 選擇實驗室 / Choice Lab

[線上試玩 / Live demo](https://guantalin50-svg.github.io/choice-lab/dist/) · 開啟「週末旅行」範例，把預算權重從 45 降至 5，就能看到首選從宜蘭改為花蓮。

A dependency-free, browser-local decision workbench. Interactive Traditional Chinese UI with editable alternatives and criteria, hard constraints, missing-data handling, weighted scoring, what-if sensitivity and text export.

Run `npm test` for the scoring tests. To preview locally, run `python3 -m http.server 8080 --directory dist` and open the printed local address. No logins, credentials, analytics or account integrations are required.

The independent scoring implementation uses min–max normalization and a weighted sum. The tool is an early prototype and does not claim to use any AI model. Method references: [pyDecision](https://github.com/Valdecy/pyDecision) and [PySensMCDA](https://github.com/jwieckowski/pysensmcda). No external source code or package is bundled.
