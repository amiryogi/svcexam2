import { describe, expect, it } from 'vitest';
import { examTitle } from './sheetHelpers.js';

const years = ['2083', '2026'];

describe('examTitle', () => {
  it('adds EXAMINATION unless the name already says it', () => {
    expect(examTitle('First Term')).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('Send-up Exam')).toBe('SEND-UP EXAM');
    expect(examTitle('Final Examination ')).toBe('FINAL EXAMINATION');
    expect(examTitle('Examiner Review')).toBe('EXAMINER REVIEW EXAMINATION');
  });

  it('drops the exam year from the name, since the sheets print it after the title', () => {
    expect(examTitle('First Term 2083', years)).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('2083 First Term Exam', years)).toBe('FIRST TERM EXAM');
    expect(examTitle('First Term - 2083 B.S.', years)).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('Send-up (2026 AD)', years)).toBe('SEND-UP EXAMINATION');
    expect(examTitle('First Term 2083BS', years)).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('First Term 2083B.S.', years)).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('First Term (2083 B.S. / 2026 A.D.)', years)).toBe('FIRST TERM EXAMINATION');
  });

  it('keeps other numbers, other years and year ranges', () => {
    expect(examTitle('Grade 12 Final 20834', years)).toBe('GRADE 12 FINAL 20834 EXAMINATION');
    expect(examTitle('First Term 2082', years)).toBe('FIRST TERM 2082 EXAMINATION');
    expect(examTitle('Grade 12 - 2083', years)).toBe('GRADE 12 EXAMINATION');
    expect(examTitle('First Term 2082/83', ['2082', '2025'])).toBe('FIRST TERM 2082/83 EXAMINATION');
    expect(examTitle('First Term 2083-84', years)).toBe('FIRST TERM 2083-84 EXAMINATION');
    expect(examTitle('First Term 2083/2084', years)).toBe('FIRST TERM 2083/2084 EXAMINATION');
    expect(examTitle('First Term 2082-2083', years)).toBe('FIRST TERM 2082-2083 EXAMINATION');
  });

  it('removes the separators and brackets that went with the year', () => {
    expect(examTitle('First Term - 2083 Exam', years)).toBe('FIRST TERM EXAM');
    expect(examTitle('Supplementary - 2083 - Science', years)).toBe('SUPPLEMENTARY - SCIENCE EXAMINATION');
    expect(examTitle('First Term: 2083', years)).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('First Term [2083]', years)).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('First Term, 2083 Examination', years)).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('First Term — 2083', years)).toBe('FIRST TERM EXAMINATION');
    expect(examTitle('First Term (2083) - Science', years)).toBe('FIRST TERM SCIENCE EXAMINATION');
  });

  it('prints just EXAMINATION when the name is only the year', () => {
    expect(examTitle('2083', years)).toBe('EXAMINATION');
    expect(examTitle('2083 B.S.', years)).toBe('EXAMINATION');
  });
});
