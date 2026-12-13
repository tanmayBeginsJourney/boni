# Boni

**A business partner she talks to.** Boni is a voice-first assistant for women in India who earn from a skill at home: pickles, tiffin, baking, tailoring, mehndi, parlour work. She says what she spent, who ordered and who paid, in her own language. Boni works out the price, writes the order, keeps the month's account, makes a poster for WhatsApp, and says the answer back.

**Try it: https://saathi-iota-ten.vercel.app** (the link stays the same after the rename from Saathi to Boni; the Vercel project is now called `boni`)

Built for *India Runs on Voice*, the Scaler x Wispr Flow hackathon (small business track).

| Home | Listening | An order, written down | A poster to send |
| --- | --- | --- | --- |
| ![Home screen](docs/screens/home.png) | ![Listening](docs/screens/listening.png) | ![Order card](docs/screens/order.png) | ![Poster](docs/screens/poster.png) |

## Finals build

Three working shops, one per kind of home business, switched with the buttons beside the phone (or Settings → दुकान बदलें on a phone). Everything below runs through the real model and the same tools as the live app; nothing is scripted.

**Rita Beauty Parlour.** *"Shanivaar shaam 5 baje Pooja ji ki dulhan mehndi hai, 500 advance mila."* → a natural readback, "₹2,000 ka kaam, ₹500 advance mila, ₹1,500 baaki. Sahi hai?". Saying *"haan"* saves it, and a booking card is ready for WhatsApp. *"Shanivaar shaam 6 baje Neha ji ka facial"* is refused because the 4-hour mehndi clashes. *"Ravivaar subah 11 baje"* completes the held booking. *"Kavita ji ne 500 cash diye aur 1500 Paytm"* records two payments and closes her ₹2,000.

**Rekha Tailors.** Opens with a voice nudge: Sharma ji's suit is due in 2 days. A suit order with six measurements gets one question, *"Meena ji ka gala kitna hai?"*, and *"7"* saves the order and all seven measurements. The search icon finds *"Meena ji ka naap"*, and the phone icon reads today's work hands-free.

**Sunita Achaar.** *"40 jar… aam 400, tel 140, masala 150, jar 470. Kitne mein bechun?"* reads the numbers back. *"Nahi, tel 180 ka tha"* changes only the oil, and the code prices it at ₹30 a jar, sell at ₹40. *"Iska poster bana do"* makes a poster with her price and UPI QR. Once the day's jobs are paid, the weekly bill arrives: 14 jobs, ₹40 ([why ₹40](docs/UNIT_ECONOMICS.md)).

Run it locally with `npm run stage` (see [Stage build](#stage-build)). [Engineering plan](docs/FINALS.md)

## What it does

| She says | Boni does |
| --- | --- |
| "आम 400, तेल 180, मसाला 150, जार 470, 40 जार बने" | Works out cost per jar and a selling price |
| "10 jars cost me 80, what do I charge to make 200?" | Answers ₹28, the exact price that earns it |
| "शर्मा आंटी, 10 जार, शनिवार तक, 200 एडवांस" | Writes the order, the due date and the balance |
| "शर्मा आंटी ने 250 दे दिए" | Records the payment against what she owed |
| *attaches a photo* "इसका पोस्टर बनाओ" | Makes a poster with the price and a UPI code, with her product photo |
| "शनिवार शाम 5 बजे, पूजा की दुल्हन मेहंदी" | Books the appointment, or refuses and says why if it clashes |
| "who still owes me money?" | Lists balances and offers to draft the reminder |
| "आज बहुत काम था" | Answers like a person, then mentions tomorrow's order |

It understands and speaks Hinglish (the default), शुद्ध हिंदी, English, Marathi, Gujarati, Punjabi, Tamil and Telugu. Hinglish shows and speaks Hindi in Latin letters; शुद्ध हिंदी is Devanagari throughout. For the other languages it replies in the language and script of her last message.

## Speaking to it

- **Wispr Flow.** Focus the visible text field and dictate with Flow. A burst of text starts a short countdown. Press a key to edit it. Paste-based confirmation requires an explicit send or a tap on Yes.
- **The mic.** Tap it, or hold the space bar. It records until she pauses for a second and a half, and the server writes it down (`POST /api/listen`). This works in any browser and on phones. A soft tone, a short buzz on Android and a slow ring around the button show that it is listening.
- **A photo, then words.** Tap the camera, pick a picture, then say what to do with it. The model sees the photo that turn, so it can name the product or read a written order.
- **Replies are spoken** in an ElevenLabs voice. Text is made speakable first, so "₹1,200" is read as "1200 रुपये".

## How it stays correct

The model decides what to do; code does the sums and the saving.

- **Twenty-two tools** (`server/tools.ts`) hold all pricing, dates, orders, payments and ledger logic as pure functions. The model never adds, multiplies or resolves "Saturday" itself. A `calculate` tool covers every other what-if.
- **A natural readback before saving.** Orders, prices and money are read back as one or two spoken sentences ("₹500 nakad aur ₹1,500 UPI mile, kul ₹2,000. Kavita ji ka hisaab barabar. Sahi hai?"). A spoken *haan / theek hai / likh do* saves it, and so does simply moving on to the next thing; a correction ("nahi, tel 180 ka tha") goes back to the assistant with every detail. Her own name, town and work are saved as she says them.
- **Held answers.** A clash or a missing detail holds the change and asks only for that. Her short answer ("Ravivaar 11 baje", "7") completes it in code, without asking the model to remember (`server/held.ts`).
- **Measurements.** A suit or blouse order with all but one or two measurements asks for just those (`shared/naap.ts`).
- **No claimed saves.** If the model says something is done without saving it, the reply goes back to it to be saved. Fixed rules never answer in the model's place; they only run when there is no model.
- **A number guard** (`server/agent.ts`) checks each reply. A rupee figure that is not in a tool result, her shop's state or her own words, or one correct sum away from them, sends the reply back.
- **Undo.** Every turn that writes keeps the previous state, restored by one tap or by saying it was wrong.

## Run it

Docker, no setup and no keys:

```
docker compose up --build
```

Open http://localhost:8080. Without keys Boni runs in **demo mode**: a rule parser that understands the example phrases in Hindi and English, with no model, voice or generated images.

For the full product, copy `.env.example` to `.env` and set what you have:

| Variable | Gives you | Without it |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Open conversation in eight languages, photo understanding (Claude Haiku 5.5) | Demo mode |
| `ELEVENLABS_API_KEY` | Boni's voice, and a mic that works in every browser | Browser speech synthesis and recognition |
| `OPENROUTER_API_KEY` or `GEMINI_API_KEY` | Generated photo when she supplies none | Her own photo, or a brand texture panel |

Optional overrides (`SAATHI_MODEL`, `SAATHI_EFFORT`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL`, `ELEVENLABS_STT_MODEL`, `SAATHI_IMAGE_MODEL`) are documented in `.env.example`.

Without Docker (Node 22 or newer):

```
npm install
npm run dev        # web on http://localhost:5173, API on 8080
```

### Stage build

For presenting on one machine:

```
npm run stage      # builds the web app in stage mode, then serves it and the API on http://localhost:8080
```

`npm run stage` builds into `web/dist-stage` (with Vite `--mode stage`), so the normal build in `web/dist` is not touched, and starts `server/index.ts --stage` on port 8080. Keys in `.env` are read as usual. In the stage build:

- The first open loads Rita's parlour, in Hinglish. After that, the chosen shop and language stay across reloads.
- Three buttons beside the phone switch between the parlour, tailor and achaar shops at any moment.
- Each real poster picture is kept on disk per item, so a slow or failed image call can fall back to the last real picture made for it.
- Three shops sit beside the phone frame: Rita Beauty Parlour, Rekha Tailors and Sunita Achaar, with the open one marked. A click works at any moment: a turn in progress is stopped, a pending readback dropped and the voice cut, then that shop opens fresh with a new chat, and the hello and the day's nudges are read aloud when the speaker is on. On narrow or touch screens, where no frame is drawn, the list is hidden.
- The same list is in Settings under **दुकान बदलें** (Switch shop). Long-press the assistant's name in the header to go straight there.
- The sample-mode labels are hidden: the "demo" tag on the weekly fee, the no-key note and the leave-sample row.

To start over from the parlour, clear the site's storage for localhost:8080 in the browser. Without the stage flag, the live app works as before, and the same shop list opens each shop as a sample that is not saved.

## Try this

Open the app, pick a shop from the buttons beside the phone (or Settings → दुकान बदलें), and say or type any line from the [Finals build](#finals-build) above. Confirm the readback by saying *haan*.

## What is real

| Part | Status |
| --- | --- |
| Pricing, orders, payments, appointments, ledger | Real. Pure functions with unit tests. Stored only in the browser (`localStorage`). |
| Conversation | Claude Haiku 5.5 calling tools, with the guards above. Without a key, a rule parser for the example phrases. |
| Voice in and out | ElevenLabs speech-to-text and text-to-speech when the key is set; the browser's own otherwise. |
| Poster | Drawn in the browser on a canvas, with her price, offer and UPI QR. The photo area uses her product photo (also one she sent a few messages earlier) or a generated one. |
| Weekly fee | ₹20 for 1–5 jobs, ₹40 for 6–15, ₹50 for 16–20, then ₹2.50 a job, from measured costs in [docs/UNIT_ECONOMICS.md](docs/UNIT_ECONOMICS.md). The QR is a demonstration; no money is collected. |
| WhatsApp | Opens WhatsApp with the poster or message ready. Boni never sends anything by itself. |
| UPI IDs in the demo shops | Made up. Set a real one in settings. |
| Accounts, login, sync | None. One browser, one shop. |

## Finals web build

Run `npm run dev` for the Vite app and local API. The demo stores a shop per browser origin. Use the same host and port throughout rehearsal. Open settings for a separate practice book and use its +1 control to advance a day. Leaving practice restores the real shop. [Finals rehearsal and limitations](docs/FINALS.md) · [Data and tool contracts](docs/ARCHITECTURE.md).

- The owner can say yes or no to the readback. “Galat” reverses the latest save, including after a reload. A cancelled job leaves the advance unresolved until she says what happened.
- Customer records, orders, recurring plans, prices, effective payments and the activity log persist independently of chat. The latest 24 chat messages and 24 posters, including associated photos, use IndexedDB when available. Clearing site data removes local records. There is no server backup.
- The optional six-digit PIN shields the interface on reopen and after backgrounding. It is local, with no credentials sent to the server. It does not encrypt stored records. No PIN recovery or voice fingerprinting is provided. Keep a device lock enabled and use fictional data during the demo.
- The call control alternates listening and speech. Two silences return to chat. For Wispr Flow, focus the composer and use the installed dictation interface. Recorded mic audio is transcribed without being saved by the app.
- `BRAVE_SEARCH_API_KEY` enables live links for tutorial searches. Without it Boni offers direct search links. `ELEVENLABS_MALE_VOICE_ID` overrides the second voice. Set the optional keys in the server environment only.
- Weekly fees use a non-payable demonstration QR. No money is collected and no book access is restricted.

## How it works

One stateless Node service. The browser keeps the shop's state and sends it with every message; the server runs the model and tools on it and streams back what happened, one JSON event per line.

```mermaid
flowchart LR
  A[Voice: Wispr Flow or mic] --> B[Browser: state in localStorage]
  P[Photo] --> B
  B -- "POST /api/turn (text, photo, state)" --> C[Agent loop: Claude Haiku 5.5]
  C -- tool call --> D[Tools: pricing, orders, ledger, calculate]
  D -- result --> C
  C --> G[Guards: numbers, script, sums]
  G -- "events: doing, card, say, chips, state" --> B
  B -- "/api/speak" --> V[ElevenLabs voice]
  B -- "/api/poster-image" --> I[Image model]
```

```
shared/    types.ts (the contract), pricing, dates, selectors, seed shops, text in seven languages
server/    app.ts (routes), agent.ts (model loop and guards), tools.ts, prompt.ts,
           brain.ts (no-key parser), speak.ts, listen.ts, image.ts
web/src/   App, store, voice (Flow, mic, playback), Wave, History, cards, poster
api/       Vercel entry points for the same Hono app
tests/     unit tests and evals.ts
docs/      ARCHITECTURE.md, screenshots
```

The turn lifecycle, every tool and the design decisions are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). A short map for anyone reviewing the code is in [AGENTS.md](AGENTS.md).

## Tests

```
npm test          # 247 tests: pricing, onboarding, tools, readbacks, held answers, measurements, payments, posters, parser, guard, speech text
npm run eval      # needs ANTHROPIC_API_KEY: 60 spoken sentences through the real model
npm run eval:newuser  # needs ANTHROPIC_API_KEY: five whole chats with new owners, through the app's own browser code
npm run typecheck
```

The eval checks which tool was called and with what arguments, the reply's script and length, and latency, across eight languages. Last full run: 57 of 60 passing, median turn 2.6 seconds, longest 7.4. The new-owner chats wander, skip the confirmation and repeat themselves; in the last runs about one chat in forty still ended with a detail wrong or missing. The model is not deterministic, so runs vary by a line or two.

## Known limits

- The model occasionally skips a tool call. A reply that claims a save is caught; a plain missed detail is picked up on a later turn, not always.
- Hinglish screens convert stored Hindi words to Latin letters with a word list; an uncommon word can come out spelled oddly.
- iPhones do not let web pages vibrate, so the mic's buzz is Android only.
- A page cannot tell Wispr Flow from a large paste; the interface makes no provider attribution.
- State lives in one browser. Clearing site data clears the shop.

## License

[MIT](LICENSE)
