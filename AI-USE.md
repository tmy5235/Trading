# Tool and model disclosure

OpenAI Codex, using the GPT-6 coding agent in the Codex desktop editor, assisted with the Vue and FastAPI code, browser tests, test diagnosis, documentation, submission report and video outline. The student operated the workstation, reported the microphone result and recorded the demonstration. The project retains selected requests and the observations used to evaluate generated changes. [Prompts](prompts/) · [Evidence log](docs/evidence-log.md)

| Application role | Tool or model | Use and evidence |
| --- | --- | --- |
| Account-aware analyst and reviewer | OpenAI Decisions API, `gpt-6-luna` | Two calls with separate instructions evaluate the frozen market and paper-account evidence. A recorded live call on synthetic inputs produced a hold proposal and a reviewer rejection. [Decision checks](docs/verification.md#live-provider-calls-synthetic-market-and-account-data) |
| Chart chat and vision | OpenAI Agents SDK and the OpenAI Decisions API | The SDK routes questions to workstation tools. The chart tool sends the captured PNG and chart timing to the vision model. In a live run the chat answer and saved chart both showed WAIT. [Chart chat verification](docs/verification.md#24--workstation-chart-chat) |
| Two-way voice | OpenAI `gpt-live-1` over WebRTC | The selected read-only record grounds the live conversation. Chrome exchanged audio with the provider using synthesized speech, and the student later reported voice worked in Codex. [Voice verification](docs/verification.md#32--restore-the-main-dashboard-and-verify-voice-transport) |
| Single-turn spoken answer | OpenAI SDK with `gpt-audio-1.5` | When embedded microphone permission blocked live capture, a typed or uploaded question was added as another way to get an audible answer. A controlled local browser check verified submission and playback. [Implementation and verification](docs/verification.md#33--spoken-replies-in-the-codex-tab) |

Offline tests and the after-hours paper example use controlled model replies so the checks can be repeated without provider access. The example's displayed balance belongs to an isolated paper ledger. [Example test](docs/verification.md#37--paper-automation-in-the-main-dashboard)
