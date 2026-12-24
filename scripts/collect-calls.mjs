// For every pending call: fetch the transcript and recording, have Claude read it, save the pin.
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadEnv, missing, DAY_LABEL } from '../lib/env.mjs';
import { transcriptText, someoneAnswered } from '../lib/verdict.mjs';
import { getConversation, getAudio, readVerdict } from '../lib/services.mjs';
import { load, save } from './store.mjs';

loadEnv();
const gone = missing(['ELEVENLABS_API_KEY', 'ANTHROPIC_API_KEY']);
if (gone.length) { console.error(`MISSING: ${gone.join(', ')}. Set each with "hack secret set NAME", then "hack secret env".`); process.exit(1); }
const data = load();
if (!data) { console.error('No data/places.json yet. Run "npm run list" first.'); process.exit(1); }

mkdirSync('public/audio', { recursive: true });
let n = 0;
for (const p of data.places) {
  if (p.call?.status !== 'pending') continue;
  try {
    const conv = await getConversation(p.call.conversationId);
    if (conv.status !== 'done' && conv.status !== 'failed') { console.log(`${p.name}: call not finished yet`); continue; }
    const text = transcriptText(conv.transcript);
    if (conv.status === 'failed' || !someoneAnswered(conv.transcript)) {
      p.call = { ...p.call, status: 'no_answer', quote: '', transcript: text, audio: null };
    } else {
      const v = await readVerdict(text, DAY_LABEL);
      let audio = null;
      if (conv.has_audio) {
        writeFileSync(`public/audio/${p.call.conversationId}.mp3`, await getAudio(p.call.conversationId));
        audio = `/audio/${p.call.conversationId}.mp3`;
      }
      p.call = { ...p.call, status: v.verdict, quote: v.quote, transcript: text, audio };
    }
    n += 1;
    console.log(`${p.name}: ${p.call.status}${p.call.quote ? ` ("${p.call.quote}")` : ''}`);
    save(data);
  } catch (e) {
    console.log(`${p.name}: ${e.message}`);
  }
}
console.log(`Collected ${n} calls.`);
