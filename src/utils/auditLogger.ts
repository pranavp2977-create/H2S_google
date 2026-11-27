import {
  type AuditLogEntry,
  type CategoryCounts,
  type ClassificationConfidence,
  type CsvColumnAnalysis,
  type DocumentCategory,
  type InputFileFormat,
  type PromptLogEntry,
  type PseudonymMapping,
  type RedactionMode,
  type SelectedFileMeta,
  type TechnicalFormat,
  type ValidationSummary,
} from '../types/privacy';

let logCounter = 0;

export function formatLogTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function formatAuditFilenameTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `privacyguard_audit_${y}${m}${d}_${hh}${mm}${ss}.json`;
}

export function formatPromptLogFilename(
  ext: 'txt' | 'json',
  date: Date = new Date()
): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `privacyguard_prompt_log_${y}${m}${d}_${hh}${mm}${ss}.${ext}`;
}

export function createAuditEntry(
  eventType: AuditLogEntry['eventType'],
  message: string,
  metadata?: Record<string, string | number | boolean>
): AuditLogEntry {
  const now = new Date();
  logCounter += 1;
  return {
    id: `log_${now.getTime()}_${logCounter}`,
    timestamp: formatLogTime(now),
    isoTimestamp: now.toISOString(),
    eventType,
    message,
    metadata,
  };
}

export function createPromptLogEntry(
  event: string,
  category: PromptLogEntry['category'],
  status: PromptLogEntry['status'],
  description: string,
  count?: number
): PromptLogEntry {
  const now = new Date();
  logCounter += 1;
  return {
    id: `plog_${now.getTime()}_${logCounter}`,
    timestamp: formatLogTime(now),
    isoTimestamp: now.toISOString(),
    event,
    status,
    category,
    description,
    ...(count !== undefined ? { count } : {}),
  };
}

export interface AuditReportPayload {
  reportVersion: string;
  generatedAt: string;
  processingEnvironment: 'CLIENT_SIDE_BROWSER_ONLY';
  processingStatus: string;
  filename: string | null;
  fileFormat: InputFileFormat;
  technicalFormat: TechnicalFormat;
  documentCategory: DocumentCategory;
  manualDocumentCategory: DocumentCategory | null;
  classificationConfidence: ClassificationConfidence;
  identificationReasons: string[];
  csvColumns: CsvColumnAnalysis[];
  selectedMode: RedactionMode;
  entityCounts: CategoryCounts;
  uniqueEntityCounts: CategoryCounts;
  totalEntities: number;
  totalUniqueEntities: number;
  validationSummary: ValidationSummary;
  processingHistory: AuditLogEntry[];
  promptLogHistory: PromptLogEntry[];
  warnings: string[];
  errors: string[];
  pseudonymizationMappingIncluded: boolean;
  pseudonymizationRiskNotice?: string;
  pseudonymMapping?: PseudonymMapping;
}

export function buildAuditReportPayload(params: {
  processingStatus: string;
  selectedFile: SelectedFileMeta | null;
  fileFormat: InputFileFormat;
  technicalFormat: TechnicalFormat;
  documentCategory: DocumentCategory;
  manualDocumentCategory: DocumentCategory | null;
  classificationConfidence: ClassificationConfidence;
  identificationReasons: string[];
  csvColumns: CsvColumnAnalysis[];
  redactionMode: RedactionMode;
  entityCounts: CategoryCounts;
  uniqueEntityCounts: CategoryCounts;
  totalEntities: number;
  totalUniqueEntities: number;
  validationSummary: ValidationSummary;
  processingLogs: AuditLogEntry[];
  promptLogs: PromptLogEntry[];
  warningMessage: string | null;
  errorMessage: string | null;
  includePseudonymMapping: boolean;
  pseudonymMapping: PseudonymMapping;
}): AuditReportPayload {
  const warnings: string[] = [];
  const errors: string[] = [];

  if (params.warningMessage) {
    warnings.push(params.warningMessage);
  }
  for (const entry of params.processingLogs) {
    if (entry.eventType === 'WARNING') warnings.push(entry.message);
    if (entry.eventType === 'ERROR') errors.push(entry.message);
  }
  if (params.errorMessage && !errors.includes(params.errorMessage)) {
    errors.push(params.errorMessage);
  }

  const payload: AuditReportPayload = {
    reportVersion: '1.1.0',
    generatedAt: new Date().toISOString(),
    processingEnvironment: 'CLIENT_SIDE_BROWSER_ONLY',
    processingStatus: params.processingStatus,
    filename: params.selectedFile?.name ?? null,
    fileFormat: params.fileFormat,
    technicalFormat: params.technicalFormat,
    documentCategory: params.manualDocumentCategory ?? params.documentCategory,
    manualDocumentCategory: params.manualDocumentCategory,
    classificationConfidence: params.classificationConfidence,
    identificationReasons: [...params.identificationReasons],
    csvColumns: [...params.csvColumns],
    selectedMode: params.redactionMode,
    entityCounts: { ...params.entityCounts },
    uniqueEntityCounts: { ...params.uniqueEntityCounts },
    totalEntities: params.totalEntities,
    totalUniqueEntities: params.totalUniqueEntities,
    validationSummary: { ...params.validationSummary },
    processingHistory: [...params.processingLogs],
    promptLogHistory: [...params.promptLogs],
    warnings,
    errors,
    pseudonymizationMappingIncluded: params.includePseudonymMapping,
  };

  if (params.includePseudonymMapping) {
    payload.pseudonymizationRiskNotice =
      'SENSITIVE RE-IDENTIFICATION RISK: This export includes original-to-placeholder mappings. Pseudonymized data is not anonymous when combined with this lookup table.';
    payload.pseudonymMapping = params.pseudonymMapping;
  }

  return payload;
}
