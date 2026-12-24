// Builds data/places.json: San Antonio places Google lists as open on Dec 25, with a phone number.
// Keeps any call results already saved, so a place is never queued twice.
import { loadEnv, missing, DAY } from '../lib/env.mjs';
import { googleOnDate } from '../lib/hours.mjs';
import { searchPlaces } from '../lib/services.mjs';
import { load, save } from './store.mjs';

loadEnv();
const gone = missing(['GOOGLE_PLACES_API_KEY']);
if (gone.length) { console.error(`MISSING: ${gone.join(', ')}. Set it with "hack secret set NAME", then "hack secret env".`); process.exit(1); }

const QUERIES = [
  'restaurants open on Christmas Day in San Antonio, TX',
  'restaurants in downtown San Antonio, TX',
  'grocery stores in San Antonio, TX',
  'pharmacies in San Antonio, TX',
  'convenience stores in San Antonio, TX',
];
const old = new Map((load()?.places ?? []).map((p) => [p.id, p]));
const out = new Map();
let seen = 0;
for (const q of QUERIES) {
  for (const p of await searchPlaces(q, 20)) {
    seen += 1;
    const google = googleOnDate(p.currentOpeningHours, DAY);
    const phone = p.internationalPhoneNumber?.replace(/[^+\d]/g, '') ?? null;
    if (google.status !== 'open' || !phone || out.has(p.id)) continue;
    out.set(p.id, {
      id: p.id,
      name: p.displayName?.text ?? '',
      address: p.formattedAddress ?? '',
      phone,
      phoneShown: p.nationalPhoneNumber ?? phone,
      lat: p.location?.latitude ?? null,
      lng: p.location?.longitude ?? null,
      mapsUrl: p.googleMapsUri ?? null,
      google,
      call: old.get(p.id)?.call ?? null,
    });
  }
}
save({ day: DAY, listBuiltAt: new Date().toISOString(), placesSeen: seen, places: [...out.values()] });
console.log(`Google returned ${seen} results. ${out.size} are listed as open on Dec 25 and have a phone number. Saved to data/places.json.`);
