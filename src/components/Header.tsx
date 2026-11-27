import { useState } from 'react';
import {
  Activity,
  FileSearch,
  Home,
  Layers,
  ListChecks,
  Lock,
  Menu,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSanitizerStore } from '../store/useSanitizerStore';

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeSection = useSanitizerStore((s) => s.activeSection);
  const setActiveSection = useSanitizerStore((s) => s.setActiveSection);
  const isScanning = useSanitizerStore((s) => s.isScanning);
  const totalEntities = useSanitizerStore((s) => s.totalEntities);

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navigateAndScroll = (section: 'sanitizer' | 'document' | 'audit', id: string) => {
    setActiveSection(section);
    setMobileOpen(false);
    requestAnimationFrame(() => scrollToElement(id));
  };

  const navItemClass = (isActive: boolean) =>
    `w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors border ${
      isActive
        ? 'bg-[#35B420]/12 text-[#E9EFEA] border-[#35B420]/35'
        : 'text-[#98A69B] hover:text-[#E9EFEA] hover:bg-[#141915] border-transparent'
    }`;

  return (
    <>
      {/* Mobile Compact Header Bar (< lg) */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-[#0E120F]/95 backdrop-blur-md border-b border-[#232B24]">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-lg bg-[#141915] border border-[#232B24] text-[#E9EFEA] hover:border-[#35B420]/50 transition-colors"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#98A69B]">
            Client-Side Sanitizer
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-medium border ${
            totalEntities > 0
              ? 'bg-[#EF4444]/12 text-[#F87171] border-[#EF4444]/35'
              : 'bg-[#141915] text-[#98A69B] border-[#232B24]'
          }`}
        >
          {totalEntities > 0 ? (
            <ShieldAlert className="w-3 h-3" />
          ) : (
            <ShieldCheck className="w-3 h-3 text-[#35B420]" />
          )}
          <span>{totalEntities} detected</span>
        </span>
      </div>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      {/* Clean Left Sidebar Navigation */}
      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 bg-[#0E120F] border-r border-[#232B24] flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 space-y-6 overflow-y-auto">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigateAndScroll('sanitizer', 'hero')}
              className="flex items-center gap-2.5 text-left group min-w-0"
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#141915] border border-[#232B24] group-hover:border-[#35B420]/50 transition-colors shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#35B420]" />
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-semibold tracking-wider text-[#E9EFEA] truncate">
                  PRIVACYGUARD
                </span>
                <span
                  title="All processing stays inside your browser"
                  className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#98A69B]"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isScanning ? 'bg-[#35B420] animate-pulse' : 'bg-[#35B420]'
                    }`}
                  />
                  {isScanning ? 'Scanning locally...' : 'Local Workspace'}
                </span>
              </div>
            </button>

            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#98A69B] hover:text-[#E9EFEA] hover:bg-[#141915]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Navigation */}
          <div className="space-y-1.5">
            <div className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6B786D]">
              Navigation
            </div>
            <nav aria-label="Primary navigation" className="space-y-1">
              <button
                type="button"
                onClick={() => navigateAndScroll('sanitizer', 'hero')}
                className={navItemClass(false)}
              >
                <span className="flex items-center gap-2.5">
                  <Home className="w-3.5 h-3.5 text-[#98A69B]" />
                  <span>Home</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateAndScroll('sanitizer', 'features')}
                className={navItemClass(false)}
              >
                <span className="flex items-center gap-2.5">
                  <Layers className="w-3.5 h-3.5 text-[#98A69B]" />
                  <span>Features</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateAndScroll('sanitizer', 'how-it-works')}
                className={navItemClass(false)}
              >
                <span className="flex items-center gap-2.5">
                  <ListChecks className="w-3.5 h-3.5 text-[#98A69B]" />
                  <span>How It Works</span>
                </span>
              </button>

              <button
                type="button"
                aria-current={activeSection === 'sanitizer' ? 'page' : undefined}
                onClick={() => navigateAndScroll('sanitizer', 'sanitizer-workspace')}
                className={navItemClass(activeSection === 'sanitizer')}
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck
                    className={`w-3.5 h-3.5 ${
                      activeSection === 'sanitizer' ? 'text-[#35B420]' : 'text-[#98A69B]'
                    }`}
                  />
                  <span>Sanitizer</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                    totalEntities > 0
                      ? 'bg-[#EF4444]/15 text-[#F87171]'
                      : 'bg-[#141915] text-[#98A69B]'
                  }`}
                >
                  {totalEntities}
                </span>
              </button>

              <button
                type="button"
                aria-current={activeSection === 'document' ? 'page' : undefined}
                onClick={() => navigateAndScroll('document', 'main-content')}
                className={navItemClass(activeSection === 'document')}
              >
                <span className="flex items-center gap-2.5">
                  <FileSearch
                    className={`w-3.5 h-3.5 ${
                      activeSection === 'document' ? 'text-[#35B420]' : 'text-[#98A69B]'
                    }`}
                  />
                  <span>Document ID</span>
                </span>
              </button>

              <button
                type="button"
                aria-current={activeSection === 'audit' ? 'page' : undefined}
                onClick={() => navigateAndScroll('audit', 'main-content')}
                className={navItemClass(activeSection === 'audit')}
              >
                <span className="flex items-center gap-2.5">
                  <Activity
                    className={`w-3.5 h-3.5 ${
                      activeSection === 'audit' ? 'text-[#35B420]' : 'text-[#98A69B]'
                    }`}
                  />
                  <span>Activity</span>
                </span>
              </button>
            </nav>
          </div>
        </div>

        {/* Bottom CTA & Zero-Upload Indicator */}
        <div className="p-4 border-t border-[#232B24] space-y-3">
          <button
            type="button"
            onClick={() => navigateAndScroll('sanitizer', 'sanitizer-workspace')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#35B420] hover:bg-[#2c991a] text-[#050805] transition-colors"
          >
            <span>Start Sanitizing</span>
          </button>

          <div className="rounded-xl bg-[#141915] border border-[#232B24] p-3 text-[11px] text-[#98A69B] flex items-start gap-2">
            <Lock className="w-3.5 h-3.5 text-[#35B420] shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              Zero server uploads. Parsing &amp; redaction run purely in browser memory.
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
