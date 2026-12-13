# Running the Boni demo on a Mac

1. Install Node 22 or newer from https://nodejs.org (the macOS installer, LTS).
2. Unzip `boni-demo.zip`. Put the `.env` file (sent separately) inside the `boni-demo` folder, named exactly `.env`.
   Finder hides files that start with a dot. Press Cmd + Shift + . to see it. If it arrived as `env` or `env.txt`, rename it.
3. Open Terminal, type `cd ` with a space, drag the `boni-demo` folder onto the window, and press Enter.
4. Run these, one after the other:

```
npm ci
npm run stage
```

5. When it says `Boni is listening on http://localhost:8080  brain: claude`, open http://localhost:8080 in Chrome.
   If it says `brain: demo (no key)`, the `.env` file is missing or misnamed.
6. Tap the mic once and allow the microphone in Chrome. If nothing is heard, turn Chrome on in
   System Settings > Privacy & Security > Microphone, then restart Chrome.

Keep the Terminal window open during the demo. Ctrl + C stops the server.

If port 8080 is taken: `PORT=8081 npm run stage`, then open http://localhost:8081.

To start a shop fresh, click its card on the left. Nothing from the last run stays.

## Showing a new owner

Click **Nayi dukaan** (the fourth card beside the phone). It opens an empty book and Asha asks for a name, town and work. Click it again to start over. The three ready-made shops are untouched.
