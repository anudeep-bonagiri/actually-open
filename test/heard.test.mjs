import test from 'node:test';
import assert from 'node:assert/strict';
import { heard } from '../lib/heard.mjs';
const T = { open: ["Yes, we're open till three.", 'Yeah', 'We are open until 9 pm', 'yep open all day'], closed: ["No, we're closed till the 27th.", 'Nope', "Sorry, we aren't open today", 'closed until monday', 'We are closed today'], unsure: ['', 'Hello?', 'Hold on, let me check', "I'm not sure", 'Yes, we are closed', 'Can you call back later'] };
for (const [want, L] of Object.entries(T)) for (const s of L) test(`${want}: "${s}"`, () => assert.equal(heard(s), want));
