/**
 * Masquer ce qui n'est pas du code : commentaires, chaînes, expressions
 * régulières — en gardant la LONGUEUR et les retours à la ligne.
 *
 * Pourquoi un automate et pas des expressions régulières empilées.
 *
 * 01/09/2026. Le contrôle des identifiants annonçait « 0 identifiant
 * français » sur coliges. Il en manquait, et pas parce que sa liste de mots
 * était courte : il ne LISAIT pas les fichiers en entier.
 *
 * Son masquage retirait les chaînes simples avec `/'(?:[^'\\]|\\.)*'/`. Or une
 * apostrophe française DROITE au milieu d'un gabarit — « l'écran » — ouvre une
 * chaîne qui se referme sur le guillemet suivant, vingt lignes plus bas. Tout
 * le code entre les deux disparaît. Sur check-carried-balance.mjs, la coupure
 * effaçait `const avecReport` et `const sansReport`, deux identifiants
 * français que le contrôle rendait donc VERTS.
 *
 * C'est exactement le défaut qui a fait jeter les quatre outils de renommage
 * automatique le 31/08. Un automate ne s'y trompe pas : à l'intérieur d'un
 * gabarit, une apostrophe est un caractère comme un autre.
 *
 * On remplace par des espaces plutôt que de supprimer : les numéros de ligne
 * et les colonnes restent justes, ce qui rend les messages utilisables.
 */

/** Le token qui précède décide si `/` ouvre une expression régulière ou divise. */
function canDivide(lastCode) {
  return /[\w$)\]]/.test(lastCode);
}

export function maskCode(source, { php = false } = {}) {
  const out = [];
  let i = 0;
  // Le dernier caractère de CODE réellement écrit — reconstruire la sortie à
  // chaque test coûterait un temps quadratique sur six cents fichiers.
  let lastCode = '';
  const n = source.length;
  const blank = (c) => (c === '\n' ? '\n' : ' ');

  while (i < n) {
    const c = source[i];
    const next = source[i + 1];

    // Commentaire de bloc
    if (c === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      for (let k = i; k < stop; k++) out.push(blank(source[k]));
      i = stop;
      continue;
    }

    // Commentaire de ligne — `//` et, en PHP, `#`
    if ((c === '/' && next === '/') || (php && c === '#')) {
      while (i < n && source[i] !== '\n') { out.push(' '); i++ }
      continue;
    }

    // Chaînes : une fois DANS l'une, les autres guillemets sont des caractères.
    if (c === "'" || c === '"' || c === '`') {
      const quote = c;
      out.push(' ');
      i++;
      while (i < n) {
        if (source[i] === '\\') { out.push(' ', ' '); i += 2; continue }
        if (source[i] === quote) { out.push(' '); i++; break }
        out.push(blank(source[i]));
        i++;
      }
      continue;
    }

    // Expression régulière — son `'` ou `"` n'ouvre rien.
    if (c === '/' && ! canDivide(lastCode)) {
      let k = i + 1;
      let closed = false;
      while (k < n && source[k] !== '\n') {
        if (source[k] === '\\') { k += 2; continue }
        if (source[k] === '[') { while (k < n && source[k] !== ']' && source[k] !== '\n') k++ }
        if (source[k] === '/') { closed = true; break }
        k++;
      }
      if (closed) {
        while (k + 1 < n && /[a-z]/.test(source[k + 1])) k++;
        for (let j = i; j <= k; j++) out.push(blank(source[j]));
        i = k + 1;
        continue;
      }
    }

    out.push(c);
    if (! /\s/.test(c)) lastCode = c;
    i++;
  }

  return out.join('');
}
