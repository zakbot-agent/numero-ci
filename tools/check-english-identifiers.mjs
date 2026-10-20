/**
 * Les VARIABLES, fonctions et paramètres s'écrivent en anglais aussi.
 *
 * Zakaria, 31/08/2026 : *« je veux pas de variable ou autre en français, les
 * seules choses qui doivent être en français dans un code c'est les
 * commentaires, c'est tout, tout le reste en anglais »*.
 *
 * `check-english-names.mjs` ne regarde que les noms de FICHIERS. Il rendait
 * donc « rien à signaler » sur un projet où 3 305 identifiants restaient en
 * français — je l'ai annoncé propre en toute bonne foi, et j'avais tort.
 *
 * Ce contrôle-ci lit les DÉCLARATIONS : `const`, `let`, `function`, les
 * méthodes PHP et les variables `$…`. Il ignore volontairement :
 *
 *   · les commentaires et la documentation — ils restent en français ;
 *   · les chaînes de caractères — un libellé affiché est en français, et le
 *     confondre avec du code ferait traduire l'interface par accident ;
 *   · les clés de tableaux PHP et les propriétés d'objets, qui sont souvent
 *     des colonnes de base ou des contrats d'API : les renommer casse des
 *     choses que ce contrôle ne voit pas.
 *
 * Comme son jumeau, il s'appuie sur une liste EXPLICITE de mots français et
 * sur une dette qui ne peut que rétrécir.
 *
 *   node /workspace/ops/lib/check-english-identifiers.mjs [projet]
 *   node /workspace/ops/lib/check-english-identifiers.mjs [projet] --debt
 */
import fs from 'node:fs';
import { maskCode } from './lib/mask-code.mjs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(process.argv.find((a, i) => i > 1 && ! a.startsWith('--')) ?? process.cwd());
const DEBT_FILE = path.join(ROOT, '.french-identifiers-to-rename');

/** Les mots qu'on cherche dans un identifier. Liste explicite, jamais une devinette. */
/*
 * Les listes de mots vivent dans un fichier de DONNÉES, jamais dans ce code.
 *
 * Huit fois un renommage les a traversées — jeton→token, demarrage→
 * getting-started, reglages→settings, cle→key, libelle→label, tarif→fee,
 * livreurs→drivers, et le 01/09/2026 rouge→red en renommant ce fichier
 * lui-même. Chaque fois le contrôle cessait de chercher ces mots-là et rendait
 * un VERT : le pire des états, puisque personne ne va vérifier un vert.
 *
 * Un garde-fou par liste d'intrus ne rattrapait qu'une partie — il faut
 * connaître d'avance le mot anglais qui viendra remplacer. Sortir la donnée du
 * code SUPPRIME le mode de défaillance au lieu de le surveiller : un
 * remplacement qui balaie les .mjs, .php et .ts ne touche pas un .json.
 */
const VOCABULARY = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'lib/french-words.json'), 'utf8'));
const FRENCH_WORDS = VOCABULARY.identifiers;
const AMBIGUOUS = new Set(VOCABULARY.ambiguous);

/** Les mots identiques dans les deux langues : on ne les compte pas. */


const SEARCHED = FRENCH_WORDS.filter((m) => ! AMBIGUOUS.has(m));

/*
 * La liste ci-dessus est le contrôle. Un renommage qui la traverse le DÉSARME.
 *
 * C'est arrivé sept fois : `jeton` → `token`, `demarrage` → `getting-started`,
 * `reglages` → `settings`, `cle` → `key`, `libelle` → `label`, `tarif` → `fee`,
 * et le 01/09/2026 `livreurs` → `drivers` avec `marchands` → `merchants`, en
 * renommant des clés d'API. Le contrôle cesse alors de chercher ces mots et
 * rend un VERT — pire qu'un rouge, puisque personne ne va vérifier.
 *
 * Le garde-fou ne coûte rien et il est mécanique : ces mots-là sont anglais,
 * ils n'ont rien à faire dans une liste de mots français. Il sort en code 2 —
 * ni vert ni rouge : « je ne mesure plus rien ».
 */
/*
 * Des CANARIES : des mots qui doivent toujours être là.
 *
 * La liste d'intrus ci-dessous ne rattrape que ce qu'elle sait nommer — il
 * faut connaître d'avance le mot anglais qui viendra remplacer, et elle en a
 * laissé passer quatre sur cinq le 01/09/2026. Sortir la liste dans un .json
 * devait clore l'affaire : « un remplacement qui balaie les .mjs, .php et .ts
 * ne touche pas un .json ».
 *
 * C'était vrai d'un remplacement par EXTENSION. Le mien visait un DOSSIER —
 * `git grep -l … -- tools` — et le fichier de données vit dans tools/.
 * `demande` y est devenu `demande`, neuvième traversée.
 *
 * Un canari ne demande pas de deviner : si un mot français ordinaire a
 * disparu de la liste, quelque chose l'a traversée. On sort en code 2 — ni
 * vert ni rouge : « je ne mesure plus rien ».
 */
const CANARIES = [
  // Le vocabulaire du métier — ce qu'un renommage vise en premier.
  'demande', 'livreur', 'livreurs', 'livrees', 'marchand', 'marchands',
  'course', 'courses', 'colis', 'tarif', 'zones',
  'remise', 'remises', 'versement', 'encaisse', 'echouees', 'taux',
  // Les mots d'outillage, qui traversent tout le code.
  'jeton', 'libelle', 'rouge', 'dette', 'motif', 'montant', 'reglages',
  'ouvert', 'compte', 'valeur', 'essai', 'statut', 'texte', 'titre',
  'moyen', 'ligne', 'lignes', 'champ', 'champs', 'erreur', 'nouveau',
  // Les mots d'interface, traversés le 02/09 en renommant des classes CSS.
  'feuille', 'coquille', 'apparait', 'bandeau', 'encart', 'fenetre', 'ecran',
];
const missing = CANARIES.filter((m) => ! FRENCH_WORDS.includes(m));
if (missing.length) {
  console.log('LISTE TRAVERSÉE — ces mots français ordinaires ont disparu : ' + missing.join(', '));
  console.log("Un renommage l'a balayée : le contrôle ne cherche plus ces mots-là.");
  process.exit(2);
}

const ENGLISH_INTRUDERS = [
  'drivers', 'driver', 'merchants', 'merchant', 'orders', 'order', 'settings',
  'token', 'key', 'label', 'fee', 'fees', 'payout', 'payouts', 'agency',
  'amount', 'status', 'name', 'title', 'link', 'summary', 'rows', 'level',
  'trash', 'limit', 'share', 'used', 'path', 'body', 'rate',
];
const intruders = FRENCH_WORDS.filter((m) => ENGLISH_INTRUDERS.includes(m));
if (intruders.length) {
  console.log('LISTE ABÎMÉE — ces mots ANGLAIS sont dans la liste française : ' + intruders.join(', '));
  console.log('Un renommage l\'a traversée : le contrôle ne cherche plus ces mots-là.');
  process.exit(2);
}

const words = (identifier) => identifier
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .split(/[^A-Za-zÀ-ÿ0-9]+/)
  .map((m) => m.toLowerCase())
  .filter(Boolean);

const isFrench = (identifier) => words(identifier).some((m) => SEARCHED.includes(m));

/**
 * Retire ce qui n'est pas du code : commentaires et chaînes.
 *
 * Sans cela, le contrôle rougirait sur les commentaires — qui doivent rester
 * en français — et sur les libellés affichés. Il rendrait des centaines de
 * faux rouges, et un contrôle qui en rend finit désactivé.
 */
const codeOnly = (source) => maskCode(source);

/*
 * Ce que le contrôle sait reconnaître comme une DÉCLARATION.
 *
 * 01/09/2026 : il n'en connaissait que quatre formes, et laissait passer les
 * PARAMÈTRES et les propriétés DÉSTRUCTURÉES. `onRetirer`, `onFichier` et
 * `apercu` vivaient depuis toujours dans ImageField.tsx — un composant partagé
 * par l'écran des réglages et la fiche d'un livreur — sans qu'il les voie.
 *
 * Une liste de formes trop courte produit le même vert mensonger qu'une liste
 * de mots trop courte. Devant un vert, la question reste : qu'est-ce qui le
 * ferait rougir ?
 */
const DECLARATIONS = [
  /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
  /\bfunction\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
  // Les TYPES et les INTERFACES : `type ButtonProps`, `interface Reglages`.
  // Ils n'étaient pas cherchés, et `ButtonProps`, `LinkProps`, `Commun`
  // vivaient dans le composant Button de tout le produit.
  /\b(?:type|interface|enum)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
  // `const [reason, setReason] = useState()` — la forme la plus répandue de
  // tout React, et la sixième qui manquait.
  /\b(?:const|let)\s*\[\s*([A-Za-z_$][\w$]*)\s*(?:,\s*([A-Za-z_$][\w$]*))?\s*\]/g,
  // La déstructuration d'un TABLEAU : `([value, libelle]) => …`. Cinquième
  // forme, trouvée le 01/09 sur l'écran des étiquettes.
  /\[\s*([a-z][A-Za-z0-9_]*)\s*(?:,\s*([a-z][A-Za-z0-9_]*))?\s*\]\s*(?:\)\s*)?=>/g,
  // Le paramètre d'une fonction FLÉCHÉE : `(ligne) => …`, `(l) => …`.
  // Quatrième forme oubliée, après les paramètres nommés, les
  // déstructurations et les types. `ligne` vivait dans les deux écrans de
  // finance, ceux qui décident de l'argent.
  /\(\s*([a-z][A-Za-z0-9_]*)\s*\)\s*=>/g,
  /\b(?:public|private|protected)\s+(?:static\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)/g,
  /\$([a-z][A-Za-z0-9_]*)/g,
];

/*
 * Les liaisons d'une déstructuration, et les paramètres nommés.
 *
 * On les cherche à l'intérieur des accolades d'un `const { … } =` ou d'une
 * liste de paramètres, en ne gardant que le name LIÉ — dans `{ a: b }` c'est
 * `b` qui devient l'identifiant, `a` est une clé d'API qu'on ne renomme pas
 * sans migration.
 */
const DESTRUCTURINGS = /(?:const|let|var|\()\s*\{([^{}]{1,400})\}/g;

// Suivis ET nouveaux : un fichier pas encore ajouté à git doit rougir AVANT
// le commit, pas après. Un fichier supprimé mais encore suivi est écarté.
const files = execSync('git ls-files --cached --others --exclude-standard', { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter(Boolean)
  .filter((f) => /\.(ts|tsx|php|mjs|js)$/.test(f))
  .filter((f) => ! /node_modules|vendor\/|\/build\/|public\/sw\.js|\.next\//.test(f))
  .filter((f) => fs.existsSync(path.join(ROOT, f)));

const debt = fs.existsSync(DEBT_FILE)
  ? new Set(fs.readFileSync(DEBT_FILE, 'utf8').split('\n').map((l) => l.split('#')[0].trim()).filter(Boolean))
  : new Set();

const byFile = new Map();

for (const file of files) {
  const source = codeOnly(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const found = new Set();
  for (const pattern of DECLARATIONS) {
    /*
     * TOUS les groupes, pas seulement le premier.
     *
     * Trouvé le 02/09/2026 sur `const [status, setStatut] = useState('')` :
     * le motif capture bien les deux noms, et la boucle n'en lisait qu'un.
     * `setStatut` était donc invisible — comme `libelle` dans
     * `([value, libelle]) => …`, et comme tout second nom de toute
     * déstructuration du produit.
     *
     * J'avais écrit ces motifs à deux groupes EXPRÈS, en ajoutant la forme
     * `useState` le 01/09. Écrire la bonne expression ne sert à rien si on
     * n'en lit que la moitié — et le contrôle annonçait « RIEN À SIGNALER ».
     */
    for (const m of source.matchAll(pattern)) {
      for (const name of m.slice(1)) if (name && isFrench(name)) found.add(name);
    }
  }
  for (const m of source.matchAll(DESTRUCTURINGS)) {
    for (const piece of m[1].split(',')) {
      // `{ cle: name }` — c'est `name` qui est déclaré ; `cle` appartient à
      // l'objet d'origine, souvent une réponse d'API qu'on ne renomme pas ici.
      const name = (piece.includes(':') ? piece.split(':').pop() : piece)
        .replace(/=.*$/s, '').replace(/\.\.\./, '').trim();
      if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) && isFrench(name)) found.add(name);
    }
  }
  if (found.size) byFile.set(file, [...found].sort());
}

if (process.argv.includes('--debt')) {
  for (const [f, ids] of [...byFile].sort()) console.log(`${f}  (${ids.join(', ')})`);
  console.log(`\n${byFile.size} fichier(s), ${[...byFile.values()].flat().length} identifiant(s)`);
  process.exit(0);
}

const fresh = [...byFile.keys()].filter((f) => ! debt.has(f));
const stale = [...debt].filter((f) => ! byFile.has(f));

console.log(`${files.length} fichiers examinés`);
console.log(`dette connue : ${byFile.size - fresh.length} fichier(s), ${[...byFile.values()].flat().length} identifiant(s)`);

if (stale.length) {
  console.log(`\n${stale.length} entrée(s) de dette PÉRIMÉE(S) — à retirer :`);
  for (const f of stale.slice(0, 20)) console.log('  ' + f);
}
if (fresh.length) {
  console.log(`\n${fresh.length} fichier(s) avec de NOUVEAUX identifiants français :`);
  for (const f of fresh.slice(0, 20)) console.log(`  ${f}  (${byFile.get(f).slice(0, 6).join(', ')})`);
}

const red = fresh.length > 0 || stale.length > 0;
console.log(red ? '\nÉCHEC' : '\nRIEN À SIGNALER');
process.exit(red ? 1 : 0);
