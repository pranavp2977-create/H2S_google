import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Download,
  FileJson,
  FileText,
  Trash2,
} from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';

const STATUS_BADGE: Record<string, string> = {
  INFO: 'bg-[#141915] text-[#98A69B] border-[#232B24]',
  SUCCESS: 'bg-[#35B420]/12 text-[#7AE068] border-[#35B420]/30',
  WARNING: 'bg-[#EF4444]/10 text-[#F87171] border-[#EF4444]/35',
  ERROR: 'bg-[#EF4444]/12 text-[#F87171] border-[#EF4444]/40',
};

export function PromptLog() {
  const promptLogs = useSanitizerStore((s) => s.promptLogs);
  const clearPromptLog = useSanitizerStore((s) => s.clearPromptLog);
  const exportPromptLogTxt = useSanitizerStore((s) => s.exportPromptLogTxt);
  const exportPromptLogJson = useSanitizerStore((s) => s.exportPromptLogJson);

  const [expanded, setExpanded] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (expanded && autoScroll && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [promptLogs, autoScroll, expanded]);

  return (
    <section
      aria-label="Prompt log"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#E9EFEA] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#35B420]" />
            <span>Prompt Log ({promptLogs.length} events)</span>
          </h2>
          <p className="text-xs text-[#98A69B] mt-0.5">
            Local rule-based operations log (no external AI calls, zero raw PII).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {expanded && (
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#080A09] border border-[#232B24] text-xs text-[#98A69B] cursor-pointer">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="rounded border-[#232B24] bg-[#0E120F] accent-[#35B420]"
              />
              <span>Auto-scroll</span>
            </label>
          )}

          <button
            type="button"
            onClick={exportPromptLogTxt}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#141915] hover:bg-[#1D241E] text-[#E9EFEA] border border-[#232B24] transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[#35B420]" />
            <span>Log TXT</span>
          </button>

          <button
            type="button"
            onClick={exportPromptLogJson}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#141915] hover:bg-[#1D241E] text-[#E9EFEA] border border-[#232B24] transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-[#35B420]" />
            <span>Log JSON</span>
            <Download className="w-3 h-3 opacity-75" />
          </button>

          <button
            type="button"
            onClick={clearPromptLog}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#080A09] hover:bg-[#EF4444]/12 hover:text-[#F87171] text-[#98A69B] border border-[#232B24] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Log</span>
          </button>

          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#080A09] text-[#98A69B] hover:text-[#E9EFEA] border border-[#232B24] transition-colors"
          >
            <span>{expanded ? 'Collapse' : 'Expand'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#35B420]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#35B420]" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div
          ref={listRef}
          data-testid="prompt-log-list"
          className="mt-3 max-h-64 overflow-y-auto rounded-xl bg-[#080A09] border border-[#232B24] divide-y divide-[#232B24]/60"
        >
          {promptLogs.map((entry) => (
            <div
              key={entry.id}
              className="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-[#6B786D]">{entry.timestamp}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                    STATUS_BADGE[entry.status] ?? STATUS_BADGE.INFO
                  }`}
                >
                  {entry.status}
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#141915] text-[#98A69B] border border-[#232B24]">
                  {entry.category}
                </span>
                <span className="font-medium text-[#E9EFEA]">{entry.event}</span>
                <span className="text-[#98A69B] font-mono text-[11px]">{entry.description}</span>
              </div>
              {entry.count !== undefined && (
                <span className="font-mono text-[11px] text-[#35B420] shrink-0">
                  count={entry.count}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
