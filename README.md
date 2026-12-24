# Actually Open

Online listings say what an owner typed months ago. A phone call says what is true today. Actually Open phones a place, asks if it is open on Christmas Day, and changes the sign to match the answer.

Try it: https://anudeepb.tech/hackathon/creators-ai

In the demo you are the person who picks up. The phone rings, an automated caller asks its one question, and you answer with a button or in your own words. The sign on the door turns over if the listing was wrong. The places are made up and no real business is called.

## How it works

- `app/voice.js` speaks each line. It uses `speechSynthesis`, the voice built into the browser. If you paste an ElevenLabs API key, it calls the ElevenLabs text to speech endpoint with the `eleven_flash_v2_5` model instead. The key stays in the tab and goes only to ElevenLabs. If the call fails, the page says so and uses the browser voice.
- `lib/heard.mjs` reads the answer with plain rules and returns open, closed or unsure. "Hold on, let me check" is unsure. It never guesses.
- No answer is never counted as closed.

## Run it

```
npm install
npm run dev
npm test     # 36 tests
```

## Not done yet

Calling real places. `scripts/` holds the code for that: build a list from Google Places, phone each place once with an ElevenLabs agent, and have Claude quote the words that decide the answer (`lib/verdict.mjs`). It needs keys and has not phoned anyone.

I built this with help from Claude Code.
