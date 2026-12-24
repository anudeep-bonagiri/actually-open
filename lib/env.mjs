// Loads .env.local into process.env and checks for the names a script needs.
import { readFileSync, existsSync } from 'node:fs';

export function loadEnv(file = '.env.local') {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

export function missing(names) {
  return names.filter((n) => !process.env[n]);
}

export const DAY = { year: 2026, month: 12, day: 25 };
export const DAY_LABEL = 'Christmas Day, December 25';
