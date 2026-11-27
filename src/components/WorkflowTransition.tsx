export function WorkflowTransition() {
  const steps = [
    {
      num: '01',
      title: 'Upload Document',
      detail: 'Paste text or drop a local .txt or .csv file — nothing leaves your browser.',
    },
    {
      num: '02',
      title: 'Detect and Protect',
      detail: 'Identify document context, validate 6 PII types with Luhn, and choose a mask.',
    },
    {
      num: '03',
      title: 'Compare and Export',
      detail: 'Review side-by-side highlights and download sanitized TXT/CSV or Audit JSON.',
    },
  ];

  return (
    <section
      id="how-it-works"
      aria-label="How it works"
      className="border-y border-[#232B24] bg-[#080A09] py-10 sm:py-12"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#98A69B]">
              HOW IT WORKS
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#E9EFEA] mt-1">
              Simple Three-Step Workflow
            </h2>
          </div>
          <div
            aria-hidden="true"
            className="hidden sm:block h-px w-32 bg-[#35B420]/50"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map((step) => (
            <div
              key={step.num}
              className="rounded-xl bg-[#0E120F] border border-[#232B24] p-5 flex items-start gap-4 hover:border-[#35B420]/45 transition-colors"
            >
              <span className="font-mono text-xs font-semibold text-[#35B420] bg-[#35B420]/10 border border-[#35B420]/30 rounded-lg px-2.5 py-1 shrink-0">
                {step.num}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#E9EFEA]">{step.title}</h3>
                <p className="text-xs text-[#98A69B] mt-1 leading-relaxed">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
