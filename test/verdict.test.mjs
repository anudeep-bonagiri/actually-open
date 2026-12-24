// Transcripts here are written by hand for the tests. They are not real calls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { transcriptText, someoneAnswered, parseVerdict, pinFor, tally, toCall, verdictPrompt } from '../lib/verdict.mjs';

const turns = [
  { role: 'agent', message: 'Hi, this is an automated, recorded call. Are you open on Christmas Day?' },
  { role: 'user', message: "No, we're closed till the 27th." },
  { role: 'agent', message: null },
];
const text = transcriptText(turns);

test('transcript is flattened and empty turns are dropped', () => {
  assert.equal(text.split('\n').length, 2);
  assert.ok(text.endsWith("Business: No, we're closed till the 27th."));
});

test('someoneAnswered needs words from the business', () => {
  assert.equal(someoneAnswered(turns), true);
  assert.equal(someoneAnswered([turns[0]]), false);
  assert.equal(someoneAnswered([{ role: 'user', message: '  ' }]), false);
  assert.equal(someoneAnswered(undefined), false);
});

test('the prompt names the day and carries the transcript', () => {
  const p = verdictPrompt(text, 'Christmas Day, December 25');
  assert.ok(p.includes('Christmas Day, December 25') && p.includes(text));
});

test('a clean reply with a real quote is accepted', () => {
  const v = parseVerdict('{"verdict":"closed","quote":"we\'re closed till the 27th"}', text);
  assert.deepEqual(v, { verdict: 'closed', quote: "we're closed till the 27th" });
});

test('JSON wrapped in other text is still read', () => {
  const v = parseVerdict('Here you go:\n```json\n{"verdict":"closed","quote":"No, we\'re closed till the 27th."}\n```', text);
  assert.equal(v.verdict, 'closed');
});

test('a quote the business never said turns the verdict into unsure', () => {
  const v = parseVerdict('{"verdict":"open","quote":"yes we are open all day"}', text);
  assert.deepEqual(v, { verdict: 'unsure', quote: '' });
});

test('a quote taken from the caller does not count', () => {
  const v = parseVerdict('{"verdict":"open","quote":"Are you open on Christmas Day?"}', text);
  assert.equal(v.verdict, 'unsure');
});

test('bad replies become unsure', () => {
  for (const r of ['', 'closed', '{"verdict":"maybe","quote":"x"}', '{broken', null, '{"verdict":"closed"}']) {
    assert.equal(parseVerdict(r, text).verdict, 'unsure');
  }
});

const place = (google, call) => ({ id: Math.random().toString(36), phone: '+12105550100', google: { status: google }, call });

test('pins', () => {
  assert.equal(pinFor(place('open', null)), 'not_called');
  assert.equal(pinFor(place('open', { status: 'pending' })), 'unsure');
  assert.equal(pinFor(place('open', { status: 'no_answer' })), 'no_answer');
  assert.equal(pinFor(place('open', { status: 'closed' })), 'closed');
});

test('tally: Google is wrong only when it said open and a person said closed', () => {
  const t = tally([
    place('open', { status: 'closed' }),
    place('open', { status: 'closed' }),
    place('open', { status: 'open' }),
    place('open', { status: 'no_answer' }),
    place('open', { status: 'unsure' }),
    place('unknown', { status: 'closed' }),
    place('open', null),
  ]);
  assert.deepEqual(t, { listed: 7, called: 6, confirmedOpen: 1, closed: 3, noAnswer: 1, unsure: 1, googleWrong: 2 });
});

test('tally of nothing is all zeros', () => {
  assert.equal(tally([]).called, 0);
  assert.equal(tally([]).googleWrong, 0);
});

test('toCall never returns a place that already has a call, or one without a phone', () => {
  const a = place('open', null), b = place('open', { status: 'pending' }), c = { ...place('open', null), phone: null };
  assert.deepEqual(toCall([a, b, c]), [a]);
  assert.equal(toCall([place('open', null), place('open', null), place('open', null)], 2).length, 2);
});
