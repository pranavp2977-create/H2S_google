import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Settings2 } from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';
import type { RedactionMode } from '../types/privacy';

export function SettingsPanel() {
  const [expanded, setExpanded] = useState(false);

  const settings = useSanitizerStore((s) => s.settings);
  const updateSettings = useSanitizerStore((s) => s.updateSettings);
  const resetSession = useSanitizerStore((s) => s.resetSession);

  return (
    <section
      aria-label="Workspace preferences and session controls"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#E9EFEA]"
        >
          <Settings2 className="w-4 h-4 text-[#35B420]" />
          <span>Preferences &amp; Session Reset</span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-[#98A69B]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#98A69B]" />
          )}
        </button>

        <button
          type="button"
          onClick={resetSession}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#EF4444]/12 hover:bg-[#EF4444]/20 text-[#F87171] border border-[#EF4444]/35 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Session</span>
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-[#232B24] grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#080A09] border border-[#232B24] p-3.5">
            <label
              htmlFor="default-redaction-select"
              className="block text-xs font-semibold text-[#E9EFEA] mb-1"
            >
              Default Redaction Mode
            </label>
            <select
              id="default-redaction-select"
              value={settings.defaultRedactionMode}
              onChange={(e) =>
                updateSettings({ defaultRedactionMode: e.target.value as RedactionMode })
              }
              className="w-full rounded-lg bg-[#0E120F] border border-[#232B24] px-3 py-1.5 text-xs text-[#E9EFEA] focus:border-[#35B420] focus:outline-none"
            >
              <option value="FULL_MASK">Full Mask ([REDACTED])</option>
              <option value="PARTIAL_MASK">Partial Mask (Context Preserving)</option>
              <option value="PSEUDONYMIZATION">Consistent Pseudonymization (USER_01)</option>
            </select>
          </div>

          <div className="rounded-xl bg-[#080A09] border border-[#232B24] p-3.5">
            <label
              htmlFor="reduced-motion-select"
              className="block text-xs font-semibold text-[#E9EFEA] mb-1"
            >
              Reduced Motion Policy
            </label>
            <select
              id="reduced-motion-select"
              value={settings.reducedMotionMode}
              onChange={(e) =>
                updateSettings({
                  reducedMotionMode: e.target.value as 'system' | 'always' | 'off',
                })
              }
              className="w-full rounded-lg bg-[#0E120F] border border-[#232B24] px-3 py-1.5 text-xs text-[#E9EFEA] focus:border-[#35B420] focus:outline-none"
            >
              <option value="system">Respect System Preference</option>
              <option value="always">Reduce All Motion</option>
              <option value="off">Full Animations</option>
            </select>
          </div>

          <label className="rounded-xl bg-[#080A09] border border-[#232B24] p-3.5 flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showDiffHighlights}
              onChange={(e) => updateSettings({ showDiffHighlights: e.target.checked })}
              className="mt-0.5 rounded border-[#232B24] bg-[#0E120F] accent-[#35B420]"
            />
            <div>
              <div className="text-xs font-semibold text-[#E9EFEA]">
                Highlight PII in Side-by-Side Diff
              </div>
              <div className="text-[11px] text-[#98A69B]">
                Show color-coded category badges inside Original and Sanitized panels.
              </div>
            </div>
          </label>

          <label className="rounded-xl bg-[#080A09] border border-[#232B24] p-3.5 flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableLargeFileWarning}
              onChange={(e) => updateSettings({ enableLargeFileWarning: e.target.checked })}
              className="mt-0.5 rounded border-[#232B24] bg-[#0E120F] accent-[#35B420]"
            />
            <div>
              <div className="text-xs font-semibold text-[#E9EFEA]">
                Warn on Files Larger Than 5 MB
              </div>
              <div className="text-[11px] text-[#98A69B]">
                Prompt before scanning large TXT/CSV files in browser memory.
              </div>
            </div>
          </label>
        </div>
      )}
    </section>
  );
}
