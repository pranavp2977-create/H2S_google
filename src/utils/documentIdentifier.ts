import {
  type ClassificationConfidence,
  type CsvColumnAnalysis,
  type DocumentCategory,
  type DocumentIdentificationResult,
  type InputFileFormat,
  type PIICategory,
  type SelectedFileMeta,
  type TechnicalFormat,
} from '../types/privacy';
import { CsvParseError, parseCsv } from './csvProcessor';
import { detectPII } from './piiDetector';

interface SignalRule {
  pattern: RegExp;
  label: string;
  weight: number;
}

const RESUME_RULES: SignalRule[] = [
  { pattern: /\b(curriculum vitae|resume)\b/i, label: 'Resume / CV header', weight: 3 },
  { pattern: /\b(professional summary|career objective|profile summary)\b/i, label: 'Summary section heading', weight: 2 },
  { pattern: /\b(work experience|employment history|experience)\b/i, label: 'Work experience section', weight: 2 },
  { pattern: /\b(education|academic background|qualifications)\b/i, label: 'Education / qualifications section', weight: 2 },
  { pattern: /\b(technical skills|skills|core competencies)\b/i, label: 'Skills section', weight: 2 },
  { pattern: /\b(certifications|projects|achievements)\b/i, label: 'Projects / certifications section', weight: 1 },
  { pattern: /\b(contact details|linkedin|github)\b/i, label: 'Contact / portfolio heading', weight: 1 },
];

const SUPPORT_TICKET_RULES: SignalRule[] = [
  { pattern: /\b(ticket\s*id|ticket\s*#|case\s*id)\b/i, label: 'Ticket / case identifier label', weight: 3 },
  { pattern: /\b(customer support record|support request|support ticket|helpdesk)\b/i, label: 'Support ticket header', weight: 3 },
  { pattern: /\b(?:customer\s*id\b|customer:|requester:)/i, label: 'Customer / requester metadata', weight: 2 },
  { pattern: /\b(?:subject:|issue:|issue description:|complaint:)/i, label: 'Issue / subject field', weight: 2 },
  { pattern: /\b(?:priority:|severity:|status:|resolution status:)/i, label: 'Ticket priority / resolution field', weight: 2 },
  { pattern: /\b(cannot access|trouble logging|account locked|escalated)\b/i, label: 'Support issue narrative', weight: 1 },
];

const SYSTEM_LOG_RULES: SignalRule[] = [
  {
    pattern: /^\s*(?:\[?\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}|\w{3}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2})/m,
    label: 'Timestamped log line prefixes',
    weight: 3,
  },
  { pattern: /\b(INFO|ERROR|WARN|WARNING|DEBUG|FATAL|TRACE)\b/, label: 'Standard log severity levels', weight: 2 },
  { pattern: /\b(event\s*id|pid|tid|trace_id|request_id|correlation_id)\b/i, label: 'Process / event trace identifiers', weight: 2 },
  { pattern: /\b(exception|stack trace|at\s+[\w.$]+\(|status=\d{3}|http\/\d\.\d)\b/i, label: 'Application event / stack trace pattern', weight: 2 },
  { pattern: /\b\d{1,3}(?:\.\d{1,3}){3}\b/, label: 'Network IPv4 telemetry reference', weight: 1 },
];

const CLINICAL_RULES: SignalRule[] = [
  { pattern: /\b(clinical notes?|patient record|progress note|discharge summary)\b/i, label: 'Clinical record heading', weight: 3 },
  { pattern: /\b(patient\s*id|patient name|chief complaint|dob)\b/i, label: 'Patient chart metadata label', weight: 2 },
  { pattern: /\b(medical history|past medical history|allergies)\b/i, label: 'Medical history section', weight: 2 },
  { pattern: /\b(symptoms|clinical observations|physical exam|examination notes|vitals)\b/i, label: 'Symptoms / examination section', weight: 2 },
  { pattern: /\b(diagnosis|assessment|impression)\b/i, label: 'Diagnosis / assessment heading', weight: 2 },
  { pattern: /\b(treatment plan|medications?|prescription|dosage)\b/i, label: 'Treatment / medication heading', weight: 2 },
];

const HEADER_CATEGORY_HINTS: { category: PIICategory; regex: RegExp }[] = [
  { category: 'EMAIL', regex: /(email|e_mail|mail|contact_email)/ },
  { category: 'PHONE', regex: /(phone|mobile|tel|contact_number|cell|whatsapp)/ },
  { category: 'PAN', regex: /(^pan$|pan_no|pan_number|tax_id|permanent_account)/ },
  { category: 'AADHAAR', regex: /(aadhaar|aadhar|uidai|national_id)/ },
  { category: 'CREDIT_CARD', regex: /(card_number|credit_card|cc_num|card_no|payment_card)/ },
  { category: 'IPV4', regex: /(^ip$|ip_address|ipv4|client_ip|remote_addr|host_ip)/ },
];

function evaluateRules(text: string, rules: SignalRule[]): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  for (const rule of rules) {
    if (rule.pattern.test(text)) {
      score += rule.weight;
      reasons.push(rule.label);
    }
  }
  return { score, reasons };
}

export function normalizeCsvHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

export function inferCategoryFromHeader(normalizedHeader: string): PIICategory | null {
  for (const hint of HEADER_CATEGORY_HINTS) {
    if (hint.regex.test(normalizedHeader)) {
      return hint.category;
    }
  }
  return null;
}

/**
 * Analyzes CSV columns using normalized header hints plus actual cell-level PII inspection.
 */
export function analyzeCsvColumns(csvText: string): CsvColumnAnalysis[] {
  const parsed = parseCsv(csvText);
  if (parsed.rows.length === 0) return [];

  const headerRow = parsed.rows[0];
  const dataRows = parsed.rows.slice(1);
  const maxCols = parsed.rows.reduce((max, r) => Math.max(max, r.length), headerRow.length);

  const analyses: CsvColumnAnalysis[] = [];

  for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
    const rawHeader = headerRow[colIdx]?.value ?? `column_${colIdx + 1}`;
    const normalizedHeader = normalizeCsvHeader(rawHeader) || `column_${colIdx + 1}`;
    const suspectedCategory = inferCategoryFromHeader(normalizedHeader);

    const detectedCategorySet = new Set<PIICategory>();
    let detectedEntityCount = 0;
    let nonEmptyCellCount = 0;

    for (const row of dataRows) {
      const cellValue = row[colIdx]?.value ?? '';
      if (cellValue.trim().length > 0) {
        nonEmptyCellCount += 1;
        const detection = detectPII(cellValue);
        for (const ent of detection.entities) {
          detectedCategorySet.add(ent.type);
          detectedEntityCount += 1;
        }
      }
    }

    analyses.push({
      columnIndex: colIdx,
      headerName: rawHeader.trim() || `Column ${colIdx + 1}`,
      normalizedHeader,
      suspectedCategory,
      detectedCategories: Array.from(detectedCategorySet),
      detectedEntityCount,
      nonEmptyCellCount,
    });
  }

  return analyses;
}

/**
 * Resolves the technical document format from metadata + content structure without trusting extensions blindly.
 */
export function resolveTechnicalFormat(
  text: string,
  fileFormat: InputFileFormat,
  selectedFile: SelectedFileMeta | null
): TechnicalFormat {
  if (!text) {
    if (selectedFile?.format === 'csv' || fileFormat === 'csv') return 'CSV';
    if (selectedFile?.format === 'txt' || fileFormat === 'txt') return 'TXT';
    return 'PASTED_TEXT';
  }

  if (text.includes('\u0000')) {
    return 'UNSUPPORTED';
  }

  if (selectedFile) {
    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    if (ext === 'csv') return 'CSV';
    if (ext === 'txt') return 'TXT';
    return 'UNSUPPORTED';
  }

  if (fileFormat === 'csv') return 'CSV';
  if (fileFormat === 'txt') return 'TXT';

  // Detect pasted tabular CSV when multiple lines share consistent comma structure
  // and header cells look like short column identifiers (avoiding false positives on prose with commas)
  const lines = text.trim().split(/\r\n|\r|\n/).filter((l) => l.trim().length > 0);
  if (lines.length >= 2 && lines[0].includes(',')) {
    try {
      const parsed = parseCsv(text);
      const headerRow = parsed.rows[0] ?? [];
      const firstCols = headerRow.length;
      const headersLookTabular =
        firstCols >= 2 &&
        headerRow.every(
          (cell) =>
            /^[a-zA-Z0-9 _.-]{1,32}$/.test(cell.value.trim()) &&
            !/[.!?]$/.test(cell.value.trim())
        );
      if (
        headersLookTabular &&
        parsed.rows.slice(1).every((r) => r.length === firstCols)
      ) {
        return 'CSV';
      }
    } catch {
      // Not valid CSV; treat as pasted plain text
    }
  }

  return 'PASTED_TEXT';
}

/**
 * Deterministically identifies both technical format and probable content category locally.
 * Never exposes raw PII inside classification reasons.
 */
export function identifyDocumentContent(params: {
  text: string;
  fileFormat: InputFileFormat;
  selectedFile: SelectedFileMeta | null;
}): DocumentIdentificationResult {
  const { text, fileFormat, selectedFile } = params;
  const trimmed = text.trim();
  const characterCount = text.length;
  const lineCount = text ? text.split(/\r\n|\r|\n/).length : 0;
  const technicalFormat = resolveTechnicalFormat(text, fileFormat, selectedFile);
  const identifiedAt = new Date().toISOString();

  if (!trimmed || technicalFormat === 'UNSUPPORTED') {
    return {
      technicalFormat,
      category: 'UNKNOWN',
      confidence: 'Low',
      reasons: [
        technicalFormat === 'UNSUPPORTED'
          ? 'Unsupported or binary content structure detected.'
          : 'No readable document text provided for classification.',
      ],
      characterCount,
      lineCount,
      csvColumns: [],
      identifiedAt,
    };
  }

  // Handle CSV datasets explicitly
  if (technicalFormat === 'CSV' || fileFormat === 'csv') {
    try {
      const csvColumns = analyzeCsvColumns(text);
      const sensitiveHeaderCols = csvColumns.filter((c) => c.suspectedCategory !== null);
      const populatedCols = csvColumns.filter((c) => c.detectedEntityCount > 0);
      const reasons = [
        `Tabular structure verified (${csvColumns.length} column(s) detected).`,
      ];
      if (sensitiveHeaderCols.length > 0) {
        reasons.push(
          `${sensitiveHeaderCols.length} header name(s) match known PII column patterns (${sensitiveHeaderCols
            .map((c) => c.normalizedHeader)
            .slice(0, 5)
            .join(', ')}).`
        );
      }
      if (populatedCols.length > 0) {
        reasons.push(
          `Cell-level inspection found validated PII in ${populatedCols.length} column(s).`
        );
      }

      const confidence: ClassificationConfidence =
        csvColumns.length >= 2 && (sensitiveHeaderCols.length > 0 || populatedCols.length > 0)
          ? 'High'
          : 'Medium';

      return {
        technicalFormat: 'CSV',
        category: 'CSV_DATASET',
        confidence,
        reasons,
        characterCount,
        lineCount,
        csvColumns,
        identifiedAt,
      };
    } catch (err) {
      const msg =
        err instanceof CsvParseError
          ? err.message
          : 'Tabular structure could not be parsed cleanly.';
      return {
        technicalFormat: 'CSV',
        category: 'UNKNOWN',
        confidence: 'Low',
        reasons: [msg],
        characterCount,
        lineCount,
        csvColumns: [],
        identifiedAt,
      };
    }
  }

  // Insufficient meaningful signal check (< 20 chars or < 2 words)
  const wordTokens = trimmed.split(/\s+/).filter(Boolean);
  if (trimmed.length < 15 || wordTokens.length < 3) {
    return {
      technicalFormat,
      category: 'UNKNOWN',
      confidence: 'Low',
      reasons: [
        'Insufficient structural text signals to confidently classify document category.',
      ],
      characterCount,
      lineCount,
      csvColumns: [],
      identifiedAt,
    };
  }

  // Evaluate deterministic rule sets for the 4 specialized text categories
  const candidates: {
    category: DocumentCategory;
    score: number;
    reasons: string[];
  }[] = [
    { category: 'RESUME_CV', ...evaluateRules(text, RESUME_RULES) },
    { category: 'CUSTOMER_SUPPORT_TICKET', ...evaluateRules(text, SUPPORT_TICKET_RULES) },
    { category: 'SYSTEM_LOG', ...evaluateRules(text, SYSTEM_LOG_RULES) },
    { category: 'CLINICAL_NOTES', ...evaluateRules(text, CLINICAL_RULES) },
  ];

  // Require at least score >= 4 (multiple structural signals) to avoid false classification
  // e.g. a lone email + name never triggers Resume/CV.
  candidates.sort((a, b) => b.score - a.score);
  const top = candidates[0];

  if (top.score >= 4) {
    let confidence: ClassificationConfidence = 'Low';
    if (top.score >= 6 && top.reasons.length >= 3) {
      confidence = 'High';
    } else if (top.score >= 4 && top.reasons.length >= 2) {
      confidence = 'Medium';
    }

    return {
      technicalFormat,
      category: top.category,
      confidence,
      reasons: top.reasons,
      characterCount,
      lineCount,
      csvColumns: [],
      identifiedAt,
    };
  }

  return {
    technicalFormat,
    category: 'GENERAL_TEXT',
    confidence: wordTokens.length >= 10 ? 'Medium' : 'Low',
    reasons: [
      'Readable prose/text without strong Resume, Support Ticket, Log, or Clinical section signatures.',
    ],
    characterCount,
    lineCount,
    csvColumns: [],
    identifiedAt,
  };
}
