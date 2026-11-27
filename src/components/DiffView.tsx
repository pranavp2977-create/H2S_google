import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Link2, Link2Off, SplitSquareHorizontal } from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';
import {
  CATEGORY_LABELS,
  type DetectedEntity,
  type RedactedSegment,
} from '../types/privacy';
import { CATEGORY_THEMES } from '../utils/categoryTheme';

interface HoverDetail {
  type: DetectedEntity['type'];
  start: number;
  end: number;
  validationLabel: string;
  validationMethod: string;
  previewValue?: string;
}

export function DiffView() {
  const originalText = useSanitizerStore((s) => s.originalText);
  const sanitizedText = useSanitizerStore((s) => s.sanitizedText);
  const entities = useSanitizerStore((s) => s.entities);
  const redactedSegments = useSanitizerStore((s) => s.redactedSegments);
  const redactionMode = useSanitizerStore((s) => s.redactionMode);
  const errorMessage = useSanitizerStore((s) => s.errorMessage);
  const showDiffHighlights = useSanitizerStore((s) => s.settings.showDiffHighlights);

  const [syncScroll, setSyncScroll] = useState(true);
  const [revealInTooltip, setRevealInTooltip] = useState(false);
  const [hoverDetail, setHoverDetail] = useState<HoverDetail | null>(null);

  const leftScrollRef = useRef<HTMLDivElement | null>(null);
  const rightScrollRef = useRef<HTMLDivElement | null>(null);
  const isSyncingRef = useRef(false);

  useEffect(() => {
    setHoverDetail(null);
  }, [originalText, entities]);

  const handleScroll = (source: 'left' | 'right') => {
    if (!syncScroll || isSyncingRef.current) return;
    const srcEl = source === 'left' ? leftScrollRef.current : rightScrollRef.current;
    const dstEl = source === 'left' ? rightScrollRef.current : leftScrollRef.current;
    if (!srcEl || !dstEl) return;

    isSyncingRef.current = true;
    dstEl.scrollTop = srcEl.scrollTop;
    dstEl.scrollLeft = srcEl.scrollLeft;
    requestAnimationFrame(() => {
      isSyncingRef.current = false;
    });
  };

  const renderOriginalNodes = () => {
    if (!originalText) {
      return (
        <div className="h-full flex items-center justify-center text-xs text-[#6B786D] py-20">
          No Data to Sanitize.
        </div>
      );
    }

    if (entities.length === 0 || !showDiffHighlights) {
      return <span className="whitespace-pre-wrap break-words leading-relaxed">{originalText}</span>;
    }

    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    entities.forEach((entity) => {
      if (entity.startIndex > cursor) {
        nodes.push(
          <span key={`orig_plain_${cursor}`}>
            {originalText.slice(cursor, entity.startIndex)}
          </span>
        );
      }

      const theme = CATEGORY_THEMES[entity.type];
      const sliceText = originalText.slice(entity.startIndex, entity.endIndex);

      nodes.push(
        <mark
          key={entity.id}
          tabIndex={0}
          data-entity-type={entity.type}
          onMouseEnter={() =>
            setHoverDetail({
              type: entity.type,
              start: entity.startIndex,
              end: entity.endIndex,
              validationLabel: entity.validation.statusLabel,
              validationMethod: entity.validation.method,
              previewValue: revealInTooltip ? sliceText : undefined,
            })
          }
          onFocus={() =>
            setHoverDetail({
              type: entity.type,
              start: entity.startIndex,
              end: entity.endIndex,
              validationLabel: entity.validation.statusLabel,
              validationMethod: entity.validation.method,
              previewValue: revealInTooltip ? sliceText : undefined,
            })
          }
          onMouseLeave={() => setHoverDetail(null)}
          onBlur={() => setHoverDetail(null)}
          className={`inline-flex flex-wrap items-baseline gap-1 rounded px-1 py-0.5 mx-0.5 font-mono cursor-help transition-colors ${theme.highlightClass}`}
        >
          <span className="break-all">{sliceText}</span>
          <span
            className={`text-[9px] font-bold px-1 py-0 rounded uppercase tracking-wider select-none ${theme.badgeClass}`}
          >
            {theme.shortBadge}
          </span>
        </mark>
      );

      cursor = entity.endIndex;
    });

    if (cursor < originalText.length) {
      nodes.push(
        <span key={`orig_tail_${cursor}`}>{originalText.slice(cursor)}</span>
      );
    }

    return <div className="whitespace-pre-wrap break-words leading-relaxed">{nodes}</div>;
  };

  const renderSanitizedNodes = () => {
    if (!originalText) {
      return (
        <div className="h-full flex items-center justify-center text-xs text-[#6B786D] py-20">
          Sanitized output will appear here automatically.
        </div>
      );
    }

    if (errorMessage) {
      return (
        <div className="h-full flex items-center justify-center text-xs text-[#F87171] py-20">
          Fix input error to generate sanitized output.
        </div>
      );
    }

    if (redactedSegments.length === 0 || !showDiffHighlights) {
      return (
        <div className="whitespace-pre-wrap break-words leading-relaxed">
          {sanitizedText}
        </div>
      );
    }

    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    redactedSegments.forEach((seg: RedactedSegment) => {
      if (seg.sanitizedStart > cursor) {
        nodes.push(
          <span key={`san_plain_${cursor}`}>
            {sanitizedText.slice(cursor, seg.sanitizedStart)}
          </span>
        );
      }

      const theme = CATEGORY_THEMES[seg.type];
      const replacementText = sanitizedText.slice(seg.sanitizedStart, seg.sanitizedEnd);

      nodes.push(
        <span
          key={seg.id}
          tabIndex={0}
          data-sanitized-type={seg.type}
          onMouseEnter={() =>
            setHoverDetail({
              type: seg.type,
              start: seg.originalStart,
              end: seg.originalEnd,
              validationLabel: seg.validation.statusLabel,
              validationMethod: seg.validation.method,
            })
          }
          onFocus={() =>
            setHoverDetail({
              type: seg.type,
              start: seg.originalStart,
              end: seg.originalEnd,
              validationLabel: seg.validation.statusLabel,
              validationMethod: seg.validation.method,
            })
          }
          onMouseLeave={() => setHoverDetail(null)}
          onBlur={() => setHoverDetail(null)}
          className="inline-flex flex-wrap items-baseline gap-1 rounded px-1.5 py-0.5 mx-0.5 font-mono font-semibold border border-[#35B420]/35 bg-[#35B420]/12 text-[#E9EFEA]"
        >
          <span className="break-all">{replacementText}</span>
          <span
            className={`text-[9px] font-bold px-1 py-0 rounded uppercase tracking-wider select-none ${theme.badgeClass}`}
          >
            {theme.shortBadge}
          </span>
        </span>
      );

      cursor = seg.sanitizedEnd;
    });

    if (cursor < sanitizedText.length) {
      nodes.push(
        <span key={`san_tail_${cursor}`}>{sanitizedText.slice(cursor)}</span>
      );
    }

    return <div className="whitespace-pre-wrap break-words leading-relaxed">{nodes}</div>;
  };

  return (
    <section
      aria-label="Original vs sanitized comparison"
      className="bg-[#0E120F] border border-[#232B24] rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3.5">
        <div className="min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#98A69B]">
            04 — Document Comparison
          </span>
          <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
            <h2 className="text-base font-semibold text-[#E9EFEA] flex items-center gap-2">
              <SplitSquareHorizontal className="w-4 h-4 text-[#35B420]" />
              <span>Original vs. Sanitized Document</span>
            </h2>
            <span
              data-testid="comparison-detection-badge"
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border ${
                entities.length > 0
                  ? 'bg-[#EF4444]/12 text-[#F87171] border-[#EF4444]/35'
                  : 'bg-[#141915] text-[#98A69B] border-[#232B24]'
              }`}
            >
              {entities.length} {entities.length === 1 ? 'detection' : 'detections'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={syncScroll}
            onClick={() => setSyncScroll((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
              syncScroll
                ? 'bg-[#35B420]/12 text-[#E9EFEA] border-[#35B420]/40'
                : 'bg-[#080A09] text-[#98A69B] border-[#232B24]'
            }`}
          >
            {syncScroll ? <Link2 className="w-3.5 h-3.5 text-[#35B420]" /> : <Link2Off className="w-3.5 h-3.5" />}
            <span>Sync Scroll</span>
          </button>

          <button
            type="button"
            aria-pressed={revealInTooltip}
            onClick={() => setRevealInTooltip((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
              revealInTooltip
                ? 'bg-[#EF4444]/12 text-[#F87171] border-[#EF4444]/40'
                : 'bg-[#080A09] text-[#98A69B] border-[#232B24]'
            }`}
            title="Raw PII values are hidden from the hover inspector by default."
          >
            {revealInTooltip ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span>{revealInTooltip ? 'Inspector Reveal: ON' : 'Inspector Reveal: OFF'}</span>
          </button>
        </div>
      </div>

      {hoverDetail && (
        <div
          aria-live="polite"
          className="mb-3 rounded-xl bg-[#080A09] border border-[#232B24] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${
                CATEGORY_THEMES[hoverDetail.type].badgeClass
              }`}
            >
              {CATEGORY_LABELS[hoverDetail.type]}
            </span>
            <span className="text-[#35B420] font-medium">{hoverDetail.validationLabel}</span>
            <span className="text-[#98A69B] font-mono">
              [{hoverDetail.start}..{hoverDetail.end}]
            </span>
            <span className="text-[#6B786D] hidden sm:inline">
              ({hoverDetail.validationMethod})
            </span>
          </div>
          {hoverDetail.previewValue && (
            <span className="text-[11px] font-mono text-[#E9EFEA] break-all">
              {hoverDetail.previewValue}
            </span>
          )}
        </div>
      )}

      {/* Balanced 50/50 Dark Charcoal Comparison Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="min-w-0 flex flex-col rounded-xl border border-[#232B24] bg-[#080A09] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#232B24] bg-[#141915]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#E9EFEA]">
              Original Document
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-mono border ${
                entities.length > 0
                  ? 'bg-[#EF4444]/12 text-[#F87171] border-[#EF4444]/35'
                  : 'bg-[#0E120F] text-[#98A69B] border-[#232B24]'
              }`}
            >
              {entities.length} detected
            </span>
          </div>
          <div
            ref={leftScrollRef}
            onScroll={() => handleScroll('left')}
            data-testid="diff-original-panel"
            aria-label="Original document preview"
            className="p-4 h-[360px] sm:h-[420px] overflow-auto text-xs sm:text-sm font-mono text-[#E9EFEA]/90"
          >
            {renderOriginalNodes()}
          </div>
        </div>

        <div className="min-w-0 flex flex-col rounded-xl border border-[#35B420]/30 bg-[#080A09] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#232B24] bg-[#141915]">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#E9EFEA] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#35B420]" aria-hidden="true" />
              <span>Sanitized Document</span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#35B420]/10 text-[#7AE068] border border-[#35B420]/25">
              {redactionMode.replace('_', ' ')}
            </span>
          </div>
          <div
            ref={rightScrollRef}
            onScroll={() => handleScroll('right')}
            data-testid="diff-sanitized-panel"
            aria-label="Sanitized output preview"
            className="p-4 h-[360px] sm:h-[420px] overflow-auto text-xs sm:text-sm font-mono text-[#E9EFEA] transition-opacity duration-150"
          >
            {renderSanitizedNodes()}
          </div>
        </div>
      </div>
    </section>
  );
}
