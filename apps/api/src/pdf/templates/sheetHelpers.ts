/** Helpers shared by the official A4 grade sheet and the A5 terminal result sheets. */

/** 'YYYY-MM-DD' -> 'M/D/YYYY' as printed on the school's grade sheet. */
export function slashDate(iso: string | null): string {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${Number(m[2])}/${Number(m[3])}/${m[1]}` : '';
}

/** 2.4 / 4 / 3.6 – numbers without trailing zeros, like the official sheet. */
export const gp = (v: number | null) => (v === null ? '' : String(Number(v.toFixed(2))));

export const typeLabel = { TH: 'Th', IN: 'In' } as const;

// A year in an exam name: 4 digits, then an optional B.S./A.D. suffix ("2083", "2083 B.S.",
// "2083BS"), or nothing that continues the word. A range ("2082/83", "2083-84", "2083 B.S. / 2026
// A.D.") is matched as a whole, so it is removed only when every year in it is the exam's own.
const SUFFIX = String.raw`\s*(?:B\.?\s?S|A\.?\s?D)\b\.?`;
const YEAR_RUN = new RegExp(
  String.raw`(?<!\w)\d{4}(?:${SUFFIX}|(?!\w))(?:\s*[/–-]\s*(?:\d{4}|\d{2})(?:${SUFFIX}|(?!\w)))*`,
  'g',
);
// Separators that go with a removed year: "First Term - 2083", "First Term, 2083 Exam".
const SEPS = String.raw`[\s,:;/–—-]*`;
const HOLE = '\u0000';

/**
 * The exam's name as printed before "… <year> B.S. (<year> A.D.)": "First Term" -> "FIRST TERM
 * EXAMINATION"; names that already say exam/examination keep their wording. The `years` (the exam's
 * B.S. and A.D. year) are removed from the name with the separators and brackets around them, because
 * the sheets print them after it: "First Term 2083" would otherwise read "FIRST TERM 2083 EXAMINATION
 * 2083 B.S.". Other numbers and year ranges ("2082/83") stay.
 */
export function examTitle(name: string, years: string[] = []): string {
  const ys = years.filter((y) => /^\d+$/.test(y));
  let upper = name
    .toUpperCase()
    .replace(YEAR_RUN, (m) => ((m.match(/\d+/g) ?? []).every((d) => ys.includes(d)) ? HOLE : m));
  // Drop the separators next to each hole (one is kept when both sides had one: "A - 2083 - B" ->
  // "A - B") and brackets left holding only a hole, until nothing changes.
  for (let prev = ''; prev !== upper; ) {
    prev = upper;
    upper = upper
      .replace(new RegExp(`(${SEPS})${HOLE}+(${SEPS})`, 'g'), (_, a: string, b: string) =>
        a.trim() && b.trim() ? `${a.trimEnd()} ` : HOLE,
      )
      .replace(new RegExp(`[(\\[{]${HOLE}[)\\]}]`, 'g'), HOLE);
  }
  upper = upper
    .replaceAll(HOLE, ' ')
    .replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,:;/–—-]+|[\s,:;/–—-]+$/g, '');
  if (!upper) return 'EXAMINATION';
  return /\bEXAM(INATION)?S?\b/.test(upper) ? upper : `${upper} EXAMINATION`;
}

/**
 * Font size that fits `len` characters where `fitLen` characters fit at `basePt` (shrinking in
 * half points, never below `minPt`). Text that still doesn't fit wraps or is clipped by its box.
 */
export function fitPt(len: number, fitLen: number, basePt: number, minPt: number): number {
  if (len <= fitLen) return basePt;
  return Math.max(minPt, Math.floor(((basePt * fitLen) / len) * 2) / 2);
}
