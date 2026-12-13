# Unit economics: what one user costs per week, and the fee that covers it

Prices checked on 13 December 2026. Token counts measured on the same day. All costs are variable costs per user. Salaries, domains and the Vercel seat are left out.

## What a week of use looks like

- A **job** (an order or a booking) takes about **3 voice turns**: booking, confirmation, payment.
- **General turns** (prices, "what is due today", small talk): **1 a day** in the optimistic column and **2 a day** in the conservative one (7 or 14 a week).
- **One poster a week** (1K image). The conservative column counts two image calls, one of them a retry.
- Every turn is spoken in and spoken back: speech-to-text on the way in, and the reply read aloud by text-to-speech.

## Measured usage per turn (real engine, `claude-haiku-5-5`)

Two runs went through `runTurn` with the real API: the Sunita (pickle) and Rita (parlour) demo scripts, 11 turns in total and 18 model calls. The numbers come from the `[saathi] usage` log lines in `server/agent.ts`.

| Per turn (average) | Measured |
| --- | --- |
| Model calls | 1.64 (a tool call, then the spoken reply) |
| Uncached input tokens | 2,041 (state block + history + reminder) |
| Cached input tokens read | 27,258 (16,658-token system prompt + tools, read once per call) |
| Output tokens | 182 |
| Characters sent to TTS (after `speakable()` expands "₹500" to "500 रुपये") | 99 (range 73–130) |
| STT audio | ~6 s, assumed |

The system prompt carries `cache_control`, and every call in both runs was a cache hit. The prefix is the same for every user, so the cache stays warm once traffic passes about one turn every 5 minutes. The conservative column assumes it is **cold on every turn** (one 16,658-token cache write per turn), which is what a small pilot will see.

## Prices

| Item | Price | Source |
| --- | --- | --- |
| Claude Haiku 5.5 | $0.10/MTok in, $0.50/MTok out, $0.125/MTok 5-min cache write, $0.01/MTok cache read | https://platform.claude.com/docs/en/about-claude/pricing |
| ElevenLabs TTS, `eleven_v4_turbo` | $0.04 per 1K characters (same on every plan) | https://elevenlabs.io/pricing/api |
| ElevenLabs STT | $0.20/hour Scribe batch, $0.22/hour realtime. The code uses `scribe_v1`, which is no longer listed, so the Scribe v2 price stands in. | https://elevenlabs.io/pricing/api |
| Poster image, `gemini-nano-banana-3` | $0.0336 per 1K image (no free tier) | https://aistudio.google.com/docs/pricing |
| Vercel Pro | $0.60 per 1M invocations, $0.128/hour active CPU, $0.0106/GB-hour memory | https://vercel.com/pricing |
| UPI collection | 0% MDR on UPI. A gateway such as Razorpay adds a 2% platform fee plus 18% GST (2.36%). | https://razorpay.com/pricing/ |
| USD→INR | ₹93 optimistic, ₹95 conservative (FBIL/MSEI reference about ₹92.9–93.0, late Nov to early Dec 2026) | https://www.msei.in/markets/currency/historical-data/rbireferenceratearchives |

## Cost per turn

| Per turn | Optimistic | Conservative |
| --- | --- | --- |
| Claude | $0.00057 (measured, warm cache) | $0.0029 (2× input, 1.5× output, cold cache write every turn) |
| TTS | $0.0040 (99 chars) | $0.0052 (130 chars) |
| STT | $0.0003 (6 s batch) | $0.0006 (10 s realtime) |
| Vercel (3 requests, about 8 s wall time) | $0.00005 | $0.0002 |
| **Total** | **$0.0049 ≈ ₹0.46** | **$0.0088 ≈ ₹0.84** |

**Voice is about 80% of the cost.** The model itself costs ₹0.05 a turn when the cache is warm.

## Cost per week

| Jobs in the week | Turns (opt / cons) | Optimistic | Conservative |
| --- | --- | --- | --- |
| 5 | 22 / 29 | ₹13 | ₹31 |
| 14 | 49 / 56 | ₹26 | ₹53 |
| 30 | 97 / 104 | ₹48 | ₹93 |

Each job adds about ₹1.4 (optimistic) to ₹2.5 (conservative). The general turns and the poster add a base of ₹6–18 a week.

## Is ₹40 for a 14-job week backed?

**Only at the optimistic estimate.** At ₹40, a 14-job week makes **+₹14.5 (36%) optimistic** and **−₹14 conservative**. ₹40 would break even at conservative only if the cost per turn fell to about ₹0.58. That means a warm cache (enough users, or a 1-hour cache TTL) together with shorter spoken replies; voice cost cannot be trimmed any other way.

**The lowest figure that breaks even at both estimates is ₹55 for a 14-job week.**

## Recommended schedule (replaces ₹10 / ₹30 / ₹50)

| Jobs this week | Fee | Optimistic margin | Conservative margin (after 2.36% UPI) |
| --- | --- | --- | --- |
| 0 | ₹0 | – | – |
| 1–2 | ₹25 | ₹16–17 (64–69%) | ₹1–4 |
| 3–5 | ₹35 | ₹22–25 (62–70%) | ₹3.5–9 |
| 6–10 | ₹45 | ₹25–30 (55–68%) | ₹1–11 |
| 11–14 | ₹55 | ₹30–34 (54–61%) | ₹0.5–8 |
| 15–20 | ₹70 | ₹36–43 (52–62%) | ₹0.1–13 |
| 21 and above | ₹3.50 a job, rounded up (30 jobs = ₹105) | 52–55% | ₹1.5 and up |

The first 28 days stay free, as they are today. At 14 jobs a week those four weeks cost Saathi about ₹100 (optimistic) to ₹215 (conservative). That is the cost of acquiring a user, and the paid weeks earn it back.

**Affordability.** Fourteen jars of achaar at ₹400 bring in ₹5,600 a week, so ₹55 is **1.0%** of what she takes in (₹40 would be 0.7%). Thirty jobs at ₹400 bring in ₹12,000, and ₹105 is 0.9%. One ₹400 job and a ₹25 fee is the steepest share, at 6%. That weekly base is the cost of her daily general turns, which she incurs even when she books nothing.

**Notes.** At about ₹55 a week (₹2,860 a year), Saathi crosses the ₹20 lakh GST registration threshold at roughly 700 paying users. After that, 18% GST comes out of the fee, or is added on top of it. Collecting the fee through a direct UPI QR costs nothing; collecting it through a gateway costs the 2.36% already shown in the conservative column.
