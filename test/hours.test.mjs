// Test data here is hand-written in the shape the Places API docs describe. It is not real listings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { googleOnDate } from '../lib/hours.mjs';

const DAY = { year: 2026, month: 12, day: 25 };
const d = (day) => ({ year: 2026, month: 12, day });
const period = (day, oh, ch, closeDay = day) => ({
  open: { date: d(day), hour: oh, minute: 0 },
  close: { date: d(closeDay), hour: ch, minute: 30 },
});

test('no hours object is unknown', () => {
  assert.equal(googleOnDate(undefined, DAY).status, 'unknown');
});

test('a period that starts on Dec 25 means open, with readable hours', () => {
  const g = googleOnDate({ periods: [period(24, 11, 21), period(25, 11, 15), period(26, 11, 21)] }, DAY);
  assert.equal(g.status, 'open');
  assert.equal(g.text, '11:00 AM to 3:30 PM');
  assert.equal(g.special, false);
});

test('no period on Dec 25 while other days have them means closed', () => {
  const g = googleOnDate({ periods: [period(24, 11, 21), period(26, 11, 21)], specialDays: [{ date: d(25) }] }, DAY);
  assert.equal(g.status, 'closed');
  assert.equal(g.special, true);
});

test('empty periods means closed all week', () => {
  assert.equal(googleOnDate({ periods: [] }, DAY).status, 'closed');
});

test('a week that ends before Dec 25 is unknown, not closed', () => {
  assert.equal(googleOnDate({ periods: [period(17, 11, 21), period(18, 11, 21)] }, DAY).status, 'unknown');
});

test('periods without dates are unknown', () => {
  const g = googleOnDate({ periods: [{ open: { day: 5, hour: 9, minute: 0 }, close: { day: 5, hour: 17, minute: 0 } }] }, DAY);
  assert.equal(g.status, 'unknown');
});

test('one long period across the day means open 24 hours', () => {
  const g = googleOnDate({ periods: [{ open: { date: d(23), hour: 0, minute: 0 }, close: { date: d(29), hour: 23, minute: 59 } }] }, DAY);
  assert.deepEqual([g.status, g.text], ['open', 'Open 24 hours']);
});

test('a late night that only spills past midnight into Dec 25 is not open on Dec 25', () => {
  const g = googleOnDate({ periods: [period(24, 18, 2, 25), period(26, 11, 21)] }, DAY);
  assert.equal(g.status, 'closed');
});

test('two sittings are both listed', () => {
  const g = googleOnDate({ periods: [period(25, 7, 10), period(25, 17, 21)] }, DAY);
  assert.equal(g.text, '7:00 AM to 10:30 AM, 5:00 PM to 9:30 PM');
});
