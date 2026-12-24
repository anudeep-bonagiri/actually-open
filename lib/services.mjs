// Thin calls to Google Places, ElevenLabs and Claude. Keys come from the environment.
import { verdictPrompt, parseVerdict } from './verdict.mjs';

const EL = 'https://api.elevenlabs.io/v1/convai';

async function json(res, what) {
  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    throw new Error(`${what} failed with HTTP ${res.status}: ${body}`);
  }
  return res.json();
}

export async function searchPlaces(query, pageSize = 20) {
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_PLACES_API_KEY,
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri,places.nationalPhoneNumber,places.internationalPhoneNumber,places.currentOpeningHours',
    },
    body: JSON.stringify({ textQuery: query, pageSize }),
  });
  return (await json(res, 'Google Places search')).places ?? [];
}

const el = () => ({ 'xi-api-key': process.env.ELEVENLABS_API_KEY });

export async function listConversations(pageSize = 5) {
  return json(await fetch(`${EL}/conversations?page_size=${pageSize}`, { headers: el() }), 'ElevenLabs conversation list');
}

export async function getConversation(id) {
  return json(await fetch(`${EL}/conversations/${id}`, { headers: el() }), 'ElevenLabs conversation');
}

export async function getAudio(id) {
  const res = await fetch(`${EL}/conversations/${id}/audio`, { headers: el() });
  if (!res.ok) throw new Error(`ElevenLabs audio failed with HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function startCall(toNumber) {
  const res = await fetch(`${EL}/twilio/outbound-call`, {
    method: 'POST',
    headers: { ...el(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agent_id: process.env.ELEVENLABS_AGENT_ID,
      agent_phone_number_id: process.env.ELEVENLABS_PHONE_NUMBER_ID,
      to_number: toNumber,
    }),
  });
  return json(res, 'ElevenLabs outbound call');
}

export async function readVerdict(transcript, dayLabel) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-5-5',
      max_tokens: 300,
      messages: [{ role: 'user', content: verdictPrompt(transcript, dayLabel) }],
    }),
  });
  const data = await json(res, 'Claude');
  return parseVerdict(data.content?.find((b) => b.type === 'text')?.text ?? '', transcript);
}
