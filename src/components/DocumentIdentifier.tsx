import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Columns,
  FileSearch,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';
import {
  CATEGORY_LABELS,
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  type DocumentCategory,
} from '../types/privacy';
import { CATEGORY_THEMES } from '../utils/categoryTheme';
import { formatFileSize } from '../utils/fileProcessor';

const CONFIDENCE_BADGE: Record<'High' | 'Medium' | 'Low', string> = {
  High: 'bg-[#35B420]/12 text-[#7AE068] border-[#35B420]/35',
  Medium: 'bg-[#141915] text-[#E9EFEA] border-[#2F3A31]',
  Low: 'bg-[#080A09] text-[#98A69B] border-[#232B24]',
};

const FORMAT_LABELS: Record<string, string> = {
  TXT: 'TXT Document',
  CSV: 'CSV Spreadsheet',
  PASTED_TEXT: 'Pasted Plain Text',
  UNSUPPORTED: 'Unsupported Format',
};

export function DocumentIdentifier({ compact = false }: { compact?: boolean }) {
  const [expanded, setExpanded] = useState(!compact);

  const originalText = useSanitizerStore((s) => s.originalText);
  const selectedFile = useSanitizerStore((s) => s.selectedFile);
  const documentFormat = useSanitizerStore((s) => s.documentFormat);
  const documentCategory = useSanitizerStore((s) => s.documentCategory);
  const manualDocumentCategory = useSanitizerStore((s) => s.manualDocumentCategory);
  const classificationConfidence = useSanitizerStore((s) => s.classificationConfidence);
  const identificationReasons = useSanitizerStore((s) => s.identificationReasons);
  const identificationStatus = useSanitizerStore((s) => s.identificationStatus);
  const identificationTimestamp = useSanitizerStore((s) => s.identificationTimestamp);
  const csvColumns = useSanitizerStore((s) => s.csvColumns);
  const maskSensitiveCsvColumns = useSanitizerStore(
    (s) => s.settings.maskSensitiveCsvColumns
  );
  const updateSettings = useSanitizerStore((s) => s.updateSettings);
  const identifyDocument = useSanitizerStore((s) => s.identifyDocument);
  const overrideDocumentCategory = useSanitizerStore((s) => s.overrideDocumentCategory);

  const effectiveCategory = manualDocumentCategory ?? documentCategory;
  const effectiveLabel = DOCUMENT_CATEGORY_LABELS[effectiveCategory];
  const fileSizeBytes = useMemo(() => {
    if (selectedFile) return selectedFile.sizeBytes;
    if (!originalText) return 0;
    return new TextEncoder().encode(originalText).length;
  }, [selectedFile, originalText]);

  const statusLabel =
    identificationStatus === 'NOT_SCANNED'
      ? 'Not Scanned'
      : identificationStatus === 'SCANNING'
      ? 'Scanning'
      : identificationStatus === 'ERROR'
      ? 'Error'
      : 'Completed';

  return (
    <section
      aria-label="Document identification"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#98A69B] flex items-center gap-1.5">
            <FileSearch className="w-3.5 h-3.5 text-[#35B420]" />
            <span>{compact ? '02 — Document Identification' : 'Document Intelligence'}</span>
          </span>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span
              data-testid="identified-doc-category"
              className="text-sm font-semibold text-[#E9EFEA]"
            >
              {effectiveLabel}
            </span>
            <span
              data-testid="identified-doc-format"
              className="px-2 py-0.5 rounded-lg bg-[#080A09] border border-[#232B24] text-[11px] font-mono text-[#98A69B]"
            >
              {FORMAT_LABELS[documentFormat] ?? documentFormat}
            </span>
            <span
              data-testid="identified-confidence"
              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${CONFIDENCE_BADGE[classificationConfidence]}`}
            >
              {classificationConfidence} Confidence
            </span>
            <span
              className={`inline-flex items-center gap-1 text-xs ${
                identificationStatus === 'ERROR' ? 'text-[#EF4444]' : 'text-[#98A69B]'
              }`}
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  identificationStatus === 'ERROR' ? 'text-[#EF4444]' : 'text-[#35B420]'
                }`}
              />
              <span>{statusLabel}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-[#98A69B]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#35B420]" />
            <span className="sr-only">Manual document category override</span>
            <select
              aria-label="Manual document category override"
              value={manualDocumentCategory ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                overrideDocumentCategory(val ? (val as DocumentCategory) : null);
              }}
              className="rounded-xl bg-[#080A09] border border-[#232B24] px-2.5 py-1.5 text-xs text-[#E9EFEA] focus:border-[#35B420] focus:outline-none max-w-full"
            >
              <option value="">Auto ({DOCUMENT_CATEGORY_LABELS[documentCategory]})</option>
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  Override: {DOCUMENT_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </label>

          {compact && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#141915] hover:bg-[#1D241E] text-[#E9EFEA] border border-[#232B24] transition-colors"
            >
              <span>{expanded ? 'Hide Details' : 'Details'}</span>
              {expanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#98A69B]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#98A69B]" />
              )}
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="mt-3.5 pt-3.5 border-t border-[#232B24] space-y-3">
          {effectiveCategory === 'UNKNOWN' && originalText.trim().length > 0 && (
            <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#F87171]">
              Document type could not be confidently identified. Use the override selector above to
              assign a category manually if needed.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#98A69B]">
            <div className="flex flex-wrap items-center gap-4 font-mono">
              <span>Size: {formatFileSize(fileSizeBytes)}</span>
              <span>Characters: {originalText.length.toLocaleString()}</span>
              {identificationTimestamp && (
                <span>
                  Identified: {new Date(identificationTimestamp).toLocaleTimeString()}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={identifyDocument}
              disabled={!originalText.trim()}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-[#080A09] hover:bg-[#141915] text-[#E9EFEA] border border-[#232B24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw className="w-3 h-3 text-[#35B420]" />
              <span>Re-identify</span>
            </button>
          </div>

          <div className="rounded-xl bg-[#080A09] border border-[#232B24] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#98A69B] mb-1.5">
              Classification Signals (Local Rule-Based Estimate, Zero Raw PII)
            </div>
            {identificationReasons.length > 0 ? (
              <ul className="space-y-1 text-xs text-[#E9EFEA]/85 list-disc list-inside">
                {identificationReasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#6B786D]">
                Load or paste a document to inspect classification signals.
              </p>
            )}
          </div>

          {csvColumns.length > 0 && (
            <div className="rounded-xl bg-[#080A09] border border-[#232B24] p-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E9EFEA]">
                  <Columns className="w-4 h-4 text-[#35B420]" />
                  <span>CSV Sensitive Column Analysis ({csvColumns.length} columns)</span>
                </div>
                <label className="inline-flex items-center gap-2 text-[11px] text-[#98A69B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={maskSensitiveCsvColumns}
                    onChange={(e) =>
                      updateSettings({ maskSensitiveCsvColumns: e.target.checked })
                    }
                    className="rounded border-[#232B24] bg-[#0E120F] accent-[#35B420]"
                  />
                  <span>Mask entire header-matched sensitive columns</span>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {csvColumns.map((col) => (
                  <div
                    key={col.columnIndex}
                    className="rounded-xl bg-[#0E120F] border border-[#232B24] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#E9EFEA] truncate">
                        {col.headerName}
                      </span>
                      {col.suspectedCategory && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                            CATEGORY_THEMES[col.suspectedCategory].badgeClass
                          }`}
                        >
                          {CATEGORY_LABELS[col.suspectedCategory]}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-[#98A69B] font-mono">
                      {col.detectedEntityCount} PII match(es) • {col.nonEmptyCellCount} cells
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
