/*
 * Bingo-Kartengenerierung (reine Logik, ohne DOM).
 * Funktioniert im Browser (window.Bingo) und in Node (module.exports).
 */
(function (root) {
  'use strict';

  const LIMITS = { minSize: 3, maxSize: 7, maxCount: 2000, maxNumber: 9999 };

  /** Kryptographisch guter Zufall 0..n-1 (ohne Modulo-Verzerrung). */
  function randInt(n) {
    const c = root.crypto;
    if (c && c.getRandomValues) {
      const buf = new Uint32Array(1);
      const limit = Math.floor(0x100000000 / n) * n;
      let x;
      do { c.getRandomValues(buf); x = buf[0]; } while (x >= limit);
      return x % n;
    }
    return Math.floor(Math.random() * n);
  }

  /**
   * Teilt den Zahlenbereich gleichmäßig auf die Spalten auf.
   * 1–99 auf 5 Spalten → 1–20, 21–40, 41–60, 61–80, 81–99.
   */
  function columnRanges(min, max, cols) {
    const total = max - min + 1;
    const base = Math.floor(total / cols);
    const rest = total % cols;
    const ranges = [];
    let start = min;
    for (let i = 0; i < cols; i++) {
      const size = base + (i < rest ? 1 : 0);
      ranges.push({ from: start, to: start + size - 1, size });
      start += size;
    }
    return ranges;
  }

  function hasFreeCell(size, freeCenter) {
    return !!freeCenter && size % 2 === 1;
  }

  /** Wie viele Zahlen braucht Spalte i? */
  function neededInColumn(i, size, freeCenter) {
    const center = Math.floor(size / 2);
    return hasFreeCell(size, freeCenter) && i === center ? size - 1 : size;
  }

  function binom(n, k) {
    if (k < 0 || k > n) return 0;
    k = Math.min(k, n - k);
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return Math.round(r);
  }

  /** Anzahl theoretisch möglicher, unterschiedlicher Karten. */
  function possibleCards(s) {
    const ranges = columnRanges(s.min, s.max, s.size);
    return ranges.reduce((p, r, i) => p * binom(r.size, neededInColumn(i, s.size, s.freeCenter)), 1);
  }

  /** Liefert eine Fehlermeldung (String) oder null. */
  function validate(s) {
    const isInt = (v) => Number.isInteger(v);
    if (![s.min, s.max, s.size, s.count].every(isInt)) return 'Bitte nur ganze Zahlen eingeben.';
    if (s.min < 0 || s.max > LIMITS.maxNumber) return `Zahlen müssen zwischen 0 und ${LIMITS.maxNumber} liegen.`;
    if (s.min >= s.max) return 'Die kleinste Zahl muss kleiner als die größte Zahl sein.';
    if (s.size < LIMITS.minSize || s.size > LIMITS.maxSize) return `Kartengröße muss zwischen ${LIMITS.minSize} und ${LIMITS.maxSize} liegen.`;
    if (s.count < 1 || s.count > LIMITS.maxCount) return `Anzahl der Karten muss zwischen 1 und ${LIMITS.maxCount} liegen.`;

    const ranges = columnRanges(s.min, s.max, s.size);
    for (let i = 0; i < ranges.length; i++) {
      const need = neededInColumn(i, s.size, s.freeCenter);
      if (ranges[i].size < need) {
        return `Der Zahlenbereich ist zu klein: Jede Spalte braucht ${s.size} Zahlen, ` +
          `der Bereich muss also mindestens ${s.size * s.size} Zahlen umfassen (z. B. 1–${s.size * s.size}).`;
      }
    }
    const possible = possibleCards(s);
    if (s.count > possible) {
      return `Mit diesen Einstellungen gibt es nur ${possible.toLocaleString('de-DE')} verschiedene Karten – ` +
        `bitte Zahlenbereich vergrößern oder weniger Karten wählen.`;
    }
    return null;
  }

  /** k verschiedene Zufallszahlen aus [from, to], aufsteigend sortiert. */
  function pickSorted(from, to, k) {
    const pool = [];
    for (let v = from; v <= to; v++) pool.push(v);
    for (let i = 0; i < k; i++) {
      const j = i + randInt(pool.length - i);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, k).sort((a, b) => a - b);
  }

  /**
   * Erzeugt eine Karte. Ergebnis: { cells: [zeile][spalte] = Zahl | null (FREI) }
   */
  function generateCard(s, ranges) {
    ranges = ranges || columnRanges(s.min, s.max, s.size);
    const center = Math.floor(s.size / 2);
    const free = hasFreeCell(s.size, s.freeCenter);
    const columns = ranges.map((r, i) => {
      const nums = pickSorted(r.from, r.to, neededInColumn(i, s.size, s.freeCenter));
      if (free && i === center) nums.splice(center, 0, null);
      return nums;
    });
    const cells = [];
    for (let row = 0; row < s.size; row++) cells.push(columns.map((col) => col[row]));
    return { cells, key: columns.map((c) => c.join(',')).join('|') };
  }

  /** Erzeugt s.count garantiert unterschiedliche Karten. */
  function generateCards(s) {
    const err = validate(s);
    if (err) throw new Error(err);
    const ranges = columnRanges(s.min, s.max, s.size);
    const seen = new Set();
    const cards = [];
    const maxAttempts = s.count * 500 + 100000;
    let attempts = 0;
    while (cards.length < s.count) {
      if (++attempts > maxAttempts) {
        throw new Error('Es konnten nicht genug unterschiedliche Karten erzeugt werden. Bitte den Zahlenbereich vergrößern.');
      }
      const card = generateCard(s, ranges);
      if (seen.has(card.key)) continue;
      seen.add(card.key);
      card.number = cards.length + 1;
      cards.push(card);
    }
    return cards;
  }

  const api = { LIMITS, columnRanges, possibleCards, validate, generateCard, generateCards, hasFreeCell };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Bingo = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
