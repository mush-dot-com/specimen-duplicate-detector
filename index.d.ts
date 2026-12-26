export interface SpecimenRecord {
  readonly id: string;
  readonly institutionCode?: string | null;
  readonly collectionCode?: string | null;
  readonly catalogNumber?: string | null;
  readonly externalID?: string | null;
  readonly [extra: string]: unknown;
}
export type DuplicateReason = 'EXACT_CATALOG_KEY' | 'EXTERNAL_ID_MATCH' | 'INSTITUTION_CONFLICT';
export interface DuplicatePair {
  ids: [string, string];
  reasons: DuplicateReason[];
  level: 'review';
}
export type IssueCode = 'INVALID_RECORD' | 'MISSING_ROW_ID' | 'MISSING_KEY_PART'
  | 'INVALID_FIELD_TYPE' | 'DUPLICATE_ROW_ID';
export interface RowIssue {
  row: number;
  column: number;
  field: 'id' | 'institutionCode' | 'collectionCode' | 'catalogNumber' | 'externalID';
  code: IssueCode;
}
export interface DuplicateResult { pairs: DuplicatePair[]; issues: RowIssue[]; }
export declare function findDuplicates(records: readonly SpecimenRecord[]): DuplicateResult;
