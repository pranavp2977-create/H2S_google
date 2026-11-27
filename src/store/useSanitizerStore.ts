import { create } from 'zustand';
import {
  CATEGORY_LABELS,
  DOCUMENT_CATEGORY_LABELS,
  PII_CATEGORIES,
  type AppSection,
  type AppSettings,
  type AuditLogEntry,
  type CategoryCounts,
  type ClassificationConfidence,
  type CsvColumnAnalysis,
  type DetectedEntity,
  type DocumentCategory,
  type IdentificationStatus,
  type InputFileFormat,
  type PendingLargeFile,
  type PromptLogEntry,
  type PseudonymMapping,
  type RedactedSegment,
  type RedactionMode,
  type SelectedFileMeta,
  type TechnicalFormat,
  type ValidationSummary,
} from '../types/privacy';
import {
  buildAuditReportPayload,
  createAuditEntry,
  createPromptLogEntry,
  formatAuditFilenameTimestamp,
  formatPromptLogFilename,
} from '../utils/auditLogger';
import { CsvParseError, processCsvDocument } from '../utils/csvProcessor';
import { identifyDocumentContent } from '../utils/documentIdentifier';
import {
  downloadTextBlob,
  formatFileSize,
  LARGE_FILE_THRESHOLD_BYTES,
  readFileLocally,
  validateUploadFile,
} from '../utils/fileProcessor';
import { createEmptyCounts, detectPII } from '../utils/piiDetector';
import { createEmptyPseudonymMapping, redactText } from '../utils/redactionEngine';
import { NOISY_SAMPLE_TEXT } from '../utils/sampleData';

const EMPTY_VALIDATION_SUMMARY: ValidationSummary = {
  totalCandidatesChecked: 0,
  validCount: 0,
  rejectedCount: 0,
  luhnPassed: 0,
  luhnRejected: 0,
  ipv4Passed: 0,
  ipv4Rejected: 0,
  rejectedByCategory: {},
  notes: [],
};

const DEFAULT_SETTINGS: AppSettings = {
  defaultRedactionMode: 'FULL_MASK',
  showDiffHighlights: true,
  enableLargeFileWarning: true,
  reducedMotionMode: 'system',
  maskSensitiveCsvColumns: false,
};

const MODE_LABELS: Record<RedactionMode, string> = {
  FULL_MASK: 'Full Mask',
  PARTIAL_MASK: 'Partial Mask',
  PSEUDONYMIZATION: 'Consistent Pseudonymization',
};

let activeScanSeq = 0;

export interface SanitizerState {
  activeSection: AppSection;
  documentsProcessed: number;
  originalText: string;
  sanitizedText: string;
  entities: DetectedEntity[];
  redactedSegments: RedactedSegment[];
  entityCounts: CategoryCounts;
  uniqueEntityCounts: CategoryCounts;
  totalEntities: number;
  totalUniqueEntities: number;
  redactionMode: RedactionMode;
  pseudonymMapping: PseudonymMapping;
  processingLogs: AuditLogEntry[];
  promptLogs: PromptLogEntry[];
  selectedFile: SelectedFileMeta | null;
  pendingLargeFile: PendingLargeFile | null;
  fileFormat: InputFileFormat;
  documentFormat: TechnicalFormat;
  documentCategory: DocumentCategory;
  manualDocumentCategory: DocumentCategory | null;
  classificationConfidence: ClassificationConfidence;
  identificationReasons: string[];
  identificationStatus: IdentificationStatus;
  identificationTimestamp: string | null;
  csvColumns: CsvColumnAnalysis[];
  csvStats: { rowCount: number; columnCount: number } | null;
  isScanning: boolean;
  errorMessage: string | null;
  warningMessage: string | null;
  isDirty: boolean;
  scanTimestamp: string | null;
  validationSummary: ValidationSummary;
  clipboardFeedback: { type: 'success' | 'error'; message: string } | null;
  settings: AppSettings;

  setActiveSection: (section: AppSection) => void;
  setOriginalText: (text: string) => void;
  loadSample: () => void;
  identifyDocument: () => void;
  overrideDocumentCategory: (category: DocumentCategory | null) => void;
  setRedactionMode: (mode: RedactionMode) => void;
  scanDocument: () => void;
  sanitizeDocument: () => void;
  updateEntityCounts: (counts: CategoryCounts, uniqueCounts: CategoryCounts) => void;
  loadFile: (file: File) => Promise<void>;
  confirmLargeFile: () => Promise<void>;
  cancelLargeFile: () => void;
  clearDocument: () => void;
  resetSession: () => void;
  updateAuditLog: (
    eventType: AuditLogEntry['eventType'],
    message: string,
    metadata?: Record<string, string | number | boolean>
  ) => void;
  updatePromptLog: (
    event: string,
    category: PromptLogEntry['category'],
    status: PromptLogEntry['status'],
    description: string,
    count?: number
  ) => void;
  clearPromptLog: () => void;
  exportPromptLogTxt: () => string;
  exportPromptLogJson: () => string;
  exportSanitizedFile: (targetFormat?: 'txt' | 'csv') => string | null;
  copySanitizedText: () => Promise<boolean>;
  clearClipboardFeedback: () => void;
  exportAuditLog: (includeMappingConfirmed?: boolean) => string;
  updateSettings: (partial: Partial<AppSettings>) => void;
}

function getProcessingStatusLabel(state: {
  originalText: string;
  isScanning: boolean;
  totalEntities: number;
  errorMessage: string | null;
}): string {
  if (state.errorMessage) return 'ERROR';
  if (state.isScanning) return 'Scanning Document';
  if (!state.originalText.trim()) return 'No Data to Sanitize';
  if (state.totalEntities > 0) return 'Sensitive Information Detected';
  return 'Clean Document — No Supported PII Detected';
}

export const useSanitizerStore = create<SanitizerState>((set, get) => ({
  activeSection: 'sanitizer',
  documentsProcessed: 0,
  originalText: '',
  sanitizedText: '',
  entities: [],
  redactedSegments: [],
  entityCounts: createEmptyCounts(),
  uniqueEntityCounts: createEmptyCounts(),
  totalEntities: 0,
  totalUniqueEntities: 0,
  redactionMode: 'FULL_MASK',
  pseudonymMapping: createEmptyPseudonymMapping(),
  processingLogs: [
    createAuditEntry('SESSION', 'PrivacyGuard client-side engine initialized.'),
  ],
  promptLogs: [
    createPromptLogEntry(
      'Engine Initialized',
      'SYSTEM',
      'INFO',
      'Rule-based local PII detection and document intelligence engine ready.'
    ),
  ],
  selectedFile: null,
  pendingLargeFile: null,
  fileFormat: 'text',
  documentFormat: 'PASTED_TEXT',
  documentCategory: 'UNKNOWN',
  manualDocumentCategory: null,
  classificationConfidence: 'Low',
  identificationReasons: [],
  identificationStatus: 'NOT_SCANNED',
  identificationTimestamp: null,
  csvColumns: [],
  csvStats: null,
  isScanning: false,
  errorMessage: null,
  warningMessage: null,
  isDirty: false,
  scanTimestamp: null,
  validationSummary: { ...EMPTY_VALIDATION_SUMMARY },
  clipboardFeedback: null,
  settings: { ...DEFAULT_SETTINGS },

  setActiveSection: (section) => {
    set({ activeSection: section });
  },

  updateAuditLog: (eventType, message, metadata) => {
    const entry = createAuditEntry(eventType, message, metadata);
    set((state) => ({
      processingLogs: [...state.processingLogs, entry].slice(-250),
    }));
  },

  updatePromptLog: (event, category, status, description, count) => {
    const entry = createPromptLogEntry(event, category, status, description, count);
    set((state) => ({
      promptLogs: [...state.promptLogs, entry].slice(-250),
    }));
  },

  clearPromptLog: () => {
    set({
      promptLogs: [
        createPromptLogEntry(
          'Prompt Log Cleared',
          'SYSTEM',
          'INFO',
          'Prompt Log history cleared by user.'
        ),
      ],
    });
  },

  exportPromptLogTxt: () => {
    const logs = get().promptLogs;
    const text = logs
      .map(
        (l) =>
          `[${l.timestamp}] [${l.status}] [${l.category}] ${l.event}: ${l.description}${
            l.count !== undefined ? ` (count: ${l.count})` : ''
          }`
      )
      .join('\n');
    const filename = formatPromptLogFilename('txt');
    downloadTextBlob(text, filename, 'text/plain;charset=utf-8');
    get().updateAuditLog('EXPORT', `Prompt log exported as TXT (${filename}).`);
    return text;
  },

  exportPromptLogJson: () => {
    const logs = get().promptLogs;
    const json = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        processingEnvironment: 'CLIENT_SIDE_BROWSER_ONLY',
        entries: logs,
      },
      null,
      2
    );
    const filename = formatPromptLogFilename('json');
    downloadTextBlob(json, filename, 'application/json;charset=utf-8');
    get().updateAuditLog('EXPORT', `Prompt log exported as JSON (${filename}).`);
    return json;
  },

  clearClipboardFeedback: () => {
    set({ clipboardFeedback: null });
  },

  updateEntityCounts: (counts, uniqueCounts) => {
    const totalEntities = PII_CATEGORIES.reduce((s, c) => s + counts[c], 0);
    const totalUniqueEntities = PII_CATEGORIES.reduce((s, c) => s + uniqueCounts[c], 0);
    set({
      entityCounts: counts,
      uniqueEntityCounts: uniqueCounts,
      totalEntities,
      totalUniqueEntities,
    });
  },

  identifyDocument: () => {
    const { originalText, fileFormat, selectedFile } = get();
    if (!originalText.trim()) {
      set({
        documentFormat: 'PASTED_TEXT',
        documentCategory: 'UNKNOWN',
        classificationConfidence: 'Low',
        identificationReasons: ['No document text available to classify.'],
        identificationStatus: 'NOT_SCANNED',
        identificationTimestamp: null,
        csvColumns: [],
      });
      return;
    }

    set({ identificationStatus: 'SCANNING' });
    get().updatePromptLog(
      'Document Identification Started',
      'IDENTIFICATION',
      'INFO',
      'Analyzing technical format and structural document signals locally.'
    );

    const result = identifyDocumentContent({
      text: originalText,
      fileFormat,
      selectedFile,
    });

    set({
      documentFormat: result.technicalFormat,
      documentCategory: result.category,
      classificationConfidence: result.confidence,
      identificationReasons: result.reasons,
      identificationStatus: 'COMPLETED',
      identificationTimestamp: result.identifiedAt,
      csvColumns: result.csvColumns,
    });

    get().updateAuditLog(
      'SCAN',
      `Document identified as ${DOCUMENT_CATEGORY_LABELS[result.category]} (${result.technicalFormat}, ${result.confidence} confidence).`
    );
    get().updatePromptLog(
      'Document Identification Completed',
      'IDENTIFICATION',
      'SUCCESS',
      `Format: ${result.technicalFormat} | Category: ${DOCUMENT_CATEGORY_LABELS[result.category]} (${result.confidence} confidence).`
    );
  },

  overrideDocumentCategory: (category) => {
    set({ manualDocumentCategory: category });
    if (category) {
      const label = DOCUMENT_CATEGORY_LABELS[category];
      get().updateAuditLog('INPUT', `Document category manually overridden to ${label}.`);
      get().updatePromptLog(
        'Manual Category Override',
        'IDENTIFICATION',
        'INFO',
        `User set document category override to ${label}.`
      );
    } else {
      get().updateAuditLog('INPUT', 'Manual document category override cleared.');
      get().updatePromptLog(
        'Category Override Cleared',
        'IDENTIFICATION',
        'INFO',
        'Reverted to automatic document category classification.'
      );
    }
  },

  setOriginalText: (text: string) => {
    const wasEmpty = get().originalText.trim().length === 0;
    const isNowEmpty = text.length === 0;
    set({
      originalText: text,
      isDirty: !isNowEmpty,
      errorMessage: null,
      ...(isNowEmpty
        ? {
            warningMessage: null,
            pseudonymMapping: createEmptyPseudonymMapping(),
          }
        : {}),
      clipboardFeedback: null,
      selectedFile: null,
      fileFormat: 'text',
      manualDocumentCategory: null,
      csvStats: null,
      csvColumns: [],
    });

    if (wasEmpty && text.trim().length > 0) {
      set((s) => ({ documentsProcessed: s.documentsProcessed + 1 }));
      get().updatePromptLog(
        'Text Input Received',
        'INPUT',
        'INFO',
        `Text pasted or entered (${text.length} characters).`,
        text.length
      );
    }

    get().identifyDocument();
    get().scanDocument();
  },

  loadSample: () => {
    activeScanSeq += 1;
    set((s) => ({
      documentsProcessed: s.documentsProcessed + 1,
      originalText: NOISY_SAMPLE_TEXT,
      selectedFile: null,
      pendingLargeFile: null,
      fileFormat: 'text',
      manualDocumentCategory: null,
      csvStats: null,
      csvColumns: [],
      errorMessage: null,
      warningMessage: null,
      isDirty: true,
      clipboardFeedback: null,
      pseudonymMapping: createEmptyPseudonymMapping(),
    }));
    get().updateAuditLog('INPUT', 'Sample data loaded.');
    get().updatePromptLog(
      'Sample Data Loaded',
      'INPUT',
      'INFO',
      'Loaded synthetic multi-category Customer Support Record sample.'
    );
    get().identifyDocument();
    get().scanDocument();
  },

  setRedactionMode: (mode: RedactionMode) => {
    const current = get().redactionMode;
    if (current === mode) return;
    set({ redactionMode: mode, clipboardFeedback: null });
    get().updateAuditLog('MODE', `${MODE_LABELS[mode]} mode selected.`, { mode });
    get().updatePromptLog(
      'Redaction Mode Changed',
      'REDACTION',
      'INFO',
      `Switched redaction policy to ${MODE_LABELS[mode]}.`
    );
    get().sanitizeDocument();
  },

  scanDocument: () => {
    const seq = ++activeScanSeq;
    const { originalText, fileFormat, redactionMode, pseudonymMapping } = get();

    if (!originalText) {
      set({
        isScanning: false,
        sanitizedText: '',
        entities: [],
        redactedSegments: [],
        entityCounts: createEmptyCounts(),
        uniqueEntityCounts: createEmptyCounts(),
        totalEntities: 0,
        totalUniqueEntities: 0,
        csvStats: null,
        scanTimestamp: null,
        validationSummary: { ...EMPTY_VALIDATION_SUMMARY },
      });
      return;
    }

    set({ isScanning: true, errorMessage: null });

    const executePipeline = () => {
      if (seq !== activeScanSeq) return;

      const auditAdditions: AuditLogEntry[] = [
        createAuditEntry('SCAN', 'PII scanning started.'),
      ];
      const promptAdditions: PromptLogEntry[] = [
        createPromptLogEntry(
          'PII Scanning Started',
          'DETECTION',
          'INFO',
          `Scanning ${fileFormat.toUpperCase()} document locally across 6 PII categories.`
        ),
      ];

      try {
        if (fileFormat === 'csv') {
          const bundle = processCsvDocument(originalText, redactionMode, pseudonymMapping, {
            maskSensitiveColumns: get().settings.maskSensitiveCsvColumns,
          });
          if (seq !== activeScanSeq) return;

          for (const cat of PII_CATEGORIES) {
            const count = bundle.detection.entityCounts[cat];
            if (count > 0) {
              const label = CATEGORY_LABELS[cat];
              auditAdditions.push(
                createAuditEntry(
                  'SCAN',
                  `${count} ${label.toLowerCase()} occurrence(s) detected.`
                )
              );
              promptAdditions.push(
                createPromptLogEntry(
                  `${label} Detection Summary`,
                  'DETECTION',
                  'SUCCESS',
                  `${count} ${label} occurrence(s) detected across CSV cells.`,
                  count
                )
              );
            }
          }

          if (
            bundle.detection.validationSummary.luhnPassed > 0 ||
            bundle.detection.validationSummary.luhnRejected > 0
          ) {
            auditAdditions.push(
              createAuditEntry(
                'VALIDATION',
                `Luhn validation completed (${bundle.detection.validationSummary.luhnPassed} valid, ${bundle.detection.validationSummary.luhnRejected} rejected).`
              )
            );
            promptAdditions.push(
              createPromptLogEntry(
                'Credit Card Luhn Validation',
                'VALIDATION',
                'INFO',
                `Luhn check: ${bundle.detection.validationSummary.luhnPassed} passed, ${bundle.detection.validationSummary.luhnRejected} rejected.`
              )
            );
          }

          if (bundle.detection.validationSummary.ipv4Rejected > 0) {
            auditAdditions.push(
              createAuditEntry(
                'VALIDATION',
                `${bundle.detection.validationSummary.ipv4Rejected} malformed IPv4 candidate(s) rejected.`
              )
            );
            promptAdditions.push(
              createPromptLogEntry(
                'IPv4 Validation',
                'VALIDATION',
                'INFO',
                `${bundle.detection.validationSummary.ipv4Rejected} invalid IPv4 candidate(s) rejected.`
              )
            );
          }

          auditAdditions.push(
            createAuditEntry(
              'SANITIZE',
              `CSV sanitization completed (${bundle.rowCount} rows, ${bundle.columnCount} columns).`
            )
          );
          promptAdditions.push(
            createPromptLogEntry(
              'Sanitization Completed',
              'REDACTION',
              'SUCCESS',
              `CSV sanitized in ${MODE_LABELS[redactionMode]} mode (${bundle.detection.totalEntities} entities).`,
              bundle.detection.totalEntities
            )
          );

          set((state) => ({
            isScanning: false,
            entities: bundle.detection.entities,
            entityCounts: bundle.detection.entityCounts,
            uniqueEntityCounts: bundle.detection.uniqueEntityCounts,
            totalEntities: bundle.detection.totalEntities,
            totalUniqueEntities: bundle.detection.totalUniqueEntities,
            validationSummary: bundle.detection.validationSummary,
            sanitizedText: bundle.redaction.sanitizedText,
            redactedSegments: bundle.redaction.segments,
            pseudonymMapping: bundle.redaction.pseudonymMapping,
            csvStats: { rowCount: bundle.rowCount, columnCount: bundle.columnCount },
            scanTimestamp: new Date().toISOString(),
            processingLogs: [...state.processingLogs, ...auditAdditions].slice(-250),
            promptLogs: [...state.promptLogs, ...promptAdditions].slice(-250),
          }));
          return;
        }

        // Plain text or .txt pipeline
        const detection = detectPII(originalText);
        if (seq !== activeScanSeq) return;

        const redaction = redactText(
          originalText,
          detection.entities,
          redactionMode,
          pseudonymMapping
        );
        if (seq !== activeScanSeq) return;

        for (const cat of PII_CATEGORIES) {
          const count = detection.entityCounts[cat];
          if (count > 0) {
            const label = CATEGORY_LABELS[cat];
            auditAdditions.push(
              createAuditEntry(
                'SCAN',
                `${count} ${label.toLowerCase()} occurrence(s) detected.`
              )
            );
            promptAdditions.push(
              createPromptLogEntry(
                `${label} Detection Summary`,
                'DETECTION',
                'SUCCESS',
                `${count} ${label} occurrence(s) detected (${detection.uniqueEntityCounts[cat]} unique).`,
                count
              )
            );
          }
        }

        if (
          detection.validationSummary.luhnPassed > 0 ||
          detection.validationSummary.luhnRejected > 0
        ) {
          auditAdditions.push(
            createAuditEntry(
              'VALIDATION',
              `Luhn validation completed (${detection.validationSummary.luhnPassed} valid, ${detection.validationSummary.luhnRejected} rejected).`
            )
          );
          promptAdditions.push(
            createPromptLogEntry(
              'Credit Card Luhn Validation',
              'VALIDATION',
              'INFO',
              `Luhn check: ${detection.validationSummary.luhnPassed} passed, ${detection.validationSummary.luhnRejected} rejected.`
            )
          );
        }

        if (detection.validationSummary.ipv4Rejected > 0) {
          auditAdditions.push(
            createAuditEntry(
              'VALIDATION',
              `${detection.validationSummary.ipv4Rejected} invalid IPv4 candidate(s) rejected.`
            )
          );
          promptAdditions.push(
            createPromptLogEntry(
              'IPv4 Validation',
              'VALIDATION',
              'INFO',
              `${detection.validationSummary.ipv4Rejected} invalid IPv4 candidate(s) rejected.`
            )
          );
        }

        auditAdditions.push(
          createAuditEntry(
            'SANITIZE',
            `Sanitization completed in ${MODE_LABELS[redactionMode]} mode (${detection.totalEntities} entities processed).`
          )
        );
        promptAdditions.push(
          createPromptLogEntry(
            'PII Scanning & Sanitization Completed',
            'REDACTION',
            'SUCCESS',
            `Completed in ${MODE_LABELS[redactionMode]} mode (${detection.totalEntities} entities redacted).`,
            detection.totalEntities
          )
        );

        set((state) => ({
          isScanning: false,
          entities: detection.entities,
          entityCounts: detection.entityCounts,
          uniqueEntityCounts: detection.uniqueEntityCounts,
          totalEntities: detection.totalEntities,
          totalUniqueEntities: detection.totalUniqueEntities,
          validationSummary: detection.validationSummary,
          sanitizedText: redaction.sanitizedText,
          redactedSegments: redaction.segments,
          pseudonymMapping: redaction.pseudonymMapping,
          csvStats: null,
          scanTimestamp: new Date().toISOString(),
          processingLogs: [...state.processingLogs, ...auditAdditions].slice(-250),
          promptLogs: [...state.promptLogs, ...promptAdditions].slice(-250),
        }));
      } catch (err) {
        const message =
          err instanceof CsvParseError
            ? err.message
            : 'Unable to parse or sanitize the provided document safely.';
        set((state) => ({
          isScanning: false,
          identificationStatus: 'ERROR',
          errorMessage: message,
          sanitizedText: '',
          entities: [],
          redactedSegments: [],
          entityCounts: createEmptyCounts(),
          uniqueEntityCounts: createEmptyCounts(),
          totalEntities: 0,
          totalUniqueEntities: 0,
          processingLogs: [
            ...state.processingLogs,
            createAuditEntry('ERROR', message),
          ].slice(-250),
          promptLogs: [
            ...state.promptLogs,
            createPromptLogEntry('Processing Error', 'SYSTEM', 'ERROR', message),
          ].slice(-250),
        }));
      }
    };

    if (originalText.length > 150_000) {
      setTimeout(executePipeline, 0);
    } else {
      executePipeline();
    }
  },

  sanitizeDocument: () => {
    const { originalText, entities, redactionMode, pseudonymMapping, fileFormat } = get();
    if (!originalText) {
      set({ sanitizedText: '', redactedSegments: [] });
      return;
    }

    try {
      if (fileFormat === 'csv') {
        const bundle = processCsvDocument(originalText, redactionMode, pseudonymMapping, {
          maskSensitiveColumns: get().settings.maskSensitiveCsvColumns,
        });
        set((state) => ({
          sanitizedText: bundle.redaction.sanitizedText,
          redactedSegments: bundle.redaction.segments,
          pseudonymMapping: bundle.redaction.pseudonymMapping,
          processingLogs: [
            ...state.processingLogs,
            createAuditEntry(
              'SANITIZE',
              `CSV re-sanitized using ${MODE_LABELS[redactionMode]} mode.`
            ),
          ].slice(-250),
          promptLogs: [
            ...state.promptLogs,
            createPromptLogEntry(
              'Sanitization Regenerated',
              'REDACTION',
              'SUCCESS',
              `CSV output regenerated in ${MODE_LABELS[redactionMode]} mode.`
            ),
          ].slice(-250),
        }));
        return;
      }

      const redaction = redactText(originalText, entities, redactionMode, pseudonymMapping);
      set((state) => ({
        sanitizedText: redaction.sanitizedText,
        redactedSegments: redaction.segments,
        pseudonymMapping: redaction.pseudonymMapping,
        processingLogs: [
          ...state.processingLogs,
          createAuditEntry(
            'SANITIZE',
            `Output regenerated using ${MODE_LABELS[redactionMode]} mode.`
          ),
        ].slice(-250),
        promptLogs: [
          ...state.promptLogs,
          createPromptLogEntry(
            'Sanitization Regenerated',
            'REDACTION',
            'SUCCESS',
            `Output regenerated in ${MODE_LABELS[redactionMode]} mode.`
          ),
        ].slice(-250),
      }));
    } catch (err) {
      const message =
        err instanceof CsvParseError
          ? err.message
          : 'Failed to regenerate sanitized output.';
      set({ errorMessage: message });
      get().updateAuditLog('ERROR', message);
      get().updatePromptLog('Sanitization Error', 'REDACTION', 'ERROR', message);
    }
  },

  loadFile: async (file: File) => {
    const validation = validateUploadFile(file);
    if (!validation.valid || !validation.format) {
      const errorMsg = validation.error ?? 'Unsupported file selected.';
      set({
        errorMessage: errorMsg,
        warningMessage: null,
        pendingLargeFile: null,
        documentFormat: 'UNSUPPORTED',
        identificationStatus: 'ERROR',
      });
      get().updateAuditLog('ERROR', errorMsg);
      get().updatePromptLog('Unsupported File Rejected', 'INPUT', 'ERROR', errorMsg);
      return;
    }

    if (
      get().settings.enableLargeFileWarning &&
      file.size > LARGE_FILE_THRESHOLD_BYTES
    ) {
      const sizeStr = formatFileSize(file.size);
      const warning = `Large file selected (${sizeStr}, exceeds the recommended 5 MB threshold). Client-side scanning may take several seconds.`;
      set({
        pendingLargeFile: {
          file,
          name: file.name,
          sizeBytes: file.size,
          format: validation.format,
        },
        warningMessage: warning,
        errorMessage: null,
      });
      get().updateAuditLog(
        'WARNING',
        `Large file warning triggered (${validation.format.toUpperCase()}, ${sizeStr}).`
      );
      get().updatePromptLog(
        'Large File Warning',
        'INPUT',
        'WARNING',
        `File exceeds 5 MB threshold (${sizeStr}); awaiting user confirmation.`
      );
      return;
    }

    await loadValidatedFileIntoStore(file, validation.format, set, get);
  },

  confirmLargeFile: async () => {
    const pending = get().pendingLargeFile;
    if (!pending) return;
    set({ pendingLargeFile: null });
    await loadValidatedFileIntoStore(pending.file, pending.format, set, get);
  },

  cancelLargeFile: () => {
    const pending = get().pendingLargeFile;
    if (!pending) return;
    set({
      pendingLargeFile: null,
      warningMessage: null,
    });
    get().updateAuditLog('INPUT', 'Large file processing cancelled by user.');
    get().updatePromptLog(
      'Large File Cancelled',
      'INPUT',
      'INFO',
      'User cancelled large file processing.'
    );
  },

  clearDocument: () => {
    activeScanSeq += 1;
    set((state) => ({
      originalText: '',
      sanitizedText: '',
      entities: [],
      redactedSegments: [],
      entityCounts: createEmptyCounts(),
      uniqueEntityCounts: createEmptyCounts(),
      totalEntities: 0,
      totalUniqueEntities: 0,
      pseudonymMapping: createEmptyPseudonymMapping(),
      selectedFile: null,
      pendingLargeFile: null,
      fileFormat: 'text',
      documentFormat: 'PASTED_TEXT',
      documentCategory: 'UNKNOWN',
      manualDocumentCategory: null,
      classificationConfidence: 'Low',
      identificationReasons: [],
      identificationStatus: 'NOT_SCANNED',
      identificationTimestamp: null,
      csvColumns: [],
      csvStats: null,
      isScanning: false,
      errorMessage: null,
      warningMessage: null,
      isDirty: false,
      scanTimestamp: null,
      validationSummary: { ...EMPTY_VALIDATION_SUMMARY },
      clipboardFeedback: null,
      processingLogs: [
        ...state.processingLogs,
        createAuditEntry('SESSION', 'Document cleared and in-memory pseudonym mappings reset.'),
      ].slice(-250),
      promptLogs: [
        ...state.promptLogs,
        createPromptLogEntry(
          'Document Cleared',
          'SYSTEM',
          'INFO',
          'Cleared workspace input and reset in-memory pseudonym mappings.'
        ),
      ].slice(-250),
    }));
  },

  resetSession: () => {
    activeScanSeq += 1;
    const defaultMode = get().settings.defaultRedactionMode;
    set({
      documentsProcessed: 0,
      originalText: '',
      sanitizedText: '',
      entities: [],
      redactedSegments: [],
      entityCounts: createEmptyCounts(),
      uniqueEntityCounts: createEmptyCounts(),
      totalEntities: 0,
      totalUniqueEntities: 0,
      redactionMode: defaultMode,
      pseudonymMapping: createEmptyPseudonymMapping(),
      processingLogs: [
        createAuditEntry('SESSION', 'Session reset. All in-memory mappings cleared.'),
      ],
      promptLogs: [
        createPromptLogEntry(
          'Session Reset',
          'SYSTEM',
          'INFO',
          'Full workspace session reset; all in-memory mappings cleared.'
        ),
      ],
      selectedFile: null,
      pendingLargeFile: null,
      fileFormat: 'text',
      documentFormat: 'PASTED_TEXT',
      documentCategory: 'UNKNOWN',
      manualDocumentCategory: null,
      classificationConfidence: 'Low',
      identificationReasons: [],
      identificationStatus: 'NOT_SCANNED',
      identificationTimestamp: null,
      csvColumns: [],
      csvStats: null,
      isScanning: false,
      errorMessage: null,
      warningMessage: null,
      isDirty: false,
      scanTimestamp: null,
      validationSummary: { ...EMPTY_VALIDATION_SUMMARY },
      clipboardFeedback: null,
    });
  },

  exportSanitizedFile: (targetFormat) => {
    const { sanitizedText, fileFormat } = get();
    if (!sanitizedText) {
      const msg = 'No sanitized content available to export.';
      set({ errorMessage: msg });
      get().updateAuditLog('WARNING', msg);
      return null;
    }

    const format = targetFormat ?? (fileFormat === 'csv' ? 'csv' : 'txt');
    const filename = format === 'csv' ? 'sanitized_document.csv' : 'sanitized_document.txt';
    const mimeType =
      format === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';

    downloadTextBlob(sanitizedText, filename, mimeType);
    get().updateAuditLog('EXPORT', `Sanitized ${format.toUpperCase()} downloaded (${filename}).`);
    get().updatePromptLog(
      'File Export Completed',
      'EXPORT',
      'SUCCESS',
      `Downloaded ${filename} (${format.toUpperCase()}).`
    );
    return sanitizedText;
  },

  copySanitizedText: async () => {
    const { sanitizedText } = get();
    if (!sanitizedText) {
      set({
        clipboardFeedback: {
          type: 'error',
          message: 'Nothing to copy — load or enter a document first.',
        },
      });
      return false;
    }

    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== 'function'
      ) {
        throw new Error('Clipboard API is not available in this browser context.');
      }
      await navigator.clipboard.writeText(sanitizedText);
      set({
        clipboardFeedback: {
          type: 'success',
          message: 'Sanitized output copied to clipboard.',
        },
      });
      get().updateAuditLog('EXPORT', 'Sanitized output copied to clipboard.');
      get().updatePromptLog(
        'Clipboard Copy Completed',
        'EXPORT',
        'SUCCESS',
        'Sanitized output copied to system clipboard.'
      );
      return true;
    } catch {
      const errorMsg = 'Clipboard permission denied or unavailable in this environment.';
      set({
        clipboardFeedback: {
          type: 'error',
          message: errorMsg,
        },
      });
      get().updateAuditLog('ERROR', errorMsg);
      get().updatePromptLog('Clipboard Copy Failed', 'EXPORT', 'ERROR', errorMsg);
      return false;
    }
  },

  exportAuditLog: (includeMappingConfirmed = false) => {
    const state = get();
    const status = getProcessingStatusLabel(state);
    const payload = buildAuditReportPayload({
      processingStatus: status,
      selectedFile: state.selectedFile,
      fileFormat: state.fileFormat,
      technicalFormat: state.documentFormat,
      documentCategory: state.documentCategory,
      manualDocumentCategory: state.manualDocumentCategory,
      classificationConfidence: state.classificationConfidence,
      identificationReasons: state.identificationReasons,
      csvColumns: state.csvColumns,
      redactionMode: state.redactionMode,
      entityCounts: state.entityCounts,
      uniqueEntityCounts: state.uniqueEntityCounts,
      totalEntities: state.totalEntities,
      totalUniqueEntities: state.totalUniqueEntities,
      validationSummary: state.validationSummary,
      processingLogs: state.processingLogs,
      promptLogs: state.promptLogs,
      warningMessage: state.warningMessage,
      errorMessage: state.errorMessage,
      includePseudonymMapping: includeMappingConfirmed,
      pseudonymMapping: state.pseudonymMapping,
    });

    const jsonString = JSON.stringify(payload, null, 2);
    const filename = formatAuditFilenameTimestamp();
    downloadTextBlob(jsonString, filename, 'application/json;charset=utf-8');
    get().updateAuditLog(
      'EXPORT',
      `Audit report exported (${filename}, mapping included: ${includeMappingConfirmed ? 'yes' : 'no'}).`
    );
    get().updatePromptLog(
      'Audit Export Completed',
      'EXPORT',
      'SUCCESS',
      `Downloaded ${filename} (mapping included: ${includeMappingConfirmed ? 'yes' : 'no'}).`
    );
    return jsonString;
  },

  updateSettings: (partial) => {
    set((state) => {
      const next = { ...state.settings, ...partial };
      return {
        settings: next,
        ...(partial.defaultRedactionMode ? { redactionMode: partial.defaultRedactionMode } : {}),
      };
    });
    if (partial.defaultRedactionMode && get().originalText) {
      get().sanitizeDocument();
    }
    if (
      partial.maskSensitiveCsvColumns !== undefined &&
      get().fileFormat === 'csv' &&
      get().originalText
    ) {
      get().scanDocument();
    }
    get().updatePromptLog(
      'Settings Updated',
      'SYSTEM',
      'INFO',
      'Workspace behavior preferences updated in browser memory.'
    );
  },
}));

async function loadValidatedFileIntoStore(
  file: File,
  format: 'txt' | 'csv',
  set: (partial: Partial<SanitizerState> | ((s: SanitizerState) => Partial<SanitizerState>)) => void,
  get: () => SanitizerState
) {
  try {
    const content = await readFileLocally(file);
    const sizeLabel = formatFileSize(file.size);
    activeScanSeq += 1;

    set((state) => ({
      documentsProcessed: state.documentsProcessed + 1,
      originalText: content,
      selectedFile: {
        name: file.name,
        sizeBytes: file.size,
        format,
        mimeType: file.type || undefined,
      },
      fileFormat: format,
      manualDocumentCategory: null,
      errorMessage: null,
      warningMessage:
        file.size > LARGE_FILE_THRESHOLD_BYTES ? `Large file loaded (${sizeLabel}).` : null,
      isDirty: true,
      clipboardFeedback: null,
      pseudonymMapping: createEmptyPseudonymMapping(),
    }));

    get().updateAuditLog(
      'INPUT',
      `Local ${format.toUpperCase()} file loaded (${sizeLabel}).`,
      { format, sizeBytes: file.size }
    );
    get().updatePromptLog(
      `${format.toUpperCase()} File Uploaded`,
      'INPUT',
      'SUCCESS',
      `Loaded local ${format.toUpperCase()} document (${sizeLabel}) via FileReader.`
    );
    get().identifyDocument();
    get().scanDocument();
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Unable to read the selected file locally.';
    set({
      errorMessage: msg,
      isScanning: false,
      identificationStatus: 'ERROR',
    });
    get().updateAuditLog('ERROR', msg);
    get().updatePromptLog('File Load Error', 'INPUT', 'ERROR', msg);
  }
}
