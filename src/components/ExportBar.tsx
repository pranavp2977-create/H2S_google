import { Check, Copy, Download, FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';

export function ExportBar() {
  const sanitizedText = useSanitizerStore((s) => s.sanitizedText);
  const fileFormat = useSanitizerStore((s) => s.fileFormat);
  const clipboardFeedback = useSanitizerStore((s) => s.clipboardFeedback);
  const exportSanitizedFile = useSanitizerStore((s) => s.exportSanitizedFile);
  const copySanitizedText = useSanitizerStore((s) => s.copySanitizedText);
  const exportAuditLog = useSanitizerStore((s) => s.exportAuditLog);

  const hasOutput = sanitizedText.length > 0;
  const isCsv = fileFormat === 'csv';

  return (
    <section
      aria-label="Export sanitized output"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#98A69B]">
            05 — Export Actions
          </span>
          <p className="text-xs text-[#98A69B] mt-0.5">
            {hasOutput
              ? 'Download your sanitized document, copy it safely, or export a zero-PII JSON audit report.'
              : 'Enter text, upload a TXT/CSV file, or load the sample to enable document export.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportSanitizedFile(isCsv ? 'csv' : 'txt')}
            disabled={!hasOutput}
            title={
              hasOutput
                ? `Download sanitized_${isCsv ? 'document.csv' : 'document.txt'}`
                : 'No sanitized output available yet'
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#35B420] hover:bg-[#2c991a] text-[#050805] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {isCsv ? (
              <FileSpreadsheet className="w-3.5 h-3.5" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>Download Sanitized File ({isCsv ? 'CSV' : 'TXT'})</span>
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => void copySanitizedText()}
            disabled={!hasOutput}
            title={
              hasOutput
                ? 'Copy sanitized text to clipboard'
                : 'No sanitized output available yet'
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#141915] hover:bg-[#1D241E] text-[#E9EFEA] border border-[#232B24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {clipboardFeedback?.type === 'success' ? (
              <Check className="w-3.5 h-3.5 text-[#35B420]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#98A69B]" />
            )}
            <span>Copy Sanitized Text</span>
          </button>

          <button
            type="button"
            onClick={() => exportAuditLog(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#080A09] hover:bg-[#141915] text-[#98A69B] hover:text-[#E9EFEA] border border-[#232B24] transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-[#35B420]" />
            <span>Export Audit JSON</span>
          </button>
        </div>
      </div>

      {clipboardFeedback && (
        <div
          role="status"
          className={`mt-3 px-3 py-2 rounded-xl text-xs border ${
            clipboardFeedback.type === 'success'
              ? 'bg-[#35B420]/12 border-[#35B420]/35 text-[#7AE068]'
              : 'bg-[#EF4444]/12 border-[#EF4444]/40 text-[#F87171]'
          }`}
        >
          {clipboardFeedback.message}
        </div>
      )}
    </section>
  );
}
