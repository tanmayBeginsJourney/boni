# Saathi | Finals engineering plan

**Goal: a demo-quality responsive web app.** Iterate in Vite, rehearse on the recording browser, and choose the recording aspect ratio after testing the actual capture. Keep the browser as the only required client. Native packaging, store review and a WhatsApp bot are outside the finals scope. Consider a local app only if time remains after a clean recorded run.

Baseline cd03aba • 13 December 2026 • Product source: asha.pdf, 21 pages

Keep Saathi as the product. Asha and Ravi are suggested contact names. Start with a home parlour owner on a shared Android phone. A successful first minute ends with her own rate written correctly, using her voice and no account. A successful week ends with her knowing which work is due and who still owes her. Treat all performance and pilot numbers below as targets until measured.

## Delivery checkpoint

The web build has 22 tools. The automated checkpoint includes 187 tests and 15 trades with Hindi and Hinglish transcripts. These are scripted tests with fictional records. They do not establish real-user completion rates or recognition quality. The UI redesign is separate.

| Area | Implemented | Still to verify or build |
| --- | --- | --- |
| Trust | Local draft, readback in seven locales, rejection, expiry, storage checks, undo, isolated demos, tenfold checks, optional local PIN | Real speaker review, simultaneous-tab transactions and recovery |
| Voice | Visible composer, local chat and media, replay, continuous call mode, two voice choices, tab-local audio reuse | Real Flow and ElevenLabs on phone, speaker preference testing and consent |
| Business | Multi-rate updates, appointment duration and clash, cash and UPI entry labels, overheads, dated ledger, linked reversals, customer details, job exceptions, nudges, recurring billing, offer cards and optional live tutorial search | Real shop pilot and stable identity across renames |
| Cost | Stable cache prefix, model token and speech character logs, request limits, 12-second model budget | Provider invoices, cache hits, network timing, per-user limits, image and STT metering |
| Distribution | Web manifest, inline photos and tap-to-share poster previews | Rehearse upload, share and cancellation on the recording device. No WAHA session or public deployment |

## What to show in three minutes

| Time | Say or do | Evidence the jury sees |
| --- | --- | --- |
| 0:00 | On a real Android phone, focus the composer and use the installed Wispr Flow bubble. “Main Rita, Karnal mein ghar se parlour chalati hoon.” | Visible transcript, plain-language confirmation. Show which app is listening. |
| 0:25 | “Mehndi do hazaar, facial teen sau.” Correct a misheard rate before accepting. | Read both rates, reject, correct and accept. Open her actual rate list. |
| 0:55 | “Kal shaam paanch baje Pooja ki mehndi, do ghante, paanch sau advance.” | Read date, duration, total, advance and ₹1,500 due. Accept once. Book a second customer at six. Show a refusal and unchanged diary. |
| 1:35 | “Pooja ne hazaar UPI se diye.” Ask who owes money, draft a polite ₹500 reminder. | Payment and outstanding agree. Owner chooses the recipient. Cancel the share sheet. |
| 2:05 | “Is mahine ka hisaab?” Say “galat” and check again. | On a fresh shop ₹1,500 in becomes ₹500 in. ₹1,500 is outstanding again. Show that a booking is not cash. |
| 2:35 | Switch to an isolated, labelled fixture. Demonstrate a no-key view and a maker poster. | Show the actual fallback, tool tests, cold/warm token counts and limitations. |

Rehearse with the actual phone, its speaker, a noisy room, the venue network and a hotspot. Use a second isolated browser profile for seed shops. Never overwrite a live ledger to load a fixture. Keep a local Node build and a short consented recording for network failure. A recording must be identified as such. A keyless parser cannot promise the cold onboarding script. Run it on supported examples only.

## Build order and exit conditions

1. **Protect the book.** Keep Hono stateless. Model and parser both return proposals. Buffer until a complete state event. Derive readback from the before/after data, including every changed amount and allocation. Hold the candidate in memory only. One explicit affirmative commits locally without a model call. Reject, expire, cancel on context switch or invalidate on a competing write. No draft in sharing, history of completed work or undo. Detect storage failure. Test false yes, replay, stream truncation, stale state, wrong customer, tenfold changes and undo. Block release on a single silent write.
2. **Make voice discoverable.** Chat home with right/left transcripts, replay, camera, visible editable field, a large mic and one question at a time. The existing wave becomes call mode. Keep one input pipeline. Flow supplies text through OS dictation. A burst or paste cannot identify a provider. The in-app mic uses ElevenLabs STT, with explicit browser fallback. Stop playback before recording. For hands-free calls wait for audio end, stop on background, silence twice or end-call, and show tap options. Never leave a live mic behind. Use respectful language first, allow explicit tone override, keep dates and numbers literal. Test mixed scripts with native speakers in all seven locales. Sample voices on tap and use an allowlist of voice IDs.
3. **Complete the parlour loop.** Confirm profile with name, town, work and booking style. Ask for rates next. Ask for UPI only at first QR use. A photo is untrusted input. Extract rows, mark unreadable cells, read all changes, then create a deterministic rate card. No invented price or generated text in a QR. Separate gallery and camera on phones. Check the exported QR on another device. Ask before sending a photo to an image provider. Never reuse a diary photo as poster art.
4. **Make the khata auditable.** One scrolling read-only passbook, month in/out/net and outstanding, today, debt age, next seven days, customers, prices and dated entries, with section audio. Show cash, UPI and unspecified receipts separately. Unallocated expenses reduce net cash only. Use integer paise internally with explicit rounding at boundaries. Validate ledger conservation with generated sequences. Partial handover changes fulfilled quantity only. A return reduces total and creates a refund due. Cancellation releases time, asks whether advance was kept or returned. Only a confirmed refund posts an outflow. Redo reopens with no new charge by default. Snapshot original rates on jobs. Never infer a settled payment from an image.
5. **Extend the same tools.** Version local data. Assign stable customer IDs, review ambiguous legacy names before merging, and disambiguate with a spoken tag before any payment. Save dated structured details with field-level edits, consent before reuse and a locally rendered measurement card. Model presets as goods/time × deadline/slot × one-off/monthly. Tailoring reuses measurements, makers reuse costing and QR posters, call-outs carry an estimate until parts and labour are known. Add repeat-last at current prices, receipt PNG and dated offers next. Defer monthly until a unique customer/plan/period key prevents double billing across retries, pauses and month boundaries.
6. **Return visits.** Compute nudges on open from the device clock and records. Rank today, overdue, tomorrow, advice. Show two at most. Suppress identical fact fingerprints for 72 hours, support snooze. Use localized fixed lines. Test date changes with an injected clock in tests only. Later add shopping lists from structured ingredients, sourced festival dates by region and bill/old-dues imports with row review. For live tutorial lookup use a server-side search API with query-only input, bounded results, source links and timeout. Label search links as links if lookup fails. Never send customer details to search.
7. **Record the web demo.** Check the full flow at 390 × 844 and in the chosen desktop crop. Verify that the transcript, amounts and share controls stay readable. Capture a real refusal and recovery. Keep WhatsApp sharing owner-initiated. WAHA is an unofficial client with account risk. Use only an isolated experiment if approved. A production inbox needs a separate consented server-state design, official business messaging, authenticated webhooks, deduplication, tenant isolation and deletion. No server records in this build.

## Shared phones and media

Past work → Activity retains financial changes and linked reversals from this build onward. The current ledger drives totals. The model receives the eight latest financial or job events and the current book, with prior dialogue cleared from model context on undo. Local data remains editable by anyone with browser access. Default to fictional shops until an owner lock and encrypted local records are tested. Never accept voice similarity as proof of ownership.

Keep photos and poster previews in the session. The browser sends the compressed attachment only in its own turn. Keep prior media out of model history. For optional long-term storage, ask before retaining a document and provide deletion. Do not store voiceprints. Test with a rate sheet, an order photo and a product photo in succession. Check the final PNG for wrong images, amounts, missing services and QR destination. A share-sheet handoff cannot confirm WhatsApp delivery.

## Economics and failure policy

Keep tool schemas and system instructions stable before the cache breakpoint. Put changing dates, shop facts, photo and bounded history after it. Record aggregate input, cache creation, cache read, output, provider attempts, model latency, speech characters, audio seconds and generated images. No transcripts, names, audio, images or keys in logs. Count failed attempts separately. Compare a cold request and ten warm turns with the same prefix. A cache directive alone proves no savings.

Weekly variable cost in INR = FX × [sum over token classes of tokens × contracted USD per million / 1,000,000 + STT seconds × USD per second + TTS characters × USD per character + images × USD per image + paid searches]. Use actual provider billing units and reconcile against invoices. Price per confirmed job includes refusals and retries. At ₹30 for 20 jobs, ₹1.50/job covers **all** costs before any surplus. Test ₹10/₹30/₹50 tiers with actual usage. Four free weeks and zero-job weeks need a subsidy. Keep fees experimental, no fake payment success, no ledger lockout.

| Risk | Control and evidence required |
| --- | --- |
| Model slow, exhausted or unavailable | Bound total elapsed time and calls including guard retries. Before any tool, fall back to the same deterministic parser. After tools, never rerun mutations. Show a controlled result or discard the draft. Simulate 429, timeout and dropped stream. |
| Speech outage or wrong language | Text first, interruptible playback, browser voice if available, editable input always. Test denied mic, Bluetooth, autoplay block, Indian number words and 400 versus 4,000. |
| Public API spend | Enforce body limits before parsing, deployment-edge rate limits and daily provider budgets before public rollout. Disable image enhancement first, then premium voice. Maintain access to existing records. |
| Shared phone or loss | Explain device storage and per-turn cloud processing separately. Minimize outbound history and shop fields, audit vendor retention, offer mute, device lock, export and erase. Replace knowledge questions with opt-in encrypted backup and recovery key/passkey after a separate architecture review. |
| Incorrect adoption claims | Recruit ten consenting owners. Count first unaided booking within 60s, correction rate, next-week return and actual willingness to pay. Collect no customer identifiers. Reconcile deck/video market denominators before presenting. |

## Scorecard for the four equal weights

- Problem: show the last missed booking or forgotten balance reported by a consenting owner, frequency and cost. Separate measured interviews from estimates.
- Adoption: time the same task against her notebook and WhatsApp. Report the denominator, failures, return use and why she chose to switch.
- Technical depth: demonstrate dictation → typed tool arguments → validated calculation → readback → local save → spoken answer. Show a rejected overlap and token observations. Target p95 under 4s to first useful reply on venue Wi-Fi. Measure from completed dictation.
- Risk: demonstrate one failed dependency live. Report wrong saves, duplicate payments, timeouts, cost per completed job and remaining uncertainties. Use fictional data and check the recorded screen and audio before presenting.

## Primary references

[Flow on Android](https://docs.wisprflow.ai/articles/8858845757-Setup-Wispr-Flow-on-Android-%28Android-Settings%29) · [Anthropic caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [ElevenLabs streaming](https://elevenlabs.io/docs/eleven-api/guides/how-to/text-to-speech/streaming) · [WAHA disclosure](https://waha.devlike.pro/docs/overview/introduction/)

## Recording checklist

Use fictional data. Start with `npm run typecheck`, `npm test`, then `npm run build`. Rehearse once on the intended phone with real keys and once without keys. This workspace could run in-process HTTP and React render tests. The two browser previews timed out reaching localhost, and DNS for the provider hosts failed. The live checks below remain open.

| Scene | Expected result |
| --- | --- |
| “Pooja ki booking cancel” after a ₹500 advance | Slot freed after approval, no refund posted yet. Choose Returned and approve. One ₹500 outflow. Say “galat” and ask who is owed. Activity shows the reversal and the refund obligation returns. |
| Create Pooja Market and Pooja School, then “Pooja paid 200” | One choice of customer, one readback, one matching ledger entry. |
| “Verma ji ka tiffin kal se, mahine ka 2400” | Tomorrow appears in the schedule. The first active day creates a single bill. Future pauses suppress occurrences without erasing prior receipts. |
| Upload a fictional handwritten measurement page | Read back each field and its units, correct an unclear number, approve, reload, retrieve by name. Verify a later job retains the measurements. |
| Upload a rate sheet, then ask for a poster | Review the extracted prices. Confirm the card uses only approved prices. Check image generation, share-sheet cancellation and download fallback on the recording phone. |
| Ask for a receipt before and after full payment | Only a settled job produces the receipt image. A payment screenshot alone cannot cause an incoming ledger entry. |
| Switch to call mode, interrupt playback, then leave the tab | Check no self-transcription or background capture. Confirm spoken consent works in the chosen language. |
| Open practice and move to the next morning | At most two notices. Open the book and play a section. Exit practice and confirm the real ledger remains intact. |

The demo keeps Saathi as the product name. Asha, Ravi or a custom contact name are optional. No native packaging, WAHA session, real billing, unpaid-user lockout, phone recovery or push notifications are in this web demo. Festival dates come from the owner. Shopping estimates rely on the saved cost sheet and do not infer physical quantities.
