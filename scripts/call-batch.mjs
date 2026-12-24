// Phones each place once. Real businesses get called, so this only runs with --approved.
//   node scripts/call-batch.mjs --approved --limit 5
import { loadEnv, missing } from '../lib/env.mjs';
import { toCall } from '../lib/verdict.mjs';
import { startCall } from '../lib/services.mjs';
import { load, save } from './store.mjs';

loadEnv();
if (!process.argv.includes('--approved')) {
  console.error('Not run. This phones real businesses. The owner approves the list and the script, then runs it with --approved.');
  process.exit(1);
}
const gone = missing(['ELEVENLABS_API_KEY', 'ELEVENLABS_AGENT_ID', 'ELEVENLABS_PHONE_NUMBER_ID']);
if (gone.length) { console.error(`MISSING: ${gone.join(', ')}.`); process.exit(1); }
const data = load();
if (!data) { console.error('No data/places.json yet. Run "npm run list" first.'); process.exit(1); }

const i = process.argv.indexOf('--limit');
const limit = i > -1 ? Number(process.argv[i + 1]) : 5;
for (const p of toCall(data.places, limit)) {
  try {
    const r = await startCall(p.phone);
    p.call = { status: 'pending', conversationId: r.conversation_id, calledAt: new Date().toISOString() };
    console.log(`Called ${p.name}: ${r.conversation_id}`);
  } catch (e) {
    console.log(`Could not call ${p.name}: ${e.message}`);
  }
  save(data); // saved after every call so a crash never causes a second call
  await new Promise((r) => setTimeout(r, 45000)); // one call at a time
}
console.log('Done. Wait two minutes, then run "npm run collect".');
