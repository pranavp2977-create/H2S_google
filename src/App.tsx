import { MotionConfig } from 'framer-motion';
import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Lock, ShieldCheck } from 'lucide-react';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { AuditPanel } from './components/AuditPanel';
import { CapabilitiesShowcase } from './components/CapabilitiesShowcase';
import { DiffView } from './components/DiffView';
import { DocumentIdentifier } from './components/DocumentIdentifier';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExportBar } from './components/ExportBar';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InputWorkspace } from './components/InputWorkspace';
import { PromptLog } from './components/PromptLog';
import { RedactionModeSelector } from './components/RedactionModeSelector';
import { SettingsPanel } from './components/SettingsPanel';
import { StatusOverviewBar } from './components/StatusOverviewBar';
import { TrustPrivacySection } from './components/TrustPrivacySection';
import { WorkflowTransition } from './components/WorkflowTransition';
import { useSanitizerStore } from './store/useSanitizerStore';

export function App() {
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);

  const activeSection = useSanitizerStore((s) => s.activeSection);
  const setActiveSection = useSanitizerStore((s) => s.setActiveSection);
  const reducedMotionMode = useSanitizerStore((s) => s.settings.reducedMotionMode);

  const motionPolicy =
    reducedMotionMode === 'always'
      ? 'always'
      : reducedMotionMode === 'off'
      ? 'never'
      : 'user';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion={motionPolicy}>
        <div className="min-h-screen bg-[#080A09] text-[#E9EFEA] flex flex-col lg:flex-row">
          <Header />

          <div className="flex-1 min-w-0 flex flex-col">
            <main id="main-content" className="flex-1 min-w-0">
              {activeSection === 'sanitizer' && (
                <>
                  <HeroSection
                    onStartSanitizing={() => scrollToSection('sanitizer-workspace')}
                    onExploreFeatures={() => scrollToSection('features')}
                  />

                  <TrustPrivacySection />

                  <CapabilitiesShowcase />

                  <WorkflowTransition />

                  <section
                    id="sanitizer-workspace"
                    aria-label="PrivacyGuard sanitizer workspace"
                    className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#35B420]">
                          SANITIZER WORKSPACE
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold text-[#E9EFEA] tracking-tight mt-0.5">
                          Detect, Sanitize &amp; Compare Locally
                        </h2>
                      </div>

                      <button
                        type="button"
                        aria-expanded={showActivityDrawer}
                        onClick={() => setShowActivityDrawer((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#0E120F] hover:bg-[#141915] text-[#98A69B] hover:text-[#E9EFEA] border border-[#232B24] self-start sm:self-auto transition-colors"
                      >
                        <span>
                          {showActivityDrawer
                            ? 'Hide Activity, Audit & Prompt Log'
                            : 'Activity, Audit & Prompt Log'}
                        </span>
                        {showActivityDrawer ? (
                          <ChevronUp className="w-3.5 h-3.5 text-[#35B420]" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-[#35B420]" />
                        )}
                      </button>
                    </div>

                    <StatusOverviewBar />
                    <InputWorkspace />
                    <DocumentIdentifier compact />
                    <RedactionModeSelector />
                    <DiffView />
                    <ExportBar />

                    {showActivityDrawer && (
                      <div className="space-y-4 pt-2">
                        <AuditPanel />
                        <PromptLog />
                        <SettingsPanel />
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeSection === 'document' && (
                <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#35B420]">
                        DOCUMENT INTELLIGENCE
                      </span>
                      <h2 className="text-xl font-bold text-[#E9EFEA] mt-0.5">
                        Format, Classification &amp; CSV Column Analysis
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('sanitizer')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#0E120F] hover:bg-[#141915] text-[#E9EFEA] border border-[#232B24] transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#35B420]" />
                      <span>Back to Sanitizer</span>
                    </button>
                  </div>
                  <DocumentIdentifier />
                </div>
              )}

              {activeSection === 'audit' && (
                <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#35B420]">
                        ACTIVITY &amp; PRIVACY AUDIT
                      </span>
                      <h2 className="text-xl font-bold text-[#E9EFEA] mt-0.5">
                        Browser-Only Telemetry, Validation &amp; Compliance Reports
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('sanitizer')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#0E120F] hover:bg-[#141915] text-[#E9EFEA] border border-[#232B24] self-start sm:self-auto transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#35B420]" />
                      <span>Back to Sanitizer</span>
                    </button>
                  </div>

                  <div className="rounded-2xl bg-[#0E120F] border border-[#232B24] p-5 flex items-start gap-3.5">
                    <ShieldCheck className="w-5 h-5 text-[#35B420] shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm text-[#98A69B] leading-relaxed">
                      <strong className="text-[#E9EFEA]">Zero-Upload Guarantee:</strong> PrivacyGuard
                      processes all text, TXT, and CSV files locally via browser JavaScript,{' '}
                      <code className="text-[#35B420]">FileReader</code>, and{' '}
                      <code className="text-[#35B420]">Blob</code> APIs. Pseudonym lookup tables stay
                      exclusively in volatile memory and are never written to Web Storage or external
                      servers.
                    </div>
                  </div>

                  <AnalyticsDashboard />
                  <AuditPanel />
                  <PromptLog />
                  <SettingsPanel />
                </div>
              )}
            </main>

            <footer className="border-t border-[#232B24] bg-[#080A09] py-4 px-4 sm:px-8">
              <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#98A69B]">
                <div className="inline-flex items-center gap-2 text-[#E9EFEA] font-medium">
                  <Lock className="w-3.5 h-3.5 text-[#35B420] shrink-0" />
                  <span>
                    Your data stays in your browser. No document content is uploaded to external servers.
                  </span>
                </div>
                <div className="text-[11px] text-[#6B786D]">
                  PrivacyGuard • Local FileReader, Blob &amp; Memory-Only Sanitization
                </div>
              </div>
            </footer>
          </div>
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
