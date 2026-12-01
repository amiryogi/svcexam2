import type { SchoolInfo } from '@svi/shared';
import { html, raw, type SafeHtml } from '../html.js';
import { fitPt } from './sheetHelpers.js';

/*
 * Admit cards: eight per A4 portrait page (2 columns x 4 rows of 105 x 74.2 mm), with dashed cut
 * lines between them. Each card has a border inset 4 mm from the cut lines, which keeps it clear of
 * the printer's unprintable edge (@page margin 0, as on the other sheets).
 */
const COLS = 2;
const ROWS = 4;
const PER_PAGE = COLS * ROWS;
const CARD_W_MM = 105;
const CARD_H_MM = 74.2; // 4 x 74.2 = 296.8 mm: a hair under A4, so a page never spills onto the next
const LOGO_MM = 15; // the school logo, top left; an empty column of the same width keeps the name centred

export interface AdmitCardStudent {
  enrollmentId: number;
  fullName: string;
  gradeRoman: string;
  stream: string;
  section: string;
  rollNo: number | null;
  symbolNo: string | null;
}

export interface AdmitCardExam {
  name: string;
  examYearBs: string;
  examYearAd: string;
}

const css = raw(`
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: "Times New Roman", "Liberation Serif", Tinos, "Noto Serif", Times, serif; color: #000; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
.page { position: relative; width: 210mm; height: ${ROWS * CARD_H_MM}mm; overflow: hidden; break-after: page; display: grid; grid-template-columns: repeat(${COLS}, ${CARD_W_MM}mm); grid-template-rows: repeat(${ROWS}, ${CARD_H_MM}mm); }
.page:last-child { break-after: auto; }
.cut { position: absolute; border: 0 dashed #999; }
.cut.v { left: ${CARD_W_MM}mm; top: 0; bottom: 0; border-left-width: 0.2mm; }
.cut.h { left: 0; right: 0; border-top-width: 0.2mm; }
.slot { padding: 4mm; overflow: hidden; }
.card { height: 100%; display: flex; flex-direction: column; padding: 2.2mm 3mm 2mm; border: 0.4mm solid #000; border-radius: 2mm; overflow: hidden; }

.head { display: grid; grid-template-columns: ${LOGO_MM}mm 1fr ${LOGO_MM}mm; align-items: center; text-align: center; }
.logo { width: ${LOGO_MM}mm; height: ${LOGO_MM}mm; overflow: hidden; contain: paint; }
.logo img { display: block; width: 100%; height: 100%; object-fit: contain; }
.school { font-weight: bold; line-height: 1.1; }
.addr { font-size: 7.5pt; margin-top: 0.5mm; }
.title { align-self: center; margin-top: 1.5mm; padding: 0.5mm 4mm; border: 0.3mm solid #000; border-radius: 1mm; font-size: 9.5pt; font-weight: bold; letter-spacing: 0.5mm; }
.exam { margin-top: 1mm; text-align: center; font-weight: bold; white-space: nowrap; }

.fields { margin-top: 2mm; font-size: 9pt; }
.row { display: flex; align-items: baseline; gap: 2.5mm; height: 5.4mm; }
.f { display: flex; align-items: baseline; flex: 1; min-width: 0; white-space: nowrap; }
.f.fit { flex: 0 0 auto; }
.v { flex: 1; min-width: 8mm; margin-left: 1.2mm; padding-left: 0.8mm; border-bottom: 0.2mm dotted #000; font-weight: bold; overflow: hidden; }

.foot { margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; font-size: 7.5pt; }
.note { font-style: italic; }
.sign { text-align: center; line-height: 1.3; }
.sign .line { width: 30mm; border-top: 0.2mm dotted #000; margin: 0 auto 0.5mm; }
`);

/**
 * "First Term" -> "FIRST TERM EXAMINATION"; names that already say exam/examination keep their
 * wording. The `years` (the exam's B.S. and A.D. year) are removed from the name, because the card
 * prints them after it: "First Term 2083" would otherwise read "FIRST TERM 2083 EXAMINATION 2083 B.S.".
 */
export function examTitle(name: string, years: string[] = []): string {
  let upper = name.toUpperCase();
  for (const y of years.filter((y) => /^\d+$/.test(y))) {
    upper = upper.replace(new RegExp(`\\b${y}\\b(\\s*(B\\.?\\s?S|A\\.?\\s?D)\\b\\.?)?`, 'g'), ' ');
  }
  upper = upper
    .replace(/\(\s*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,–-]+|[\s,–-]+$/g, '');
  return /\bEXAM(INATION)?S?\b/.test(upper) ? upper : `${upper} EXAMINATION`;
}

function card(s: AdmitCardStudent, school: SchoolInfo, examLine: string, logo: string | null): SafeHtml {
  const field = (label: string, value: string | number | null, fit = false) =>
    html`<span class="f${fit ? ' fit' : ''}">${label}<span class="v">${value ?? ''}</span></span>`;
  return html`<div class="slot"><div class="card">
    <div class="head">
      <div>${logo ? html`<div class="logo"><img src="${logo}" alt=""></div>` : ''}</div>
      <div>
        <div class="school" style="font-size:${fitPt(school.name.length, 30, 12, 8)}pt">${school.name}</div>
        ${school.address ? html`<div class="addr">${school.address}</div>` : ''}
      </div>
      <div></div>
    </div>
    <div class="title">ADMIT CARD</div>
    <div class="exam" style="font-size:${fitPt(examLine.length, 48, 8.5, 6)}pt">${examLine}</div>
    <div class="fields">
      <div class="row">
        <span class="f">Name<span class="v" style="font-size:${fitPt(s.fullName.length, 30, 9, 6.5)}pt">${s.fullName.toUpperCase()}</span></span>
      </div>
      <div class="row">${field('Grade', s.gradeRoman)}${field('Section', s.section || null)}${field('Roll No.', s.rollNo)}</div>
      <div class="row">${field('Stream', s.stream)}${field('Symbol No.', s.symbolNo)}</div>
    </div>
    <div class="foot">
      <div class="note">Bring this card to every paper.</div>
      <div class="sign">
        <div class="line"></div>
        ${school.principalName ? html`<div style="font-size:${fitPt(school.principalName.length, 26, 7.5, 6)}pt">${school.principalName}</div>` : ''}
        <div>${school.principalTitle}</div>
      </div>
    </div>
  </div></div>`;
}

/** Admit cards for `students`, eight per A4 page in reading order (left to right, top to bottom). */
export function admitCardsHtml(
  students: AdmitCardStudent[],
  school: SchoolInfo,
  exam: AdmitCardExam,
  logo: string | null,
  title: string,
): string {
  const examLine = `${examTitle(exam.name, [exam.examYearBs, exam.examYearAd])} ${exam.examYearBs} B.S. (${exam.examYearAd} A.D.)`;
  const pages: AdmitCardStudent[][] = [];
  for (let i = 0; i < students.length; i += PER_PAGE) pages.push(students.slice(i, i + PER_PAGE));
  const cuts = raw(
    `<div class="cut v"></div>` +
      Array.from({ length: ROWS - 1 }, (_, i) => `<div class="cut h" style="top:${(i + 1) * CARD_H_MM}mm"></div>`).join(''),
  );
  return html`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head>
  <body>${pages.map(
    (page) => html`<section class="page">${page.map((s) => card(s, school, examLine, logo))}${cuts}</section>`,
  )}</body></html>`.value;
}
