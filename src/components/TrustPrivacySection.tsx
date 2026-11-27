import { Lock, ShieldCheck } from 'lucide-react';

export function TrustPrivacySection() {
  return (
    <section
      aria-label="Privacy promise"
      className="py-10 sm:py-12 border-b border-[#232B24] bg-[#080A09]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="rounded-2xl bg-[#0E120F] border border-[#232B24] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl min-w-0">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#35B420]">
              <Lock className="w-3.5 h-3.5" />
              <span>CLIENT-SIDE PRIVACY ARCHITECTURE</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E9EFEA]">
              Your Data Never Needs to Leave Your Browser.
            </h2>
            <p className="text-sm text-[#98A69B] leading-relaxed">
              Document parsing, format identification, Luhn checksum verification, and PII
              sanitization run locally inside browser memory using JavaScript,{' '}
              <code className="text-[#E9EFEA]">FileReader</code>, and{' '}
              <code className="text-[#E9EFEA]">Blob</code> APIs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-[#141915] border border-[#232B24] px-4 py-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E9EFEA]">
                <ShieldCheck className="w-4 h-4 text-[#35B420]" />
                <span>Zero Server Uploads</span>
              </div>
              <p className="text-[11px] text-[#98A69B] mt-1">
                No external AI or backend API receives your documents.
              </p>
            </div>
            <div className="rounded-xl bg-[#141915] border border-[#232B24] px-4 py-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E9EFEA]">
                <Lock className="w-4 h-4 text-[#35B420]" />
                <span>Volatile Memory Only</span>
              </div>
              <p className="text-[11px] text-[#98A69B] mt-1">
                Pseudonym tables are never persisted to Web Storage.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
