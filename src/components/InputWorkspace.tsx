import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';
import { formatFileSize } from '../utils/fileProcessor';

export function InputWorkspace() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const originalText = useSanitizerStore((s) => s.originalText);
  const selectedFile = useSanitizerStore((s) => s.selectedFile);
  const pendingLargeFile = useSanitizerStore((s) => s.pendingLargeFile);
  const fileFormat = useSanitizerStore((s) => s.fileFormat);
  const csvStats = useSanitizerStore((s) => s.csvStats);
  const isScanning = useSanitizerStore((s) => s.isScanning);
  const errorMessage = useSanitizerStore((s) => s.errorMessage);
  const warningMessage = useSanitizerStore((s) => s.warningMessage);

  const setOriginalText = useSanitizerStore((s) => s.setOriginalText);
  const loadSample = useSanitizerStore((s) => s.loadSample);
  const loadFile = useSanitizerStore((s) => s.loadFile);
  const confirmLargeFile = useSanitizerStore((s) => s.confirmLargeFile);
  const cancelLargeFile = useSanitizerStore((s) => s.cancelLargeFile);
  const clearDocument = useSanitizerStore((s) => s.clearDocument);

  const charCount = originalText.length;
  const lineCount = originalText ? originalText.split(/\r\n|\r|\n/).length : 0;

  const handleFileChange = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    void loadFile(files[0]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <section
      aria-label="Document input"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#98A69B]">
              01 — Document Input
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#35B420]/10 border border-[#35B420]/25 text-[#35B420]">
              <ShieldCheck className="w-3 h-3" />
              Local Reader
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <h2 className="text-base font-semibold text-[#E9EFEA]">Protect Your Documents</h2>
            {isScanning && (
              <span className="inline-flex items-center gap-1 text-xs text-[#35B420]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Scanning...
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#35B420] hover:bg-[#2c991a] text-[#050805] transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload TXT / CSV</span>
          </button>

          <button
            type="button"
            onClick={loadSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#141915] hover:bg-[#1D241E] text-[#E9EFEA] border border-[#232B24] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#35B420]" />
            <span>Load Noisy Sample</span>
          </button>

          <button
            type="button"
            onClick={clearDocument}
            disabled={!originalText && !selectedFile && !errorMessage && !warningMessage}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#080A09] hover:bg-[#EF4444]/12 hover:text-[#F87171] text-[#98A69B] border border-[#232B24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.csv,text/plain,text/csv"
        aria-label="Upload TXT or CSV file"
        className="hidden"
        onChange={(e) => handleFileChange(e.target.files)}
      />

      {/* Dropzone & File Metadata Strip */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          handleFileChange(e.dataTransfer.files);
        }}
        className={`mb-3 rounded-xl border border-dashed px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs transition-colors ${
          isDragOver
            ? 'border-[#35B420] bg-[#35B420]/10'
            : 'border-[#232B24] bg-[#080A09]'
        }`}
      >
        <div className="flex items-center gap-2 text-[#98A69B] min-w-0">
          {fileFormat === 'csv' ? (
            <FileSpreadsheet className="w-4 h-4 text-[#35B420] shrink-0" />
          ) : (
            <FileText className="w-4 h-4 text-[#98A69B] shrink-0" />
          )}
          {selectedFile ? (
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-medium text-[#E9EFEA] truncate">{selectedFile.name}</span>
              <span className="px-1.5 py-0.5 rounded bg-[#141915] text-[#98A69B] font-mono text-[11px] border border-[#232B24]">
                {formatFileSize(selectedFile.sizeBytes)}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#35B420]/12 border border-[#35B420]/30 text-[#7AE068] uppercase font-mono text-[11px]">
                {selectedFile.format}
              </span>
              {csvStats && (
                <span className="px-1.5 py-0.5 rounded bg-[#141915] border border-[#232B24] text-[#98A69B] font-mono text-[11px]">
                  {csvStats.rowCount} rows × {csvStats.columnCount} cols
                </span>
              )}
            </div>
          ) : (
            <span>Drag and drop a .txt or .csv file here, or paste text directly below.</span>
          )}
        </div>

        <div className="text-[11px] font-mono text-[#6B786D] shrink-0">
          {charCount.toLocaleString()} chars • {lineCount.toLocaleString()} lines
        </div>
      </div>

      {pendingLargeFile && (
        <div
          role="alertdialog"
          aria-label="Large file warning"
          className="mb-3 rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-3.5 text-xs text-[#E9EFEA]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[#F87171]">
                Large File Warning ({formatFileSize(pendingLargeFile.sizeBytes)})
              </p>
              <p className="mt-1 text-[#E9EFEA]/85">
                &ldquo;{pendingLargeFile.name}&rdquo; exceeds the recommended 5 MB threshold.
                Browser-side parsing may take several seconds. Proceed or cancel?
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void confirmLargeFile()}
                  className="px-3 py-1.5 rounded-lg bg-[#35B420] hover:bg-[#2c991a] text-[#050805] font-semibold transition-colors"
                >
                  Proceed Anyway
                </button>
                <button
                  type="button"
                  onClick={cancelLargeFile}
                  className="px-3 py-1.5 rounded-lg bg-[#080A09] hover:bg-[#141915] text-[#E9EFEA] border border-[#232B24] transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {warningMessage && !pendingLargeFile && (
        <div
          role="status"
          className="mb-3 flex items-center gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#F87171]"
        >
          <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0" />
          <span>{warningMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-3 flex items-center gap-2 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#F87171]"
        >
          <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <textarea
        aria-label="Source document input"
        value={originalText}
        onChange={(e) => setOriginalText(e.target.value)}
        rows={6}
        spellCheck={false}
        placeholder="Paste support records, system logs, resumes, clinical notes, or upload a TXT/CSV file to detect and sanitize PII locally..."
        className="w-full rounded-xl bg-[#080A09] border border-[#232B24] focus:border-[#35B420] focus:outline-none focus:ring-1 focus:ring-[#35B420]/60 p-4 text-xs sm:text-sm font-mono text-[#E9EFEA] placeholder:text-[#6B786D] resize-y transition-colors"
      />
    </section>
  );
}
