import {
  PII_CATEGORIES,
  type CategoryCounts,
  type DetectedEntity,
  type DetectionResult,
  type PIICategory,
  type PseudonymMapping,
  type RedactedSegment,
  type RedactionMode,
  type RedactionResult,
  type ValidationSummary,
} from '../types/privacy';
import { inferCategoryFromHeader, normalizeCsvHeader } from './documentIdentifier';
import { createEmptyCounts, detectPII } from './piiDetector';
import {
  clonePseudonymMapping,
  createEmptyPseudonymMapping,
  redactText,
} from './redactionEngine';

export interface ParsedCsvCell {
  value: string;
  rawStart: number;
  rawEnd: number;
  wasQuoted: boolean;
}

export interface ParsedCsvDocument {
  rows: ParsedCsvCell[][];
  lineEnding: '\r\n' | '\n';
}

export class CsvParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvParseError';
  }
}

/**
 * RFC-4180 compliant CSV state-machine parser.
 * Supports quoted commas, escaped quotes (""), multiline quoted cells,
 * empty cells, varying row lengths, and Unicode content.
 * Throws CsvParseError on malformed quoting instead of crashing.
 */
export function parseCsv(input: string): ParsedCsvDocument {
  if (!input || input.trim().length === 0) {
    throw new CsvParseError('CSV file is empty or contains no tabular records.');
  }

  const lineEnding: '\r\n' | '\n' = input.includes('\r\n') ? '\r\n' : '\n';
  const rows: ParsedCsvCell[][] = [];
  let currentRow: ParsedCsvCell[] = [];

  let i = 0;
  const len = input.length;

  // Strip UTF-8 BOM if present at index 0
  if (input.charCodeAt(0) === 0xfeff) {
    i = 1;
  }

  while (i <= len) {
    if (i === len) {
      // Only push trailing empty cell if previous char was a comma
      if (currentRow.length > 0 && input[len - 1] === ',') {
        currentRow.push({ value: '', rawStart: len, rawEnd: len, wasQuoted: false });
      }
      if (currentRow.length > 0) {
        rows.push(currentRow);
      }
      break;
    }

    const ch = input[i];

    if (ch === '"') {
      // Quoted field
      const rawStart = i;
      i += 1; // skip opening quote
      let value = '';
      let closed = false;

      while (i < len) {
        const c = input[i];
        if (c === '"') {
          if (i + 1 < len && input[i + 1] === '"') {
            value += '"';
            i += 2;
          } else {
            closed = true;
            i += 1; // skip closing quote
            break;
          }
        } else {
          value += c;
          i += 1;
        }
      }

      if (!closed) {
        throw new CsvParseError('Malformed CSV: unclosed quoted field detected.');
      }

      const rawEnd = i;
      currentRow.push({ value, rawStart, rawEnd, wasQuoted: true });

      if (i < len) {
        const next = input[i];
        if (next === ',') {
          i += 1;
          continue;
        }
        if (next === '\r' && i + 1 < len && input[i + 1] === '\n') {
          rows.push(currentRow);
          currentRow = [];
          i += 2;
          continue;
        }
        if (next === '\n' || next === '\r') {
          rows.push(currentRow);
          currentRow = [];
          i += 1;
          continue;
        }
        throw new CsvParseError(
          'Malformed CSV: unexpected character after closing quotation mark.'
        );
      }
    } else {
      // Unquoted field
      const rawStart = i;
      let value = '';

      while (i < len) {
        const c = input[i];
        if (c === '"') {
          throw new CsvParseError(
            'Malformed CSV: unescaped quotation mark inside an unquoted field.'
          );
        }
        if (c === ',' || c === '\n' || c === '\r') {
          break;
        }
        value += c;
        i += 1;
      }

      const rawEnd = i;
      currentRow.push({ value, rawStart, rawEnd, wasQuoted: false });

      if (i < len) {
        const sep = input[i];
        if (sep === ',') {
          i += 1;
          continue;
        }
        if (sep === '\r' && i + 1 < len && input[i + 1] === '\n') {
          rows.push(currentRow);
          currentRow = [];
          i += 2;
          continue;
        }
        if (sep === '\n' || sep === '\r') {
          rows.push(currentRow);
          currentRow = [];
          i += 1;
          continue;
        }
      }
    }
  }

  if (rows.length === 0) {
    throw new CsvParseError('CSV file contains no rows.');
  }

  return { rows, lineEnding };
}

export function serializeCsvField(value: string, forceQuote = false): string {
  const needsQuotes =
    forceQuote ||
    value.includes(',') ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r');
  if (!needsQuotes) {
    return value;
  }
  return `"${value.replace(/"/g, '""')}"`;
}

export function serializeCsv(rows: string[][], lineEnding: '\r\n' | '\n' = '\n'): string {
  return rows.map((row) => row.map((cell) => serializeCsvField(cell)).join(',')).join(lineEnding);
}

/**
 * Maps a character index inside an unescaped CSV cell back to the original CSV string offset.
 */
function mapCellOffsetToOriginal(
  originalCsv: string,
  cell: ParsedCsvCell,
  cellOffset: number
): number {
  if (!cell.wasQuoted) {
    return cell.rawStart + cellOffset;
  }
  // Walk inside the quoted raw slice, accounting for "" -> "
  let rawIdx = cell.rawStart + 1;
  let logicalIdx = 0;
  while (rawIdx < cell.rawEnd - 1 && logicalIdx < cellOffset) {
    if (originalCsv[rawIdx] === '"' && originalCsv[rawIdx + 1] === '"') {
      rawIdx += 2;
    } else {
      rawIdx += 1;
    }
    logicalIdx += 1;
  }
  return rawIdx;
}

export interface CsvSanitizationBundle {
  detection: DetectionResult;
  redaction: RedactionResult;
  rowCount: number;
  columnCount: number;
}

/**
 * Processes an entire CSV document cell-by-cell so PII never leaks across cell boundaries,
 * while preserving exact CSV structure, quotes, escaped quotes, multiline cells, and headers.
 */
export function processCsvDocument(
  originalCsv: string,
  mode: RedactionMode,
  existingMapping?: PseudonymMapping,
  options?: { maskSensitiveColumns?: boolean }
): CsvSanitizationBundle {
  const parsed = parseCsv(originalCsv);
  let workingMapping = existingMapping
    ? clonePseudonymMapping(existingMapping)
    : createEmptyPseudonymMapping();

  const headerRow = parsed.rows[0] ?? [];
  const headerSuspectedCategories = headerRow.map((cell) =>
    inferCategoryFromHeader(normalizeCsvHeader(cell.value))
  );
  const maskSensitiveColumns = options?.maskSensitiveColumns ?? false;

  const allEntities: DetectedEntity[] = [];
  const entityCounts: CategoryCounts = createEmptyCounts();
  const uniqueSets: Record<PIICategory, Set<string>> = {
    EMAIL: new Set(),
    PHONE: new Set(),
    IPV4: new Set(),
    PAN: new Set(),
    AADHAAR: new Set(),
    CREDIT_CARD: new Set(),
  };

  let totalCandidatesChecked = 0;
  let luhnPassed = 0;
  let luhnRejected = 0;
  let ipv4Passed = 0;
  let ipv4Rejected = 0;
  const rejectedByCategory: Partial<Record<PIICategory, number>> = {};

  let sanitizedCsv = '';
  const sanitizedSegments: RedactedSegment[] = [];
  let maxColumns = 0;

  for (let r = 0; r < parsed.rows.length; r += 1) {
    const row = parsed.rows[r];
    if (row.length > maxColumns) maxColumns = row.length;

    if (r > 0) {
      sanitizedCsv += parsed.lineEnding;
    }

    for (let c = 0; c < row.length; c += 1) {
      if (c > 0) {
        sanitizedCsv += ',';
      }

      const cell = row[c];
      let cellDetection = detectPII(cell.value);

      // Optional explicit column-level masking (OFF by default)
      const colCategory = r > 0 ? headerSuspectedCategories[c] ?? null : null;
      if (
        maskSensitiveColumns &&
        colCategory &&
        cell.value.trim().length > 0 &&
        cellDetection.entities.length === 0
      ) {
        const syntheticEntity: DetectedEntity = {
          id: `col_r${r}_c${c}_${colCategory}`,
          type: colCategory,
          value: cell.value,
          normalizedValue: cell.value.trim().toLowerCase(),
          startIndex: 0,
          endIndex: cell.value.length,
          validation: {
            isValid: true,
            stage: 'PATTERN_MATCHED',
            method: 'Explicit CSV Column-Level Policy',
            statusLabel: 'Column Policy Masked',
            disclaimer: 'Masked via explicit user-enabled CSV column policy.',
          },
          status: 'VALIDATED',
        };
        cellDetection = {
          ...cellDetection,
          entities: [syntheticEntity],
          entityCounts: { ...cellDetection.entityCounts, [colCategory]: 1 },
          uniqueEntityCounts: { ...cellDetection.uniqueEntityCounts, [colCategory]: 1 },
          totalEntities: 1,
          totalUniqueEntities: 1,
        };
      }

      totalCandidatesChecked += cellDetection.validationSummary.totalCandidatesChecked;
      luhnPassed += cellDetection.validationSummary.luhnPassed;
      luhnRejected += cellDetection.validationSummary.luhnRejected;
      ipv4Passed += cellDetection.validationSummary.ipv4Passed;
      ipv4Rejected += cellDetection.validationSummary.ipv4Rejected;

      for (const cat of PII_CATEGORIES) {
        const rej = cellDetection.validationSummary.rejectedByCategory[cat];
        if (rej) {
          rejectedByCategory[cat] = (rejectedByCategory[cat] ?? 0) + rej;
        }
      }

      const cellRedaction = redactText(
        cell.value,
        cellDetection.entities,
        mode,
        workingMapping
      );
      workingMapping = cellRedaction.pseudonymMapping;

      // Record original entities mapped into originalCsv coordinates
      const mappedEntities: DetectedEntity[] = cellDetection.entities.map((ent, idx) => {
        const startIndex = mapCellOffsetToOriginal(originalCsv, cell, ent.startIndex);
        const endIndex = mapCellOffsetToOriginal(originalCsv, cell, ent.endIndex);
        entityCounts[ent.type] += 1;
        uniqueSets[ent.type].add(ent.normalizedValue);
        const globalEntity: DetectedEntity = {
          ...ent,
          id: `csv_r${r}_c${c}_${idx}_${ent.type}`,
          startIndex,
          endIndex,
        };
        allEntities.push(globalEntity);
        return globalEntity;
      });

      const serializedCell = serializeCsvField(cellRedaction.sanitizedText, cell.wasQuoted);
      const cellOutputStart = sanitizedCsv.length;
      const isOutputQuoted = serializedCell.startsWith('"') && serializedCell.endsWith('"');

      // Map sanitized segments into serialized sanitizedCsv coordinates
      for (let s = 0; s < cellRedaction.segments.length; s += 1) {
        const seg = cellRedaction.segments[s];
        const origEnt = mappedEntities[s];
        let segStartInSerialized = cellOutputStart + seg.sanitizedStart;
        let segEndInSerialized = cellOutputStart + seg.sanitizedEnd;

        if (isOutputQuoted) {
          // Account for opening quote and any doubled quotes before segment
          const beforeSlice = cellRedaction.sanitizedText.slice(0, seg.sanitizedStart);
          const escapedBefore = (beforeSlice.match(/"/g) ?? []).length;
          const insideSlice = seg.replacement;
          const escapedInside = (insideSlice.match(/"/g) ?? []).length;
          segStartInSerialized = cellOutputStart + 1 + seg.sanitizedStart + escapedBefore;
          segEndInSerialized = segStartInSerialized + seg.replacement.length + escapedInside;
        }

        sanitizedSegments.push({
          ...seg,
          id: `csv_seg_r${r}_c${c}_${s}_${seg.type}`,
          entityId: origEnt.id,
          originalStart: origEnt.startIndex,
          originalEnd: origEnt.endIndex,
          sanitizedStart: segStartInSerialized,
          sanitizedEnd: segEndInSerialized,
        });
      }

      sanitizedCsv += serializedCell;
    }
  }

  const uniqueEntityCounts = createEmptyCounts();
  let totalUniqueEntities = 0;
  for (const cat of PII_CATEGORIES) {
    uniqueEntityCounts[cat] = uniqueSets[cat].size;
    totalUniqueEntities += uniqueEntityCounts[cat];
  }

  const rejectedCount = Object.values(rejectedByCategory).reduce<number>(
    (acc, val) => acc + (val ?? 0),
    0
  );

  const notes: string[] = [];
  if (luhnRejected > 0) {
    notes.push(
      `${luhnRejected} credit-card numeric candidate(s) failed Luhn Mod-10 checksum and were excluded.`
    );
  }
  if (ipv4Rejected > 0) {
    notes.push(
      `${ipv4Rejected} IPv4 candidate(s) failed octet range (0-255) validation and were excluded.`
    );
  }

  const validationSummary: ValidationSummary = {
    totalCandidatesChecked,
    validCount: allEntities.length,
    rejectedCount,
    luhnPassed,
    luhnRejected,
    ipv4Passed,
    ipv4Rejected,
    rejectedByCategory,
    notes,
  };

  return {
    detection: {
      entities: allEntities,
      entityCounts,
      uniqueEntityCounts,
      totalEntities: allEntities.length,
      totalUniqueEntities,
      validationSummary,
    },
    redaction: {
      sanitizedText: sanitizedCsv,
      segments: sanitizedSegments,
      pseudonymMapping: workingMapping,
      mode,
    },
    rowCount: parsed.rows.length,
    columnCount: maxColumns,
  };
}
