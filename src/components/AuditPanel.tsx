import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  FileJson,
  KeyRound,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';

const EVENT_BADGE_COLORS: Record<string, string> = {
  INPUT: 'text-[#E9EFEA] bg-[#141915] border-[#232B24]',
  SCAN: 'text-[#98A69B] bg-[#141915] border-[#232B24]',
  VALIDATION: 'text-[#7AE068] bg-[#35B420]/12 border-[#35B420]/30',
  MODE: 'text-[#E9EFEA] bg-[#141915] border-[#232B24]',
  SANITIZE: 'text-[#7AE068] bg-[#35B420]/12 border-[#35B420]/35',
  EXPORT: 'text-[#98A69B] bg-[#141915] border-[#232B24]',
  WARNING: 'text-[#F87171] bg-[#EF4444]/10 border-[#EF4444]/35',
  ERROR: 'text-[#F87171] bg-[#EF4444]/12 border-[#EF4444]/40',
  SESSION: 'text-[#98A69B] bg-[#080A09] border-[#232B24]',
};

export function AuditPanel() {
  const processingLogs = useSanitizerStore((s) => s.processingLogs);
  const pseudonymMapping = useSanitizerStore((s) => s.pseudonymMapping);
  const exportAuditLog = useSanitizerStore((s) => s.exportAuditLog);

  const [showHistory, setShowHistory] = useState(true);
  const [showMappingConfirmModal, setShowMappingConfirmModal] = useState(false);

  const totalMappedKeys = Object.values(pseudonymMapping).reduce(
    (sum, catMap) => sum + Object.keys(catMap).length,
    0
  );

  return (
    <section
      aria-label="Privacy audit log and export"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[#E9EFEA] flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#35B420]" />
            <span>Processing History &amp; Audit Export</span>
          </h2>
          <p className="text-xs text-[#98A69B] mt-0.5">
            Zero raw PII policy: audit logs capture timestamps, categories, counts, and validation
            status only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportAuditLog(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#35B420] hover:bg-[#2c991a] text-[#050805] transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Export Audit JSON</span>
          </button>

          <button
            type="button"
            disabled={totalMappedKeys === 0}
            onClick={() => setShowMappingConfirmModal(true)}
            title={
              totalMappedKeys === 0
                ? 'Run Pseudonymization mode first to enable mapping export'
                : 'Requires explicit re-identification risk confirmation'
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#EF4444]/10 hover:bg-[#EF4444]/20 text-[#F87171] border border-[#EF4444]/35 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Export Audit + Mapping</span>
          </button>

          <button
            type="button"
            aria-expanded={showHistory}
            onClick={() => setShowHistory((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#080A09] text-[#98A69B] hover:text-[#E9EFEA] border border-[#232B24] transition-colors"
          >
            <span>{showHistory ? 'Collapse' : 'Expand'}</span>
            {showHistory ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#35B420]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#35B420]" />
            )}
          </button>
        </div>
      </div>

      {showMappingConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mapping-export-warning-title"
          className="rounded-xl border border-[#EF4444]/50 bg-[#080A09] p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h3
                id="mapping-export-warning-title"
                className="text-sm font-semibold text-[#F87171]"
              >
                Re-Identification Risk Warning — Confirm Mapping Export
              </h3>
              <p className="text-xs text-[#98A69B] mt-1 leading-relaxed">
                By default, PrivacyGuard excludes pseudonymization lookup tables from audit
                reports. Exporting the original-to-placeholder mapping embeds raw PII values in
                the downloaded JSON file, enabling re-identification of pseudonymized documents.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportAuditLog(true);
                    setShowMappingConfirmModal(false);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EF4444] hover:bg-[#dc2626] text-white transition-colors"
                >
                  Confirm &amp; Export With Mapping
                </button>
                <button
                  type="button"
                  onClick={() => setShowMappingConfirmModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#141915] hover:bg-[#1D241E] text-[#E9EFEA] border border-[#232B24] transition-colors"
                >
                  Cancel (Keep Mapping Private)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showHistory && (
        <div
          data-testid="audit-log-list"
          className="max-h-56 overflow-y-auto rounded-xl bg-[#080A09] border border-[#232B24] divide-y divide-[#232B24]/60"
        >
          {processingLogs.map((entry) => (
            <div
              key={entry.id}
              className="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 text-xs"
            >
              <div className="flex items-center gap-2 shrink-0">
                <Clock className="w-3 h-3 text-[#6B786D]" />
                <span className="font-mono text-[11px] text-[#6B786D]">{entry.timestamp}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                    EVENT_BADGE_COLORS[entry.eventType] ?? EVENT_BADGE_COLORS.SESSION
                  }`}
                >
                  {entry.eventType}
                </span>
              </div>
              <span className="text-[#98A69B] font-mono text-[12px] break-words">{entry.message}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-[#98A69B]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#35B420]" />
          Pseudonym mappings live in browser memory only and are omitted from standard exports.
        </span>
        <span className="font-mono text-[#6B786D]">{processingLogs.length} events</span>
      </div>
    </section>
  );
}
