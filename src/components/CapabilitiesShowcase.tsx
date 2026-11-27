import {
  CheckCircle2,
  Download,
  FileSearch,
  ScanSearch,
  Sliders,
  SplitSquareHorizontal,
} from 'lucide-react';

const CAPABILITIES = [
  {
    icon: FileSearch,
    title: 'Document Identification',
    description:
      'Classifies Resume/CV, Support Tickets, System Logs, Clinical Notes, and CSV datasets locally.',
  },
  {
    icon: ScanSearch,
    title: 'Automatic PII Detection',
    description:
      'Detects Email, Indian Mobile, IPv4, PAN, Aadhaar-like numbers, and Credit Cards with overlap resolution.',
  },
  {
    icon: CheckCircle2,
    title: 'Luhn Validation',
    description:
      'Applies Mod-10 checksum verification so invalid 16-digit tracking IDs are rejected automatically.',
  },
  {
    icon: Sliders,
    title: 'Three Redaction Modes',
    description:
      'Switch instantly between Full Mask, Partial Mask, and Session-Consistent Pseudonymization.',
  },
  {
    icon: SplitSquareHorizontal,
    title: 'Live Document Comparison',
    description:
      'Inspect highlighted original entities alongside sanitized output in a synchronized 50/50 view.',
  },
  {
    icon: Download,
    title: 'Sanitized File Export',
    description:
      'Download sanitized TXT/CSV preserving structure, copy safely, or export zero-PII JSON audit reports.',
  },
];

export function CapabilitiesShowcase() {
  return (
    <section
      id="features"
      aria-label="Core capabilities"
      className="max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-7"
    >
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#35B420]">
            CORE CAPABILITIES
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E9EFEA] mt-1">
            Unified Detection &amp; Privacy Engineering
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#98A69B] max-w-md">
          Built on deterministic browser-native reliability with zero-upload privacy defaults.
        </p>
      </div>

      <div className="rounded-2xl border border-[#232B24] bg-[#0E120F] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#232B24] overflow-hidden">
        {CAPABILITIES.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="p-6 border-b border-[#232B24] last:border-b-0 hover:bg-[#141915] transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-[#141915] border border-[#232B24] flex items-center justify-center mb-4">
                <Icon className="w-4 h-4 text-[#35B420]" />
              </div>
              <h3 className="text-sm font-semibold text-[#E9EFEA]">{item.title}</h3>
              <p className="text-xs text-[#98A69B] mt-1.5 leading-relaxed">{item.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
