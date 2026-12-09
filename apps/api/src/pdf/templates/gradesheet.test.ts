import { describe, expect, it } from 'vitest';
import type { GradeSheetData, ResultSheetLayout } from '@svi/shared';
import { DEFAULT_GRADESHEET_NOTE, fitPt, gradeSheetsHtml, noteFontPt, rowHeightMm, slashDate } from './gradesheet.js';

describe('exam line', () => {
  const data = (name: string, sheetLayout: ResultSheetLayout): GradeSheetData => ({
    school: {
      name: 'Test School', address: null, phone: null, email: null, website: null, nebSchoolCode: null,
      preparedByName: null, checkedByName: null, principalName: null, principalTitle: 'Principal',
      gradesheetNote: null, hasLogo: false, hasWebLogo: false,
    },
    exam: {
      id: 1, name, type: 'TERMINAL', grade: 11, gradeRoman: 'XI', academicYear: '2083',
      examYearBs: '2083', examYearAd: '2026', resultDateBs: null, issueDateBs: null, sheetLayout,
    },
    student: {
      studentId: 1, enrollmentId: 1, admissionNo: '1', fullName: 'Student', dobBs: null, dobAd: null,
      nebRegistrationNo: null, symbolNo: null, rollNo: 1, stream: 'Science', section: 'A',
    },
    result: {
      subjects: [{
        subjectId: 1, name: 'English', creditHour: 3, finalGradePoint: 4, finalGrade: 'A+', outcome: 'PASS', remarks: '',
        components: [{
          componentId: 1, type: 'TH', code: '0031', creditHour: 3, fullMark: 75, passPercent: 35, marks: 70,
          status: 'PRESENT', percent: 93.33, gradePoint: 4, grade: 'A+', outcome: 'PASS',
        }],
      }],
      totalCreditHour: 3, gpa: 4, gpaWithheld: false, outcome: 'PASS', ngSubjects: 0,
    },
    provisional: false,
    publishedAt: null,
  });

  it.each<ResultSheetLayout>(['OFFICIAL', 'A5_GRADES', 'A5_MARKS'])('names the exam once on %s sheets', (layout) => {
    const flat = (name: string) => gradeSheetsHtml([data(name, layout)], null).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(flat('First Term')).toContain('IN THE FIRST TERM EXAMINATION CONDUCTED IN 2083 B.S. (2026 A.D.)');
    expect(flat('First Term 2083')).toContain('IN THE FIRST TERM EXAMINATION CONDUCTED IN 2083 B.S. (2026 A.D.)');
    expect(flat('Send-up Exam')).toContain('IN THE SEND-UP EXAM CONDUCTED IN 2083 B.S.');
  });
});

describe('slashDate', () => {
  it('formats ISO dates like the official grade sheet (M/D/YYYY)', () => {
    expect(slashDate('2065-12-26')).toBe('12/26/2065');
    expect(slashDate('2009-04-08')).toBe('4/8/2009');
    expect(slashDate(null)).toBe('');
  });
});

describe('rowHeightMm', () => {
  it('uses the official 8.6 mm rows for up to 12 rows (six Th + In subjects)', () => {
    expect(rowHeightMm(12)).toBe(8.6);
    expect(rowHeightMm(6)).toBe(8.6);
  });
  it('shrinks rows so more subjects still end above the footer', () => {
    expect(rowHeightMm(14)).toBe(7.37);
    expect(14 * rowHeightMm(14)).toBeLessThanOrEqual(103.2);
    expect(16 * rowHeightMm(16)).toBeLessThanOrEqual(103.2);
  });
});

describe('fitPt', () => {
  it('keeps the base size when the text fits', () => {
    expect(fitPt(33, 33, 12, 6.5)).toBe(12);
  });
  it('shrinks in half points, never below the minimum', () => {
    expect(fitPt(44, 33, 12, 6.5)).toBe(9);
    expect(fitPt(200, 33, 12, 6.5)).toBe(6.5);
  });
});

describe('noteFontPt', () => {
  it('prints the standard note at the official 14pt', () => {
    expect(noteFontPt(DEFAULT_GRADESHEET_NOTE)).toBe(14);
  });
  it('shrinks a long custom note so it fits above the page bottom', () => {
    const long = Array.from({ length: 8 }, () => 'Internal assessment includes project work, practicals and presentations.').join('\n');
    const pt = noteFontPt(long);
    expect(pt).toBeLessThan(14);
    expect(pt).toBeGreaterThanOrEqual(6);
  });
});
