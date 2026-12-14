/** Official school branding for report cards and site chrome. */
export const SCHOOL_BRAND = {
  name: 'HABSAN ACHIEVERS ACADEMY GAJIRI',
  shortName: 'HABSAN ACHIEVERS ACADEMY',
  address: 'Gajiri Tafa Local Govt, Niger State',
  phones: ['09023837175', '08036527117', '09052498332'],
  motto: 'Knowledge, Discipline & Excellence',
  /** Original school logo image uploaded to public/ */
  logoPath: '/IMG-20261122-WA0033.jpg',
  /** Use the original image for print/PDF branding as well. */
  logoPrintPath: '/IMG-20261122-WA0033.jpg',
  reportTitle: 'END OF TERM RESULT',
  brandGreen: '#0B4D2C',
} as const;

export function schoolPhoneLine(): string {
  return SCHOOL_BRAND.phones.join(', ');
}

/**
 * Name of the report card banner for a term.
 * First Term = new term, Second Term = mid term, Third Term = end of term.
 */
export function reportTitleForTerm(term: string | null | undefined): string {
  const value = String(term ?? '').toLowerCase();
  if (/\b(first|1st)\b/.test(value) || /\bterm\s*1\b/.test(value)) return 'NEW TERM RESULT';
  if (/\b(second|2nd)\b/.test(value) || /\bterm\s*2\b/.test(value)) return 'MID TERM RESULT';
  if (/\b(third|3rd)\b/.test(value) || /\bterm\s*3\b/.test(value)) return 'END OF TERM RESULT';
  return SCHOOL_BRAND.reportTitle;
}
