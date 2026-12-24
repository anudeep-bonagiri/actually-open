'use client';
import { useEffect, useRef, useState } from 'react';
import { heard } from '../lib/heard.mjs';
import { fetchClip, hush, speak } from './voice.js';

const PLACES = ['taco place', 'pharmacy', 'noodle shop'];
const ASK = 'Hi, this is an automated call from Actually Open. Are you open today, Christmas Day?';
const BYE = { open: "Thank you. I'll keep your sign on open.", closed: "Thank you. I'll change your listing to closed.", unsure: "Thank you. I'll mark this one as not clear." };
const SIGN = { listed: 'Open', open: 'Open', closed: 'Closed', unsure: 'Not clear', none: 'No answer' };
const RESULT = {
  open: 'The listing was right.', closed: 'The listing was wrong, and now it says closed.',
  unsure: 'That was not a clear yes or no, so nobody guesses.', none: 'Nobody picked up. That is never counted as closed.',
};

export default function Page() {
  const [at, setAt] = useState(0);
  const [step, setStep] = useState('ringing');
  const [line, setLine] = useState('');
  const [results, setResults] = useState([]);
  const [own, setOwn] = useState('');
  const [draft, setDraft] = useState('');
  const [key, setKey] = useState('');
  const [note, setNote] = useState('');
  const run = useRef(0);
  const place = PLACES[at];
  const verdict = results[at];

  useEffect(() => { window.speechSynthesis?.getVoices(); return hush; }, []);

  const say = async (text) => {
    const mine = ++run.current;
    setLine(text);
    const problem = await speak(text, key);
    if (mine !== run.current) return false;
    if (problem) { setNote(problem); setKey(''); }
    return true;
  };
  const pickUp = async () => { setStep('asking'); if (await say(ASK)) setStep('answer'); };
  const finish = (v) => { setResults((r) => { const n = [...r]; n[at] = v; return n; }); setStep('done'); };
  const answer = (text) => { if (!text.trim()) return; const v = heard(text); setOwn(''); finish(v); void say(BYE[v]); };
  const noAnswer = () => { run.current += 1; hush(); setLine(''); finish('none'); };
  const next = () => { run.current += 1; hush(); setLine(''); setStep('ringing'); if (at + 1 < PLACES.length) setAt(at + 1); else { setAt(0); setResults([]); } };
  const useKey = async (e) => {
    e.preventDefault();
    const k = draft.trim();
    if (!k) return;
    setNote('Checking the key.');
    try { await fetchClip('Hello.', k); setKey(k); setDraft(''); setNote('ElevenLabs voice is on.'); } catch (x) { setNote(x.message?.startsWith('ElevenLabs') ? x.message : 'ElevenLabs could not be reached.'); }
  };

  const last = at === PLACES.length - 1;
  const wrong = results.filter((r) => r === 'closed').length;
  return (
    <main>
      <p className="name"><b>Actually Open</b> phones places to ask if they are really open.</p>
      <h1>You work at a {place} on Christmas Day{step === 'ringing' ? '. The phone is ringing.' : '.'}</h1>

      <div className={`hang ${step}`} aria-live="polite">
        <div className={`sign ${verdict && verdict !== 'open' ? 'turned' : ''}`}>
          <span className="face front">Open</span>
          <span className="face back">{SIGN[verdict] ?? 'Closed'}</span>
        </div>
      </div>

      <section className="talk">
        {step === 'ringing' && <><p>Your listing says open.</p><div className="row"><button className="go" onClick={pickUp}>Pick up the phone</button><button className="plain" onClick={noAnswer}>Let it ring</button></div></>}
        {step === 'asking' && <><p className="said">{line}</p><div className="row"><button className="plain" onClick={() => { run.current += 1; hush(); setStep('answer'); }}>Skip to your answer</button></div></>}
        {step === 'answer' && (
          <>
            <p className="said">{ASK}</p>
            <div className="row">
              <button className="go" onClick={() => answer("No, we're closed till the 27th.")}>&ldquo;No, we&rsquo;re closed till the 27th.&rdquo;</button>
              <button className="go" onClick={() => answer("Yes, we're open till three.")}>&ldquo;Yes, we&rsquo;re open till three.&rdquo;</button>
            </div>
            <form className="own" onSubmit={(e) => { e.preventDefault(); answer(own); }}>
              <label htmlFor="own">Or say it your way</label>
              <span><input id="own" value={own} onChange={(e) => setOwn(e.target.value)} autoComplete="off" /><button className="plain">Say it</button></span>
            </form>
          </>
        )}
        {step === 'done' && (
          <>
            <p className="result">{RESULT[verdict]}</p>
            {last && <p>{results.length} calls. The listing was wrong about {wrong}.</p>}
            <div className="row"><button className="go" onClick={next}>{last ? 'Start again' : `Next call: a ${PLACES[at + 1]}`}</button></div>
          </>
        )}
      </section>

      <footer>
        <p>Demo. No real business is called.</p>
        <details>
          <summary>{key ? 'Voice: ElevenLabs' : 'Change the voice'}</summary>
          <form className="own" onSubmit={useKey}>
            <label htmlFor="key">Your ElevenLabs API key. It stays in this tab and goes only to ElevenLabs.</label>
            <span><input id="key" type="password" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" /><button className="plain">Use it</button></span>
          </form>
          {key && <button className="plain" onClick={() => { setKey(''); setNote('Back to the browser voice.'); }}>Turn it off</button>}
        </details>
        <p role="status">{note}</p>
      </footer>
    </main>
  );
}
