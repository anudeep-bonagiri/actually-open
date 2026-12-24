import { readFileSync, writeFileSync, existsSync } from 'node:fs';
export const FILE = 'data/places.json';
export const load = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null);
export const save = (data) => writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
