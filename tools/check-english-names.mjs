/**
 * Le code s'écrit en anglais. Ce contrôle le mesure.
 *
 * Zakaria, le 31/08/2026 : *« j'aime pas les noms de fichier de code ou
 * variable en français je déteste carrément ça donc faudra trouver du temps
 * pour régler ça au plus vite et mettre en place des règles pour ne plus que
 * ça se reproduise »*. C'était la troisième fois qu'il devait me le dire — la
 * règle est écrite dans `core/rules/code.md` depuis le 29/08.
 *
 * **Une règle qu'on se rappelle se réenfreint ; une règle qu'on mesure, non.**
 *
 * Ce qui reste en français, et qui n'est pas concerné :
 *   · les commentaires — c'est la langue dans laquelle on raisonne ;
 *   · les libellés affichés, les messages destinés à l'utilisateur ;
 *   · la documentation du projet.
 *
 * ── Ce qui a été corrigé le 31/08/2026 à 09h40 ─────────────────────────────
 *
 * La première version de ce contrôle rendait « RIEN À SIGNALER » sur un dépôt
 * qui portait **115 noms de fichiers français**. Deux défauts, et le second
 * est le vrai :
 *
 *   1. Le fichier vivait à `/workspace/ops/lib/`, hors du dépôt, et
 *      `package.json` l'appelait par un CHEMIN ABSOLU. Un clone du dépôt sur
 *      une autre machine — celle de Zakaria, une CI, un serveur — voit son
 *      `npm test` échouer sur *Cannot find module*, et le garde-fou ne
 *      voyage pas avec le code qu'il garde. Le contrôle vit maintenant DANS
 *      le dépôt ; `ops/lib/` n'en garde qu'un exemplaire, à recopier dans un
 *      projet neuf.
 *
 *   2. La liste de mots ne contenait pas les mots que le dépôt utilise
 *      vraiment. Elle avait `carte` sans `cartes`, `fenetre` sans `fenetres`,
 *      `verifier` sans `verif` — et aucun des mots outils du français
 *      (`de`, `du`, `la`, `les`, `sans`, `qui`, `au`) qui sont pourtant ce
 *      qui trahit un nom français en kebab-case :
 *      `check-menu-follows-role.mjs` n'était vu par personne.
 *
 * C'est la limite intrinsèque d'une liste explicite, et elle est ASSUMÉE :
 * une détection de langue rendrait des faux rouges sur `date`, `image`,
 * `format`, `port`, `route`, `client`, `zone` — et un contrôle qui rend des
 * faux rouges finit désactivé. Le prix à payer est donc de **compléter la
 * liste chaque fois qu'un nom français lui échappe**. C'est ici que ça se
 * corrige, jamais en retirant le fichier du contrôle.
 *
 * ── La dette existante ──────────────────────────────────────────────────
 *
 * Les fichiers déjà nommés en français le jour où on complète la liste sont
 * listés dans `.french-file-names-to-rename`, à la racine du projet, et le
 * contrôle ne rougit que sur ce qui n'y figure PAS. Les faire rougir tous
 * rendrait le contrôle inutile : un rouge permanent s'ignore.
 *
 * **La liste ne peut que rétrécir.** Un fichier renommé en sort, et le
 * contrôle rougit aussi sur une entrée périmée — sinon la dette se remplit de
 * fichiers disparus et personne ne sait plus ce qui reste. Y ajouter un
 * fichier plutôt que le renommer est la seule chose à ne jamais faire : ce
 * serait transformer un constat en autorisation.
 *
 *   node tools/check-english-names.mjs [dossier du projet]
 *   node tools/check-english-names.mjs --debt     (rappelle ce qui reste)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

/*
 * Le projet à examiner. Par défaut le dossier courant : ce contrôle sert à
 * TOUS les projets, pas au seul coliges — c'est la demande de Zakaria du
 * 31/08/2026, « je veux plus que ça se reproduise sur un autre projet ».
 */
const ROOT = path.resolve(process.argv.find((a, i) => i > 1 && ! a.startsWith('--')) ?? process.cwd());
const DEBT_FILE = path.join(ROOT, '.french-file-names-to-rename');

/**
 * Les mots qu'on cherche.
 *
 * Une liste explicite, et non une détection de langue — voir l'en-tête.
 *
 * Elle vient de ce que les projets contiennent RÉELLEMENT : chaque mot
 * ci-dessous a été relevé dans un nom de fichier existant, ou est le pluriel
 * ou l'infinitif d'un mot relevé. Elle s'allonge quand on en trouve un
 * nouveau ; **elle ne se raccourcit jamais pour faire passer un contrôle.**
 */
/*
 * La liste vit dans un fichier de DONNÉES — voir le pourquoi dans
 * tools/lib/french-words.json. Huit renommages l'ont traversée quand elle
 * était du code, et un contrôle désarmé rend un vert.
 */
const FRENCH_WORDS = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, 'lib/french-words.json'), 'utf8'),
).fileNames;

/*
 * Une liste de mots FRANÇAIS ne doit pas contenir de mot anglais.
 *
 * Elle en a contenu trois fois le 31/08-01/09/2026 : mes propres renommages
 * l'ont traversée et y ont écrit 'token' à la place de 'jeton',
 * 'getting-started' à la place de 'demarrage', 'settings' à la place de
 * 'reglages'. À chaque fois le contrôle a cessé de chercher le mot qu'il
 * était censé trouver — et il a rendu un vert.
 *
 * C'est le pire mode de panne d'un contrôle par liste : il ne casse pas, il
 * RÉTRÉCIT en silence. Le garde ci-dessous coûte cinq lignes.
 */
const OBVIOUSLY_ENGLISH = [
  'settings', 'token', 'order', 'orders', 'driver', 'drivers', 'merchant',
  'trash', 'label', 'key', 'level', 'title', 'link', 'summary', 'rows',
  'name', 'rate', 'amount', 'status', 'body', 'path', 'fee', 'payout',
  'getting-started', 'used', 'limit', 'share', 'advanced', 'ignored',
];
const intruders = FRENCH_WORDS.filter((w) => OBVIOUSLY_ENGLISH.includes(w));
if (intruders.length) {
  console.log('LISTE ABÎMÉE — ces mots ANGLAIS sont dans la liste française : ' + intruders.join(', '));
  process.exit(2);
}


/**
 * Les mots qui sont les mêmes dans les deux langues : on ne les compte pas.
 * Un faux rouge coûte plus cher qu'un faux vert — il fait désactiver le
 * contrôle, et on perd tout.
 */
const AMBIGUOUS = new Set(['client', 'zone', 'zones', 'format', 'date', 'image', 'port', 'simple', 'route', 'service', 'position', 'action', 'question', 'note', 'notes', 'message', 'messages', 'contact', 'signature', 'signal', 'transport', 'total', 'plan', 'page', 'label', 'menu', 'commerce', 'application', 'collection', 'permission', 'transfer']);

const SEARCHED = FRENCH_WORDS.filter((m) => ! AMBIGUOUS.has(m));

/** Découpe un identifiant en mots : camelCase, PascalCase, kebab, snake. */
function words(login) {
  return login
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-zÀ-ÿ0-9]+/)
    .map((m) => m.toLowerCase())
    .filter(Boolean);
}

const isFrench = (login) => words(login).filter((m) => SEARCHED.includes(m));

// Suivis ET nouveaux : un fichier pas encore ajouté à git doit rougir AVANT
// le commit, pas après. Un fichier supprimé mais encore suivi est écarté.
const files = execSync('git ls-files --cached --others --exclude-standard', { cwd: ROOT, encoding: 'utf8' })
  .split('\n')
  .filter(Boolean)
  .filter((f) => /\.(ts|tsx|php|mjs|js)$/.test(f))
  .filter((f) => ! /node_modules|vendor\/|\/build\/|public\/sw\.js|\.next\//.test(f))
  .filter((f) => fs.existsSync(path.join(ROOT, f)));

const debt = fs.existsSync(DEBT_FILE)
  ? new Set(fs.readFileSync(DEBT_FILE, 'utf8').split('\n').map((l) => l.split('#')[0].trim()).filter(Boolean))
  : new Set();

if (process.argv.includes('--debt')) {
  console.log(`${debt.size} fichier(s) encore à renommer :`);
  for (const f of [...debt].sort()) console.log('  ' + f);
  process.exit(0);
}

const fresh = [];
const alreadyKnown = [];

for (const file of files) {
  const found = isFrench(path.basename(file, path.extname(file)));
  if (found.length === 0) continue;
  (debt.has(file) ? alreadyKnown : fresh).push({ file, found });
}

/* Une entrée de dette qui ne correspond plus à rien doit disparaître : sinon
 * la liste grossit de fichiers renommés ou supprimés, et personne ne sait
 * plus ce qui reste vraiment à faire. */
const present = new Set(alreadyKnown.map((d) => d.file));
const stale = [...debt].filter((f) => ! present.has(f));

/* Un contrôle qui n'a rien à contrôler doit rougir, pas rendre un vert : sans
 * ça, un mauvais dossier ou un `git ls-files` vide se lit comme un succès. */
if (files.length === 0) {
  console.log(`aucun fichier de code trouvé sous ${ROOT} — ce n'est pas un dépôt de code`);
  process.exit(1);
}

console.log(`${files.length} fichiers de code examinés`);
console.log(`dette connue : ${alreadyKnown.length} fichier(s) encore en français`);

if (stale.length) {
  console.log(`\n${stale.length} entrée(s) de dette PÉRIMÉE(S) — à retirer de ${path.relative(ROOT, DEBT_FILE)} :`);
  for (const f of stale) console.log('  ' + f);
}

if (fresh.length) {
  console.log(`\n${fresh.length} NOUVEAU(X) nom de fichier en français — le code s’écrit en anglais :`);
  for (const { file, found } of fresh) console.log(`  ${file}  (${found.join(', ')})`);
}

const red = fresh.length > 0 || stale.length > 0;
console.log(red ? '\nÉCHEC' : '\nRIEN À SIGNALER');
process.exit(red ? 1 : 0);
