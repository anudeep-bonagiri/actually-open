// Speaks a line and resolves when it ends. ElevenLabs when the visitor gives a key, else the browser's own voice.
const VOICE = 'JBFqnCBsd6RMkjVDRZzb';
let audio = null;
let finish = null;

export function hush() {
  if (typeof window === 'undefined') return;
  window.speechSynthesis?.cancel();
  audio?.pause();
  audio = null;
  finish?.();
}

export async function fetchClip(text, key) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'eleven_flash_v2_5' }),
  });
  if (!res.ok) throw new Error(res.status === 401 ? 'ElevenLabs did not accept that key.' : `ElevenLabs answered with error ${res.status}.`);
  return res.blob();
}

const playBlob = (blob) => new Promise((done) => {
  const url = URL.createObjectURL(blob);
  finish = () => { URL.revokeObjectURL(url); finish = null; done(); };
  audio = new Audio(url);
  audio.onended = finish;
  audio.onerror = finish;
  audio.play().catch(() => finish?.());
});

const browserVoice = (text) => new Promise((done) => {
  const wait = 900 + text.length * 62;
  const timer = setTimeout(() => finish?.(), wait + 3000);
  finish = () => { clearTimeout(timer); finish = null; done(); };
  const synth = window.speechSynthesis;
  const voices = synth?.getVoices() ?? [];
  if (!voices.length) { setTimeout(() => finish?.(), wait); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.voice = voices.find((v) => /Samantha|Google US English|Aria|Jenny/.test(v.name)) ?? voices.find((v) => v.lang?.startsWith('en')) ?? voices[0];
  u.onend = () => finish?.();
  u.onerror = () => setTimeout(() => finish?.(), wait);
  synth.speak(u);
});

// Returns an error sentence when ElevenLabs failed and the browser voice was used instead.
export async function speak(text, key) {
  hush();
  if (key) {
    try { await playBlob(await fetchClip(text, key)); return ''; } catch (e) {
      await browserVoice(text);
      return `${e.message?.startsWith('ElevenLabs') ? e.message : 'ElevenLabs could not be reached.'} Using the browser voice.`;
    }
  }
  await browserVoice(text);
  return '';
}
