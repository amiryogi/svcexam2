import { describe, expect, it } from 'vitest';
import type { SchoolInfo } from '@svi/shared';
import { admitCardsHtml, type AdmitCardStudent } from './admitCard.js';

const school: SchoolInfo = {
  name: 'Test School',
  address: 'Kathmandu',
  phone: null,
  email: null,
  website: null,
  nebSchoolCode: null,
  preparedByName: null,
  checkedByName: null,
  principalName: 'Ram Sharma',
  principalTitle: 'Principal',
  gradesheetNote: null,
  hasLogo: false,
  hasWebLogo: false,
};
const exam = { name: 'First Term', examYearBs: '2083', examYearAd: '2026' };
const student = (i: number, over: Partial<AdmitCardStudent> = {}): AdmitCardStudent => ({
  enrollmentId: i,
  fullName: `Student ${i}`,
  gradeRoman: 'XI',
  stream: 'Science',
  section: 'A',
  rollNo: i,
  symbolNo: `S${i}`,
  ...over,
});
const cards = (n: number) => Array.from({ length: n }, (_, i) => student(i + 1));
const count = (s: string, needle: string) => s.split(needle).length - 1;

describe('exam line', () => {
  // examTitle's rules are tested in sheetHelpers.test.ts.
  it('prints the year once when the exam name already has it', () => {
    const page = admitCardsHtml(cards(1), school, { ...exam, name: 'First Term 2083' }, null, 't');
    expect(page).toContain('FIRST TERM EXAMINATION 2083 B.S. (2026 A.D.)');
    expect(page).not.toContain('2083 EXAMINATION');
  });
});

describe('admitCardsHtml', () => {
  it('puts eight cards on a page', () => {
    const page = admitCardsHtml(cards(9), school, exam, null, 'cards');
    expect(count(page, '<section class="page">')).toBe(2);
    expect(count(page, 'class="card"')).toBe(9);
    expect(page).toContain('FIRST TERM EXAMINATION 2083 B.S. (2026 A.D.)');
    expect(page).toContain('Ram Sharma');
  });

  it('prints the school logo at the top left of every card, and no image without one', () => {
    const logo = 'data:image/png;base64,AAAA';
    const page = admitCardsHtml(cards(3), school, exam, logo, 't');
    expect(count(page, `<div class="logo"><img src="${logo}"`)).toBe(3);
    expect(admitCardsHtml(cards(3), school, exam, null, 't')).not.toContain('<img');
  });

  it('escapes student and school text', () => {
    const page = admitCardsHtml([student(1, { fullName: '<img src=x onerror=alert(1)>' })], { ...school, name: 'A & B' }, exam, null, 't');
    expect(page).not.toContain('<IMG SRC=X');
    expect(page).toContain('&lt;IMG SRC=X ONERROR=ALERT(1)&gt;');
    expect(page).toContain('A &amp; B');
  });

  it('leaves missing roll and symbol numbers blank to fill in by hand', () => {
    const page = admitCardsHtml([student(1, { rollNo: null, symbolNo: null })], school, exam, null, 't');
    expect(page).toContain('Roll No.<span class="v"></span>');
    expect(page).toContain('Symbol No.<span class="v"></span>');
  });
});
