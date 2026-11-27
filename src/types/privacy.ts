export type PIICategory =
  | 'EMAIL'
  | 'PHONE'
  | 'IPV4'
  | 'PAN'
  | 'AADHAAR'
  | 'CREDIT_CARD';

export type RedactionMode =
  | 'FULL_MASK'
  | 'PARTIAL_MASK'
  | 'PSEUDONYMIZATION';

export type InputFileFormat = 'text' | 'txt' | 'csv';

export type TechnicalFormat = 'TXT' | 'CSV' | 'PASTED_TEXT' | 'UNSUPPORTED';

export type DocumentCategory =
  | 'RESUME_CV'
  | 'CUSTOMER_SUPPORT_TICKET'
  | 'SYSTEM_LOG'
  | 'CLINICAL_NOTES'
  | 'CSV_DATASET'
  | 'GENERAL_TEXT'
  | 'UNKNOWN';

export type ClassificationConfidence = 'High' | 'Medium' | 'Low';

export type IdentificationStatus =
  | 'NOT_SCANNED'
  | 'SCANNING'
  | 'COMPLETED'
  | 'ERROR';

export type DocumentStatus =
  | 'EMPTY'
  | 'SCANNING'
  | 'PII_FOUND'
  | 'CLEAN';

export type AppSection = 'sanitizer' | 'document' | 'audit';

export interface ValidationResult {
  isValid: boolean;
  stage: 'PATTERN_MATCHED' | 'FORMAT_VALIDATED' | 'CHECKSUM_VALIDATED';
  method: string;
  statusLabel: string;
  disclaimer: string;
}

export interface DetectedEntity {
  id: string;
  type: PIICategory;
  value: string;
  normalizedValue: string;
  startIndex: number;
  endIndex: number;
  validation: ValidationResult;
  status: 'VALIDATED';
}

export type CategoryCounts = Record<PIICategory, number>;

export interface ValidationSummary {
  totalCandidatesChecked: number;
  validCount: number;
  rejectedCount: number;
  luhnPassed: number;
  luhnRejected: number;
  ipv4Passed: number;
  ipv4Rejected: number;
  rejectedByCategory: Partial<Record<PIICategory, number>>;
  notes: string[];
}

export interface DetectionResult {
  entities: DetectedEntity[];
  entityCounts: CategoryCounts;
  uniqueEntityCounts: CategoryCounts;
  totalEntities: number;
  totalUniqueEntities: number;
  validationSummary: ValidationSummary;
}

export type PseudonymMapping = Record<PIICategory, Record<string, string>>;

export interface RedactedSegment {
  id: string;
  entityId: string;
  type: PIICategory;
  originalStart: number;
  originalEnd: number;
  sanitizedStart: number;
  sanitizedEnd: number;
  replacement: string;
  validation: ValidationResult;
}

export interface RedactionResult {
  sanitizedText: string;
  segments: RedactedSegment[];
  pseudonymMapping: PseudonymMapping;
  mode: RedactionMode;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  isoTimestamp: string;
  eventType:
    | 'INPUT'
    | 'SCAN'
    | 'VALIDATION'
    | 'MODE'
    | 'SANITIZE'
    | 'EXPORT'
    | 'WARNING'
    | 'ERROR'
    | 'SESSION';
  message: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface PromptLogEntry {
  id: string;
  timestamp: string;
  isoTimestamp: string;
  event: string;
  status: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  category:
    | 'INPUT'
    | 'IDENTIFICATION'
    | 'DETECTION'
    | 'VALIDATION'
    | 'REDACTION'
    | 'EXPORT'
    | 'SYSTEM';
  description: string;
  count?: number;
}

export interface CsvColumnAnalysis {
  columnIndex: number;
  headerName: string;
  normalizedHeader: string;
  suspectedCategory: PIICategory | null;
  detectedCategories: PIICategory[];
  detectedEntityCount: number;
  nonEmptyCellCount: number;
}

export interface DocumentIdentificationResult {
  technicalFormat: TechnicalFormat;
  category: DocumentCategory;
  confidence: ClassificationConfidence;
  reasons: string[];
  characterCount: number;
  lineCount: number;
  csvColumns: CsvColumnAnalysis[];
  identifiedAt: string;
}

export interface SelectedFileMeta {
  name: string;
  sizeBytes: number;
  format: 'txt' | 'csv';
  mimeType?: string;
}

export interface PendingLargeFile {
  file: File;
  name: string;
  sizeBytes: number;
  format: 'txt' | 'csv';
}

export interface AppSettings {
  defaultRedactionMode: RedactionMode;
  showDiffHighlights: boolean;
  enableLargeFileWarning: boolean;
  reducedMotionMode: 'system' | 'always' | 'off';
  maskSensitiveCsvColumns: boolean;
}

export const PII_CATEGORIES: readonly PIICategory[] = [
  'EMAIL',
  'PHONE',
  'IPV4',
  'PAN',
  'AADHAAR',
  'CREDIT_CARD',
] as const;

export const CATEGORY_LABELS: Record<PIICategory, string> = {
  EMAIL: 'Email',
  PHONE: 'Phone',
  IPV4: 'IPv4 Address',
  PAN: 'PAN',
  AADHAAR: 'Aadhaar-Like',
  CREDIT_CARD: 'Credit Card',
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  RESUME_CV: 'Resume / CV',
  CUSTOMER_SUPPORT_TICKET: 'Customer Support Ticket',
  SYSTEM_LOG: 'System / Application Log',
  CLINICAL_NOTES: 'Clinical / Medical Notes',
  CSV_DATASET: 'CSV Dataset',
  GENERAL_TEXT: 'General Text Document',
  UNKNOWN: 'Unknown Document',
};

export const DOCUMENT_CATEGORIES: readonly DocumentCategory[] = [
  'RESUME_CV',
  'CUSTOMER_SUPPORT_TICKET',
  'SYSTEM_LOG',
  'CLINICAL_NOTES',
  'CSV_DATASET',
  'GENERAL_TEXT',
  'UNKNOWN',
] as const;

export const PSEUDONYM_PREFIXES: Record<PIICategory, string> = {
  EMAIL: 'USER',
  PHONE: 'PHONE',
  PAN: 'PAN',
  AADHAAR: 'AADHAAR',
  CREDIT_CARD: 'CARD',
  IPV4: 'IP',
};
