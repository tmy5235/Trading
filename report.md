# Assignment 4.3 — AI-assisted automated trading and interaction

Trevor Michael Yuhaniak · IST 402

| Submission item | Location |
| --- | --- |
| GitHub repository | [tmy5235/Trading](https://github.com/tmy5235/Trading) |
| Submitted application | [a61780f2bbd06b409594f5491b485a5d3f7ff2f2](https://github.com/tmy5235/Trading/commit/a61780f2bbd06b409594f5491b485a5d3f7ff2f2) |
| Combined demonstration and process screencast | Recorded. See my video in the Canvas comment accompanying this submission. |

## From market data to a checked paper decision

Market Studio trades simulated AAPL shares. When a newly completed candle arrives, the dashboard freezes the price history, chart image, short and long simple moving averages (SMAs), crossover, order size, cash and shares. It sends that evidence to `POST /api/decisions`. The strategy buys on an upward crossover while flat, closes on a downward crossover while invested, and otherwise waits or holds.

The analyst returns an action, a crossover direction and an evidence rating. A second model reviews the same snapshot and image alongside the proposal. Python checks both responses against the chart, strategy and account. A decision expires after 60 seconds. An approved order can fill only on a later eligible observation at its observed price. The dashboard shows the proposal, the application's explanation, the review, the action taken or skipped and the account outcome. All orders are simulated. [System design](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/docs/design-pipeline.md#reviewed-paper-automation-and-voice)

| Decision example | Observed outcome |
| --- | --- |
| Live model calls on synthetic inputs | The analyst proposed **hold** on an upward crossover. The reviewer rejected it. With $1,000 and zero shares, the backend also rejected holding an empty position. The order count stayed at zero. [Recorded analyst and reviewer outputs](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/docs/verification.md#live-provider-calls-synthetic-market-and-account-data) |
| After-hours example with mock model replies | Five synthetic prices produced an upward crossover. The short SMA reached 100.50 and the long SMA 99.67. The checked buy filled four shares on the next $100 observation, moving the example account from $1,000 and zero shares to **$600 and four shares**. A controlled reviewer veto left $1,000 and zero shares. [Example evidence](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/docs/verification.md#37--paper-automation-in-the-main-dashboard) |

## Text, vision and live audio

- **Chart chat** uses recent conversation turns and read-only workstation tools. A paper-activity question retrieves cash, positions, up to five recent orders and the latest automation event. A browser test checked the returned account data against the disposable ledger. [Account chat verification](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/docs/verification.md#31--part-43-integration-in-progress)
- **Vision** receives the chart PNG and capture timing. On recorded AAPL candles, the live model returned **WAIT** with probability **0.57**. The saved PNG matched the submitted bytes, and the same assessment appeared in chat and on the chart. [Live visual assessment](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/docs/verification.md#24--workstation-chart-chat)
- **Live voice** sends the selected decision or chart summary and exchanges speech through WebRTC. A live-provider test measured outgoing and returning audio using a synthesized question. I subsequently tested voice in the Codex dashboard and recorded the demonstration. [Audio evidence](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/docs/verification.md#32--restore-the-main-dashboard-and-verify-voice-transport)

## A failure that changed the implementation

When the dashboard and API stopped, both local ports refused connections. The voice panel lost its selected record and disabled **Start voice**, so I could not retry from that control. The revised Vue handler reloads the records on the first click, shows the recovered selection, and waits for a second click before requesting the microphone. A browser test forced the outage, restored the API, opened a session with a synthetic microphone and local peer, then verified that **End voice** released the input. [Generated handler](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/frontend/src/voice.js) · [Browser test](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/frontend/tests/voice_start_smoke.mjs) · [Evidence log](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/docs/evidence-log.md)

## Verification and limits

I verified the submitted application commit in a fresh, detached Git checkout with no project key or recording database. I reused the existing Python environment and installed frontend packages. All **53 Python tests**, **five voice lifecycle tests**, the **production build** and the **backtest, workstation and classroom browser suites** passed. Git reported a clean checkout after the tests.

Controlled tests covered invalid model choices, unavailable providers, reviewer vetoes, duplicate orders, expiring decisions, microphone denial and audio-session failures. The offline automation test exercised buy, sell and close in a disposable account using a prescribed sequence, ending at $1,025 cash and zero shares. Live automation requires its initiating tab to remain open. A complete automatic run combining a newly arriving live market candle, both live models and a resulting paper fill remains unverified. [Verification log](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/docs/verification.md) · [Setup and smoke tests](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/README.md) · [AI-use disclosure](https://github.com/tmy5235/Trading/blob/a61780f2bbd06b409594f5491b485a5d3f7ff2f2/AI-USE.md)
