import { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';
import { DOCUMENT_CATEGORY_LABELS, PII_CATEGORIES } from '../types/privacy';
import { CATEGORY_THEMES } from '../utils/categoryTheme';

const MODE_LABELS = {
  FULL_MASK: 'Full Mask',
  PARTIAL_MASK: 'Partial Mask',
  PSEUDONYMIZATION: 'Pseudonymization',
} as const;

export function StatusOverviewBar() {
  const [showDetails, setShowDetails] = useState(false);

  const originalText = useSanitizerStore((s) => s.originalText);
  const selectedFile = useSanitizerStore((s) => s.selectedFile);
  const documentCategory = useSanitizerStore((s) => s.documentCategory);
  const manualDocumentCategory = useSanitizerStore((s) => s.manualDocumentCategory);
  const redactionMode = useSanitizerStore((s) => s.redactionMode);
  const isScanning = useSanitizerStore((s) => s.isScanning);
  const totalEntities = useSanitizerStore((s) => s.totalEntities);
  const totalUniqueEntities = useSanitizerStore((s) => s.totalUniqueEntities);
  const entityCounts = useSanitizerStore((s) => s.entityCounts);
  const uniqueEntityCounts = useSanitizerStore((s) => s.uniqueEntityCounts);
  const validationSummary = useSanitizerStore((s) => s.validationSummary);

  const hasText = originalText.trim().length > 0;
  const effectiveCategory = manualDocumentCategory ?? documentCategory;
  const documentName = selectedFile?.name ?? (hasText ? 'Pasted Document' : 'None');

  let statusLabel = 'No Data to Sanitize.';
  let statusBadgeClass = 'bg-[#080A09] text-[#98A69B] border-[#232B24]';
  let StatusIcon = Activity;

  if (isScanning) {
    statusLabel = 'Scanning Document...';
    statusBadgeClass = 'bg-[#35B420]/12 text-[#7AE068] border-[#35B420]/35';
    StatusIcon = Activity;
  } else if (!hasText) {
    statusLabel = 'No Data to Sanitize.';
  } else if (totalEntities > 0) {
    statusLabel = 'Sensitive Information Detected';
    statusBadgeClass = 'bg-[#EF4444]/12 text-[#F87171] border-[#EF4444]/40';
    StatusIcon = ShieldAlert;
  } else {
    statusLabel = 'Clean Document — No Supported PII Detected.';
    statusBadgeClass = 'bg-[#35B420]/12 text-[#7AE068] border-[#35B420]/35';
    StatusIcon = ShieldCheck;
  }

  return (
    <section
      aria-label="Current document summary"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5 space-y-3.5"
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-[#98A69B]">Document</div>
          <div className="text-xs sm:text-sm font-medium text-[#E9EFEA] truncate mt-0.5">
            {documentName}
          </div>
        </div>

        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-[#98A69B]">
            Document Type
          </div>
          <div className="text-xs sm:text-sm font-medium text-[#35B420] truncate mt-0.5">
            {hasText ? DOCUMENT_CATEGORY_LABELS[effectiveCategory] : '—'}
          </div>
        </div>

        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-[#98A69B]">
            Detected PII
          </div>
          <div className="text-xs sm:text-sm font-semibold font-mono text-[#E9EFEA] mt-0.5 flex flex-wrap items-center gap-1.5">
            <span
              data-testid="total-entities-count"
              className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-mono ${
                totalEntities > 0
                  ? 'bg-[#EF4444]/15 text-[#F87171] border border-[#EF4444]/35'
                  : 'bg-[#141915] text-[#E9EFEA] border border-[#232B24]'
              }`}
            >
              {totalEntities}
            </span>
            <span className="text-[11px] font-normal text-[#98A69B]">
              (<span data-testid="total-unique-count">{totalUniqueEntities}</span> unique)
            </span>
          </div>
        </div>

        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-[#98A69B]">
            Redaction Mode
          </div>
          <div className="text-xs sm:text-sm font-medium text-[#E9EFEA] truncate mt-0.5">
            {MODE_LABELS[redactionMode]}
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 flex items-center lg:justify-end min-w-0">
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border max-w-full ${statusBadgeClass}`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{statusLabel}</span>
          </span>
        </div>
      </div>

      {/* Compact Entity Detection Summary */}
      <div className="pt-3 border-t border-[#232B24] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {PII_CATEGORIES.map((category) => {
            const theme = CATEGORY_THEMES[category];
            const count = entityCounts[category];
            return (
              <span
                key={category}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#080A09] border border-[#232B24] text-xs font-mono"
              >
                <span className={`w-2 h-2 rounded-full ${theme.dotClass}`} />
                <span className="text-[#98A69B]">{theme.label}:</span>
                <strong
                  data-testid={`count-${category}`}
                  className="text-[#E9EFEA] font-semibold"
                >
                  {count}
                </strong>
              </span>
            );
          })}
        </div>

        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#98A69B] hover:text-[#35B420] self-start lg:self-auto shrink-0 transition-colors"
        >
          <span>{showDetails ? 'Hide validation details' : 'Validation & unique breakdown'}</span>
          {showDetails ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#35B420]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#35B420]" />
          )}
        </button>
      </div>

      {showDetails && (
        <div className="rounded-xl bg-[#080A09] border border-[#232B24] p-3.5 text-xs space-y-2">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#98A69B] font-mono">
            <span>
              Checked: <strong className="text-[#E9EFEA]">{validationSummary.totalCandidatesChecked}</strong>
            </span>
            <span>
              Validated: <strong className="text-[#35B420]">{validationSummary.validCount}</strong>
            </span>
            <span>
              Rejected: <strong className="text-[#F87171]">{validationSummary.rejectedCount}</strong>
            </span>
            <span>
              Luhn:{' '}
              <strong className="text-[#35B420]">{validationSummary.luhnPassed} pass</strong> /{' '}
              <strong className="text-[#F87171]">{validationSummary.luhnRejected} fail</strong>
            </span>
            <span>
              IPv4:{' '}
              <strong className="text-[#35B420]">{validationSummary.ipv4Passed} valid</strong> /{' '}
              <strong className="text-[#F87171]">{validationSummary.ipv4Rejected} invalid</strong>
            </span>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] text-[#98A69B] font-mono">
            {PII_CATEGORIES.map((cat) => (
              <span key={cat}>
                {CATEGORY_THEMES[cat].shortBadge} unique: {uniqueEntityCounts[cat]}
              </span>
            ))}
          </div>

          <p className="text-[11px] text-[#6B786D]">
            Format checks and Luhn Mod-10 checksums verify syntactic patterns only — never official
            identity registration.
          </p>
        </div>
      )}
    </section>
  );
}
