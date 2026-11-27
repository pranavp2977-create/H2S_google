import { Info } from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';
import type { RedactionMode } from '../types/privacy';

const MODE_OPTIONS: {
  mode: RedactionMode;
  label: string;
  description: string;
}[] = [
  {
    mode: 'FULL_MASK',
    label: 'Full Mask',
    description:
      'Replaces every detected PII entity completely with [REDACTED] while preserving surrounding text.',
  },
  {
    mode: 'PARTIAL_MASK',
    label: 'Partial Mask',
    description:
      'Retains only safe partial context (e.g., r***@example.com, XXXX-XXXX-XXXX-0366, XXXXXX3210).',
  },
  {
    mode: 'PSEUDONYMIZATION',
    label: 'Pseudonymization',
    description:
      'Replaces repeated identical values with consistent session placeholders (e.g., USER_01, CARD_01). Pseudonymized data is not necessarily anonymous if paired with a mapping table.',
  },
];

export function RedactionModeSelector() {
  const redactionMode = useSanitizerStore((s) => s.redactionMode);
  const setRedactionMode = useSanitizerStore((s) => s.setRedactionMode);

  const activeOption =
    MODE_OPTIONS.find((opt) => opt.mode === redactionMode) ?? MODE_OPTIONS[0];

  return (
    <section
      aria-label="Redaction mode"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#98A69B]">
            03 — Redaction Mode
          </span>
          <h2 className="text-base font-semibold text-[#E9EFEA] mt-0.5">
            Select Sanitization Policy
          </h2>
        </div>

        {/* Muted-Green Active Segmented Control */}
        <div
          role="group"
          aria-label="Redaction mode selector"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#080A09] border border-[#232B24]"
        >
          {MODE_OPTIONS.map((option) => {
            const active = redactionMode === option.mode;
            return (
              <button
                key={option.mode}
                type="button"
                aria-pressed={active}
                onClick={() => setRedactionMode(option.mode)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-colors duration-150 ${
                  active
                    ? 'bg-[#35B420]/15 text-[#E9EFEA] font-semibold border border-[#35B420]/45'
                    : 'text-[#98A69B] hover:text-[#E9EFEA] hover:bg-[#141915] font-medium border border-transparent'
                }`}
              >
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#35B420]" aria-hidden="true" />
                )}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-2.5 text-xs text-[#98A69B] flex items-start gap-2 transition-opacity duration-150">
        <Info className="w-3.5 h-3.5 text-[#35B420] shrink-0 mt-0.5" />
        <span>{activeOption.description}</span>
      </p>
    </section>
  );
}
