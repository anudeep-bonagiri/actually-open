import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tally, pinFor } from '../lib/verdict.mjs';

const PIN = {
  open: { label: 'Confirmed open', cls: 'open' },
  closed: { label: 'Closed', cls: 'closed' },
  no_answer: { label: 'No answer', cls: 'none' },
  unsure: { label: 'Answered, not clear', cls: 'none' },
  not_called: { label: 'Not called yet', cls: 'wait' },
};
// Closed first: those are the ones Google got wrong.
const ORDER = ['closed', 'open', 'unsure', 'no_answer', 'not_called'];

function loadData() {
  const file = join(process.cwd(), 'data', 'places.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

function Headline({ data, t }) {
  if (!data) {
    return (
      <section className="headline off">
        <h2>Not connected</h2>
        <p>The list of places has not been built. Google Places is not connected yet, so there is nothing to show.</p>
        <p>No calls have been made. Nothing on this page is sample data.</p>
      </section>
    );
  }
  if (t.called === 0) {
    return (
      <section className="headline off">
        <h2>Called 0.</h2>
        <p>
          Google lists {t.listed} places as open on Christmas Day. No calls have been made yet. The voice agent is not
          connected.
        </p>
      </section>
    );
  }
  return (
    <section className="headline">
      <h2>
        Called {t.called}. <span className="wrong">Google was wrong about {t.googleWrong}.</span>
      </h2>
      <p>
        {t.confirmedOpen} confirmed open. {t.closed} closed. {t.noAnswer} no answer. {t.unsure} answered but not clear.
        {t.listed > t.called ? ` ${t.listed - t.called} not called yet.` : ''}
      </p>
    </section>
  );
}

function Row({ place }) {
  const pin = pinFor(place);
  const call = place.call;
  return (
    <li className={`row ${PIN[pin].cls}`}>
      <div className="side google">
        <div className="who">Google says</div>
        <h3>{place.name}</h3>
        <div className="addr">{place.address}</div>
        <div>
          <span className="badge open">Open</span> Dec 25, {place.google.text}
          {place.google.special ? ' (holiday hours)' : ''}
        </div>
        {place.mapsUrl ? (
          <a href={place.mapsUrl} target="_blank" rel="noreferrer">
            See the Google listing
          </a>
        ) : null}
      </div>
      <div className="side call">
        <div className="who">The phone call says</div>
        <div>
          <span className={`badge ${PIN[pin].cls}`}>{PIN[pin].label}</span>
        </div>
        {call?.quote ? <blockquote>&ldquo;{call.quote}&rdquo;</blockquote> : null}
        {call?.audio ? <audio controls preload="none" src={call.audio} /> : null}
        {call && pin !== 'not_called' && !call.audio ? <div className="addr">No recording for this call.</div> : null}
        {call?.transcript ? (
          <details>
            <summary>Read the call</summary>
            <pre>{call.transcript}</pre>
          </details>
        ) : null}
        {call?.calledAt ? (
          <div className="addr">Called {new Date(call.calledAt).toLocaleString('en-US', { timeZone: 'America/Chicago' })} CT</div>
        ) : null}
      </div>
    </li>
  );
}

export default function Page() {
  const data = loadData();
  const places = data?.places ?? [];
  const t = tally(places);
  const sorted = [...places].sort((a, b) => ORDER.indexOf(pinFor(a)) - ORDER.indexOf(pinFor(b)));
  return (
    <main>
      <header>
        <h1>Actually Open</h1>
        <p>
          San Antonio, Christmas Day 2026.{' '}
          {t.called > 0
            ? 'Google lists these places as open. An automated voice agent phoned each one once and asked. Every answer is here with its recording.'
            : 'The plan: take the places Google lists as open, have an automated voice agent phone each one once, and show every answer here with its recording.'}
        </p>
      </header>
      <Headline data={data} t={t} />
      <ul className="rows">
        {sorted.map((p) => (
          <Row key={p.id} place={p} />
        ))}
      </ul>
      <footer>
        A place is never called twice. Google is counted as wrong only when a person on the phone said the place is
        closed. No answer is never counted as closed.
      </footer>
    </main>
  );
}
