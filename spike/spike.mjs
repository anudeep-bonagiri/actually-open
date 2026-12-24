// Spike: get one real value back from each service the idea rests on.
//   npm run spike            Places hours for Dec 25, and the ElevenLabs call history
//   npm run spike -- --call  also phone SPIKE_TO_NUMBER (your own mobile) once
// Prints what is missing in one line and exits non-zero. Never prints a key.
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadEnv, missing, DAY } from '../lib/env.mjs';
import { googleOnDate } from '../lib/hours.mjs';
import { transcriptText } from '../lib/verdict.mjs';
import { searchPlaces, listConversations, getConversation, getAudio, startCall } from '../lib/services.mjs';

loadEnv();
const wantCall = process.argv.includes('--call');
const need = ['GOOGLE_PLACES_API_KEY', 'ELEVENLABS_API_KEY'];
if (wantCall) need.push('ELEVENLABS_AGENT_ID', 'ELEVENLABS_PHONE_NUMBER_ID', 'SPIKE_TO_NUMBER');
const gone = missing(need);
if (gone.length) {
  console.error(`MISSING: ${gone.join(', ')}. Set each with "hack secret set NAME", then "hack secret env".`);
  process.exit(1);
}

const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(1);
let failed = false;

try {
  const places = await searchPlaces('restaurants in San Antonio, TX', 5);
  console.log(`[${secs()}s] Google Places returned ${places.length} places`);
  let withDay = 0;
  for (const p of places) {
    const g = googleOnDate(p.currentOpeningHours, DAY);
    if (g.status !== 'unknown') withDay += 1;
    console.log(`  ${p.displayName?.text} | ${p.nationalPhoneNumber ?? 'no phone'} | Dec 25: ${g.status} (${g.text})${g.special ? ' [holiday hours set]' : ''}`);
  }
  if (withDay === 0) { failed = true; console.log('FAIL: no place came back with hours for Dec 25'); }
  else console.log(`PASS: ${withDay} of ${places.length} places have Dec 25 hours`);
} catch (e) { failed = true; console.log(`FAIL: ${e.message}`); }

try {
  if (wantCall) {
    const call = await startCall(process.env.SPIKE_TO_NUMBER);
    console.log(`[${secs()}s] Call started from code: conversation ${call.conversation_id}`);
    console.log('Answer the phone, say "we are closed Christmas Day", hang up, wait a minute, then run "npm run spike" again.');
  }
  const list = await listConversations(5);
  const convs = list.conversations ?? [];
  console.log(`[${secs()}s] ElevenLabs call history holds ${convs.length} recent conversations`);
  const done = convs.find((c) => c.status === 'done');
  if (!done) {
    failed = true;
    console.log('FAIL: no finished call to fetch yet. Make one with "npm run spike -- --call".');
  } else {
    const conv = await getConversation(done.conversation_id);
    const text = transcriptText(conv.transcript);
    console.log(`  transcript of ${done.conversation_id}:\n${text.split('\n').map((l) => '    ' + l).join('\n')}`);
    const audio = await getAudio(done.conversation_id);
    mkdirSync('spike/out', { recursive: true });
    writeFileSync(`spike/out/${done.conversation_id}.mp3`, audio);
    console.log(`  recording: ${audio.length} bytes saved to spike/out/${done.conversation_id}.mp3`);
    if (text && audio.length > 0) console.log('PASS: transcript and recording fetched outside the dashboard');
    else { failed = true; console.log('FAIL: transcript or recording came back empty'); }
  }
} catch (e) { failed = true; console.log(`FAIL: ${e.message}`); }

process.exit(failed ? 1 : 0);
