# Assignment 4.3 — AI-assisted automated trading and interaction

**Planning draft preserved from implementation.** The submitted version is the [root report](../report.md). The pending items below reflect the earlier planning stage.

| Submission item | Location |
| --- | --- |
| GitHub repository | [tmy5235/Trading](https://github.com/tmy5235/Trading) |
| Submitted application commit | Pending student review |
| Combined demonstration and process video (30–60 seconds) | Pending recording and accessible link |

## From an AAPL candle to a paper outcome

The workstation builds price candles and two simple moving averages (SMAs). The configured rule proposes buying while flat on an upward crossover and closing an open position on a downward crossover. Other combinations call for waiting or holding. For a completed candle, automation freezes the chart PNG, candle and indicator values, timestamp, strategy rules, order size and simulated account. An analyst selects an action, crossover and evidence rating. A second model reviews the proposal against the same snapshot and image. The application checks the response format, review, crossover, data coverage, age and account eligibility. It rechecks the position and expiry before a later observation can fill the order. The dashboard displays the proposal, the application's explanation, the review and the paper outcome. The tab must stay open for automation to detect new candles. [Decision and automation design](../README.md#part-43-decision-and-interaction-trace)

In one recorded live-provider check, the analyst proposed **hold** on a synthetic upward crossover. The reviewer rejected it. The account had $1,000 and zero shares, so the application also rejected the proposal and the order count stayed at zero. Separately, the offline browser test exercised automatic paper fills using synthetic observations, controlled model replies and a test-only action sequence. It ended with $1,025 cash, zero shares and $25 realized profit. The normal crossover rules have separate strategy tests. A complete automatic run on a newly arriving market candle with both live models remains unverified. [Live model outputs](verification.md#live-provider-calls-synthetic-market-and-account-data) · [Browser and strategy evidence](verification.md#35--restore-start-voice)

## Text, chart imagery and voice

Chart chat can look up the strategy, send a frozen screenshot for visual assessment, or read the paper account, recent orders and latest automation event. A live model assessed a recorded AAPL chart as **WAIT** with a returned probability of **0.57**. The submitted PNG matched the saved image and the same choice appeared in chat and on the chart. The account-activity lookup passed a controlled browser test. Live voice sends microphone audio and the selected saved chart or decision summary to the provider. A real WebRTC session returned audio for a synthesized question. After the Start button repair, the student also reported that voice worked in Codex. The video should capture the spoken question and audible reply. [Visual assessment](verification.md#24--workstation-chart-chat) · [Account-activity test](verification.md#31--part-43-integration-in-progress) · [Voice transport](verification.md#32--restore-the-main-dashboard-and-verify-voice-transport)

## Development process and verification

When the dashboard and API were offline, the voice panel had no saved record and disabled **Start voice**. Both local ports refused connections. Restarting the services restored 12 selectable chart records. In the generated Vue code, the Start handler now retries the record lookup, displays the recovered selection for review, and opens the microphone on the next click. A browser check forced an outage, restored the API, connected a synthetic microphone to a local WebRTC peer and verified that End released input. This test can be repeated without a provider key. [Start handler](../frontend/src/voice.js) · [Browser check](../frontend/tests/voice_start_smoke.mjs) · [Process evidence](evidence-log.md)

Controlled checks also covered invalid model choices, service failure, reviewer veto, duplicate orders, expired decisions, microphone denial and audio-session failure. On the working copy, 53 Python tests and five voice lifecycle tests passed, along with the frontend build and the classroom and workstation browser tests. The application's paper trades are simulated throughout. [Verification commands and results](verification.md) · [System design](design-pipeline.md) · [Tool and model disclosure](../AI-USE.md)

The main dashboard also has **Run example trade** for an after-hours demonstration. Synthetic AAPL prices produce an upward SMA crossover. With mocked analyst and reviewer replies, the ordinary strategy checks accept a buy and the replay account fills four shares at $100 on the next observation. The example ledger moves from $1,000 and zero shares to $600 and four shares. The example uses an independent in-memory ledger and runs without a provider. [Example verification](verification.md#37--paper-automation-in-the-main-dashboard)
