// Refuse de publier si le tag poussé (v0.3.2) ne correspond pas à la version
// de package.json : sinon npm publierait une version que le tag ne désigne pas.
import { readFileSync } from 'node:fs';

const tag = process.argv[2] ?? '';
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

if (tag !== `v${version}`) {
  console.error(`Tag « ${tag} » ≠ version du paquet « v${version} ». Publication refusée.`);
  process.exit(1);
}
console.log(`Tag ${tag} = version du paquet.`);
