# Actually Open

For anyone hungry in San Antonio on Christmas Day: a list of places we phoned, not places Google guessed.

## Status

No calls have been made yet. The services are not connected, so the page shows "Not connected" and no data. Nothing in this repo is sample data.

## What runs today

- `npm test` runs 21 tests on the core rules.
- `npm run build && npm start` serves the one page. With no data it says "Not connected".
- `npm run spike` checks Google Places and ElevenLabs. Without keys it prints which keys are missing and exits with an error.

## The rules the code follows

- A place gets on the list only if Google's hours for Dec 25 say open and it has a phone number (`lib/hours.mjs`).
- Each place is phoned at most once. The result is saved after every call (`scripts/call-batch.mjs`).
- Claude reads the transcript and must quote the exact words the business said. If the quote is not in the transcript, the answer is "not clear" (`lib/verdict.mjs`).
- Google is counted as wrong only when it listed the place as open and a person on the phone said closed. No answer is never counted as closed.
- The call list and results live in `data/places.json`. Recordings live in `public/audio/`. The page is built from those files, so it keeps working after Christmas.

## Running the batch (needs keys)

Key names are in `.env.example`. Values go in `.env.local`.

1. `npm run list` asks Google Places for San Antonio places and keeps the ones listed as open on Dec 25.
2. `npm run calls -- --approved --limit 5` phones up to 5 places that have not been called.
3. `npm run collect` fetches each transcript and recording and saves the result.

These three steps are written but have not been run against the live services yet. See `docs/PROOF.md` for recorded live runs.

## Not built

- The map. The page is a list for now.
- Any call triggered by a visitor.
