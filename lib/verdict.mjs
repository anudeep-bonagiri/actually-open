// The rules that turn a call into a pin and the pins into the headline count.

export const VERDICTS = ['open', 'closed', 'unsure'];

// Flatten an ElevenLabs conversation transcript into plain lines.
export function transcriptText(turns) {
  return (turns ?? [])
    .filter((t) => typeof t.message === 'string' && t.message.trim())
    .map((t) => `${t.role === 'agent' ? 'Caller' : 'Business'}: ${t.message.trim()}`)
    .join('\n');
}

// True when a person at the business said at least one thing.
export function someoneAnswered(turns) {
  return (turns ?? []).some((t) => t.role === 'user' && typeof t.message === 'string' && t.message.trim());
}

export function verdictPrompt(text, dayLabel) {
  return [
    `Below is a phone call to a business. The caller asked if the business is open on ${dayLabel}.`,
    'Reply with JSON only: {"verdict": "open" | "closed" | "unsure", "quote": "<the exact words from the Business that decide it, or empty>"}.',
    'Use "open" or "closed" only when the Business said so clearly for that day. A voicemail, a menu, a hold message or a vague answer is "unsure".',
    'The quote must be copied word for word from a Business line.',
    '',
    text,
  ].join('\n');
}

// Strict reader for the model reply. Anything odd becomes unsure, never a guess.
export function parseVerdict(reply, transcript = '') {
  const unsure = { verdict: 'unsure', quote: '' };
  const m = typeof reply === 'string' ? reply.match(/\{[\s\S]*\}/) : null;
  if (!m) return unsure;
  let obj;
  try { obj = JSON.parse(m[0]); } catch { return unsure; }
  if (!VERDICTS.includes(obj.verdict)) return unsure;
  let quote = typeof obj.quote === 'string' ? obj.quote.trim() : '';
  // A quote the business never said is dropped, and a clear verdict without a real quote is not trusted.
  const said = transcript.split('\n').filter((l) => l.startsWith('Business: ')).join('\n').toLowerCase();
  if (quote && !said.includes(quote.toLowerCase())) quote = '';
  if (obj.verdict !== 'unsure' && !quote) return unsure;
  return { verdict: obj.verdict, quote };
}

// Pin state for one place: not_called, no_answer, open, closed or unsure.
export function pinFor(place) {
  const c = place.call;
  if (!c) return 'not_called';
  if (c.status === 'no_answer') return 'no_answer';
  return VERDICTS.includes(c.status) ? c.status : 'unsure';
}

// The headline numbers. Google is only "wrong" when it listed the place as
// open and a person on the phone said closed. No answer and unsure never count.
export function tally(places) {
  const t = { listed: places.length, called: 0, confirmedOpen: 0, closed: 0, noAnswer: 0, unsure: 0, googleWrong: 0 };
  for (const p of places) {
    const pin = pinFor(p);
    if (pin === 'not_called') continue;
    t.called += 1;
    if (pin === 'open') t.confirmedOpen += 1;
    if (pin === 'closed') t.closed += 1;
    if (pin === 'no_answer') t.noAnswer += 1;
    if (pin === 'unsure') t.unsure += 1;
    if (pin === 'closed' && p.google?.status === 'open') t.googleWrong += 1;
  }
  return t;
}

// Places that may still be phoned: have a number, never called before.
export function toCall(places, limit = 30) {
  return places.filter((p) => p.phone && !p.call).slice(0, limit);
}
