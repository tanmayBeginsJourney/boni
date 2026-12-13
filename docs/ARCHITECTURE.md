# Architecture

Boni is one stateless Node service (Hono) and a React single-page app. This document covers how a turn runs, what each tool does, how replies are kept true, and why it is built this way.

## A turn, start to finish

1. **Her words arrive.** From Wispr Flow (text landing in the visible composer), from the mic (recorded, then `POST /api/listen`), or typed. A photo may be attached first.
2. **The browser posts** `TurnRequest` to `/api/turn`: her text, the optional photo, the last twenty-four lines of conversation, the whole shop `State`, the previous state for undo, her language, and the browser's local date and time (`shared/types.ts`).
3. **The server builds the prompt** (`server/agent.ts`). The system prompt (`server/prompt.ts`) is fixed and cached. The last user message carries a `<state>` block: profile, price list, open orders, month totals, computed insights and today's date. Keeping state in the last message leaves the cached prefix untouched.
4. **The model loop** runs for at most a few calls. Each tool call is validated with zod, run against the working state, and its result returned. An `ask` call ends the turn with a question and tappable options.
5. **Guards run on the reply** before it is sent (see below).
6. **Events stream back** as newline-delimited JSON: `doing` (a tool started), `card` (a result to show), `say` (the reply), `chips` (options), `state` (the new shop). The browser shows progress immediately and buffers the rest until the stream completes. For writes, shared/review.ts compares the state snapshots. The browser holds a ten-minute draft and publishes the answer and card after local approval. Moving on to the next thing counts as approval, a correction does not and carries the drafted tool calls along, and who she is or a customer's bare name is saved without a readback. It checks the stored snapshot before saving and offers undo. Simultaneous tabs still need transactional storage for strict isolation.
7. **The reply is spoken.** The browser posts it to `/api/speak`, which makes it speakable and streams back audio.

A busy or dropped call is retried within the turn's 25 seconds. If it still fails, the rule parser (`server/brain.ts`) may show her something or finish a held answer, but never guesses at a save: she is asked to say it again.

## Tools

All in `server/tools.ts`. Each is `{ name, description, zod schema, run(state, input, ctx) }` and returns the new state, an optional card, and a compact result for the model. A tool never throws; when it cannot act it returns a plain reason and leaves state unchanged.

| Tool | What it does |
| --- | --- |
| `save_profile` | Name, town, work, UPI ID |
| `price_batch` | Cost-plus price for a batch; or the exact price that earns a target profit; or a price she names |
| `price_service` | Time-based price for a service: material, travel, hours, difficulty, hourly rate |
| `set_rates` | Validate multiple prices together and reject conflicting rows |
| `customer_details` | Read or merge a named customer’s saved fields and return a dated card |
| `record_expense` | Record an overhead without touching job prices |
| `set_price` | Raise or lower by a margin step, set a price, add or remove a rate-card line |
| `add_order` | An order or appointment; resolves day words; refuses overlapping appointments |
| `record_payment` | Applies a payment oldest order first; refuses more than is owed |
| `update_order` | Edit, partial delivery, ready, return, cancellation, redo, retained advance or actual refund |
| `repeat_order` | Copies the latest eligible job at current rates, without copying its payment |
| `manage_plan` | Opens, pauses or stops a monthly service, checking appointments and active weekdays |
| `import_balances` | Imports a set of old debts atomically with zero income |
| `business_report` | Receipts, statements, shopping estimates, monthly payment methods, weekly totals, schedule and unpaid bills |
| `promotion` | Dated discount card or festival reminder without changing the price list |
| `show` | Read-only views: today, week, ledger, price list, customers |
| `make_poster` | Poster content; the browser draws it |
| `draft_message` | A WhatsApp message (reminder, ready, thanks) |
| `find_tutorial` | Search links for a design or technique |
| `ask` | One question with up to four options; ends the turn |
| `undo` | Restores the state from before the last write |
| `calculate` | Arithmetic over an expression, for any what-if no other tool answers |

Pricing lives in `shared/pricing.ts`, dates in `shared/dates.ts`, and derived views (today, month totals, customers, insights) in `shared/select.ts`. The browser imports the same selectors to draw the home screen and history without a server call.

## Keeping replies true

The model is given room to think and reads her words itself. Fixed rules answer only when there is no model (`withoutModel` in `server/agent.ts`). The checks below hand a doubtful reply back to the model with its tools still available, rather than speaking over it.

- **Number guard.** Every rupee figure in a reply must appear in a tool result, the state block or her own words, or be one correct sum away from what she said or a tool returned. Otherwise the model looks again; if the figure stays, that sentence is dropped.
- **Save check.** A reply that says something was written down, when nothing was, goes back so the model can save it.
- **Language check.** A reply in the wrong script, or in English when she speaks Hinglish, is sent back once. Hinglish on an English screen moves the screen to Hinglish.
- **Notes check.** Planning text or tool names leaking into a reply are detected and the reply regenerated.
- **Tool refusals.** Clashing bookings, overpayments, unknown customers and unpriced items are refused by the tool with a reason the model relays.

## The no-key parser

`server/brain.ts` is a rule parser used when `ANTHROPIC_API_KEY` is absent. It reads number words (ढाई सौ, डेढ़ हज़ार), cost lists, order and payment sentences, and view requests in Hindi (Devanagari and Latin) and English, then calls the same tools and answers from fixed lines in `shared/lines.ts`. It exists so `docker compose up` shows a working product with no secrets.

## Voice

- **In.** `web/src/voice.ts` records with `MediaRecorder`, measures loudness to drive the wave and detect two seconds of silence, and posts the clip to `/api/listen` (ElevenLabs speech-to-text). Without a key it uses the browser's `SpeechRecognition`.
- **Wispr Flow.** Flow types into the focused field. A single input event that adds many characters is treated as dictation: it shows live and starts a countdown. There is no provider detection.
- **Out.** `/api/speak` runs `speakable()` (currency, symbols and markdown turned into words per language) and streams ElevenLabs audio. One audio element is unlocked on the first tap and reused, which is what lets replies play on phones.

## Posters and images

`web/src/poster.ts` draws a 1080 x 1350 PNG on a canvas: photo area, title, two lines, price, name and town, and a UPI QR code. `/api/poster-image` (`server/image.ts`) returns a product photo from an image model: a generated photo from the item name when she supplies none. Attached photos stay tied to the product poster requested on that turn. The poster draws immediately and swaps the photo in when it arrives.

## Decisions

- **State in the browser, stateless server.** No database or accounts to provision, the same code runs on Vercel functions and in Docker, and nothing personal is stored server-side. The cost is that a shop lives in one browser.
- **Tools over free-form answers.** A wrong price costs her money. Arithmetic and dates are deterministic and unit tested; the model's job is understanding and tone.
- **Claude Haiku 5.5 at low effort, thinking on.** With thinking off it answered a second or two sooner but often said a thing was saved without saving it: 12 of 50 facts from a real new owner's chat were kept, against 46 of 50 with it on. A turn takes about three seconds.
- **Server speech-to-text.** Browser speech recognition is missing or unreliable outside Chrome, and weak for Indian languages.
- **Conversation.** A local thread, a hands-free call view and the history panel share one store. Audio replay uses a bounded per-tab memory cache cleared on shop reset.

## Deploying

- **Docker.** `Dockerfile` builds the web app and runs `server/index.ts`, which serves the API and static files on port 8080. `docker-compose.yml` passes the optional keys through and starts with none.
- **Vercel.** `vercel.json` builds the web app to `web/dist`; each file in `api/` exports the same Hono app as a function. Keys are set as project environment variables.

## Local memory

One browser storage write saves the current shop, a financial and job activity log and one previous shop snapshot. The previous snapshot never contains another snapshot. Older saves without an activity log still load. Restoring the previous shop records the difference as a linked reversal, clears model dialogue and consumes undo. The ledger contains effective cash flows only. Activity is historical evidence and is excluded from current totals. The last eight financial or job events go to the turn endpoint with the current shop. The default Claude context exposes customer record names. The details tool reads the selected fields on demand. The API receives the shop, including saved details, and holds no database.

Customers are keyed by normalized name. Use distinguishing names for namesakes. Explicit detail changes merge by field label. New jobs snapshot the matching record. Private details stay out of public poster prompts and order share text. Only the explicit details image includes those fields. The thread and poster gallery are separately bounded in IndexedDB. The server only receives the attached image on its own turn. A requested product cleanup can also send that photo to the image endpoint. Same-browser persistence has no cloud recovery or guaranteed retention.

## Lifecycle and handoff

The owner approves the combined readback once. The stream may emit more than one tool result. Only the final state becomes a draft. Repeated identical write arguments in a single model turn reuse their first result. New turns can intentionally record equal amounts. The phone checks the current stored snapshot before commit. A lost connection before the final event cannot commit a draft.

An order's paid field tracks net retained money. Cancellation removes receivables, leaves past receipts intact and flags the unsettled advance. Explicit refunds add linked outflows. Partial delivery changes quantity fulfilled. A return reduces the sold quantity at the original rate. A redo reopens work and adds money only when stated. An estimate stays outside collectible balances until finalized. Opening balances add no income. An ingredient reprice changes the saved cost sheet without booking a second purchase.

A monthly agreement creates one fixed invoice per calendar month that has had an active service day. Pauses include both endpoints. Stop dates are exclusive. No proration or retroactive change to issued bills. On open or date refresh, the browser rolls forward the current and undo snapshots. Automatic bills get activity records. The daily schedule uses virtual occurrences that do not contribute extra debt.

The local chat is a display history. The model sees the latest 24 in-session text messages, a bounded order summary, current shop facts and recent changes. Reload starts with fresh dialogue context. The shop remains available to tools, including older jobs outside the prompt window. Details attach to new jobs as snapshots. Name tags distinguish namesakes. Changing a name does not automatically migrate records.

The optional PIN stores a salted PBKDF2 verifier with local retry throttling. It is a screen privacy measure for ordinary shared-phone use. Local browser storage and API endpoints are outside this protection. Remote authentication, encrypted backup, multi-device recovery and server-side abuse controls remain deployment work.

The upcoming redesign can reuse the store actions, the pure selectors, Book, Contact, Fee and Screen. Keep card rendering and sharing downstream of approval. Keep view-only actions out of the ledger. Do not forward the full display history to a provider.
