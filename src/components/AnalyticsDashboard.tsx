import {
  Activity,
  CheckCircle2,
  Fingerprint,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';
import { PII_CATEGORIES } from '../types/privacy';
import { CATEGORY_THEMES } from '../utils/categoryTheme';

export function AnalyticsDashboard() {
  const originalText = useSanitizerStore((s) => s.originalText);
  const isScanning = useSanitizerStore((s) => s.isScanning);
  const totalEntities = useSanitizerStore((s) => s.totalEntities);
  const totalUniqueEntities = useSanitizerStore((s) => s.totalUniqueEntities);
  const entityCounts = useSanitizerStore((s) => s.entityCounts);
  const uniqueEntityCounts = useSanitizerStore((s) => s.uniqueEntityCounts);
  const validationSummary = useSanitizerStore((s) => s.validationSummary);

  const hasText = originalText.trim().length > 0;

  let statusTitle = 'No Data to Sanitize.';
  let statusSubtitle = 'Enter text, upload a TXT/CSV file, or load the noisy sample.';
  let statusToneClass = 'border-[#232B24] bg-[#0E120F] text-[#98A69B]';
  let StatusIcon = Activity;

  if (isScanning) {
    statusTitle = 'Scanning Document...';
    statusSubtitle = 'Running regex candidates, boundary checks, and Luhn checksum validation.';
    statusToneClass = 'border-[#35B420]/40 bg-[#141915] text-[#7AE068]';
    StatusIcon = Activity;
  } else if (!hasText) {
    statusTitle = 'No Data to Sanitize.';
    statusSubtitle = 'Workspace is empty. Zero sensitive entities in memory.';
  } else if (totalEntities > 0) {
    statusTitle = 'Sensitive Information Detected';
    statusSubtitle = `${totalEntities} validated PII occurrence(s) across ${totalUniqueEntities} unique value(s).`;
    statusToneClass = 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#F87171]';
    StatusIcon = ShieldAlert;
  } else {
    statusTitle = 'Clean Document — No Supported PII Detected.';
    statusSubtitle = 'No validated Email, Phone, IPv4, PAN, Aadhaar-like, or Luhn Credit Card values found.';
    statusToneClass = 'border-[#35B420]/35 bg-[#35B420]/10 text-[#7AE068]';
    StatusIcon = ShieldCheck;
  }

  return (
    <section aria-label="Real-time entity analytics" className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div
          role="status"
          className={`lg:col-span-6 rounded-2xl border px-4 py-3.5 flex items-center gap-3 ${statusToneClass}`}
        >
          <StatusIcon className="w-5 h-5 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight">{statusTitle}</div>
            <div className="text-xs opacity-85 truncate sm:whitespace-normal">{statusSubtitle}</div>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-[#0E120F] border border-[#232B24] px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#98A69B]">
              Total Entities
            </div>
            <div
              data-testid="total-entities-count"
              className="text-2xl font-bold font-mono text-[#E9EFEA] mt-0.5"
            >
              {totalEntities}
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#141915] border border-[#232B24] flex items-center justify-center">
            <Fingerprint className="w-4 h-4 text-[#35B420]" />
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-[#0E120F] border border-[#232B24] px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#98A69B]">
              Unique Sensitive Values
            </div>
            <div
              data-testid="total-unique-count"
              className="text-2xl font-bold font-mono text-[#35B420] mt-0.5"
            >
              {totalUniqueEntities}
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#35B420]/10 border border-[#35B420]/30 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4 text-[#35B420]" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {PII_CATEGORIES.map((category) => {
          const theme = CATEGORY_THEMES[category];
          const count = entityCounts[category];
          const unique = uniqueEntityCounts[category];

          return (
            <div
              key={category}
              className={`rounded-xl bg-[#0E120F] border p-3 transition-colors ${theme.cardAccentClass}`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#98A69B] truncate">
                  {theme.label}
                </span>
                <span className={`w-2 h-2 rounded-full shrink-0 ${theme.dotClass}`} />
              </div>
              <div
                data-testid={`count-${category}`}
                className="text-xl font-bold font-mono text-[#E9EFEA]"
              >
                {count}
              </div>
              <div className="text-[11px] text-[#98A69B] font-mono mt-0.5">
                {unique} unique
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-[#0E120F] border border-[#232B24] px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#98A69B]">
          <span className="font-semibold text-[#35B420] uppercase tracking-wider text-[11px]">
            Validation Layer
          </span>
          <span className="font-mono">
            Checked: <strong className="text-[#E9EFEA]">{validationSummary.totalCandidatesChecked}</strong>
          </span>
          <span className="font-mono text-[#E9EFEA]">
            Validated: <strong className="text-[#35B420]">{validationSummary.validCount}</strong>
          </span>
          <span className="font-mono text-[#F87171]">
            Rejected: <strong>{validationSummary.rejectedCount}</strong>
          </span>
          <span className="font-mono">
            Luhn:{' '}
            <strong className="text-[#35B420]">{validationSummary.luhnPassed} pass</strong> /{' '}
            <strong className="text-[#F87171]">{validationSummary.luhnRejected} fail</strong>
          </span>
          <span className="font-mono">
            IPv4:{' '}
            <strong className="text-[#35B420]">{validationSummary.ipv4Passed} valid</strong> /{' '}
            <strong className="text-[#F87171]">{validationSummary.ipv4Rejected} invalid</strong>
          </span>
        </div>
        <div className="text-[11px] text-[#6B786D]">
          Format &amp; checksum validation verifies syntax/Luhn only — not official identity registration.
        </div>
      </div>
    </section>
  );
}
