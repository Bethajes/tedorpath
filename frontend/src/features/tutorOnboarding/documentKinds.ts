export const DOCUMENT_KINDS = [
  ['ACADEMIC_RECORD', 'Degree or academic record'],
  ['TRANSCRIPT', 'Transcript'],
  ['CERTIFICATE', 'Certificate'],
  ['IDENTIFICATION', 'Identification'],
  ['OTHER', 'Something else'],
] as const

export function documentKindLabel(kind: string) {
  return DOCUMENT_KINDS.find(([value]) => value === kind)?.[1] ?? kind
}
