export default function AuthSplitPanel() {
  return (
    <div className="hidden lg:flex lg:w-1/2 relative flex-col bg-[#0A2540] overflow-hidden">
      {/* Radial glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-blue-600/10 rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-[60px] pointer-events-none" />

      {/* Dot grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative z-10 flex flex-col h-full p-12" style={{ maxWidth: 520, margin: '0 auto', width: '100%' }}>
        {/* Logo */}
        <div className="mb-14">
          <img src="/images/logo/logo-dark.svg" alt="Preto.ai" className="h-14" />
        </div>

        {/* Headline */}
        <div className="mb-3">
          <h2 className="text-white text-[2.25rem] font-bold leading-[1.2] tracking-tight">
            Cut your AI costs.
          </h2>
          <h2 className="text-[#60A5FA] text-[2.25rem] font-bold leading-[1.2] tracking-tight">
            Not your features.
          </h2>
        </div>

        <p className="text-slate-300 text-[0.9375rem] leading-relaxed mb-10">
          One line of code. Full visibility into every LLM call.
          <br />
          Get your first savings recommendation within 24 hours.
        </p>

        {/* How it works */}
        <div className="mb-8">
          <span className="text-slate-400 text-[0.6875rem] font-semibold uppercase tracking-wider">
            How it works
          </span>
          <div className="mt-4 space-y-4">
            <div className="flex items-start gap-3.5">
              <span className="text-[#00D4AA] text-[0.8125rem] font-bold leading-6 shrink-0">1.</span>
              <div>
                <div className="text-white text-[0.875rem] font-medium leading-6">Point your API calls to Preto</div>
                <div className="text-slate-400 text-[0.8125rem] leading-snug mt-0.5">Swap your base URL — one line, no SDK</div>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <span className="text-[#00D4AA] text-[0.8125rem] font-bold leading-6 shrink-0">2.</span>
              <div>
                <div className="text-white text-[0.875rem] font-medium leading-6">See every token and dollar in real time</div>
                <div className="text-slate-400 text-[0.8125rem] leading-snug mt-0.5">Dashboard tracks cost, latency, and usage per model</div>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <span className="text-[#00D4AA] text-[0.8125rem] font-bold leading-6 shrink-0">3.</span>
              <div>
                <div className="text-white text-[0.875rem] font-medium leading-6">Get actionable savings recommendations</div>
                <div className="text-slate-400 text-[0.8125rem] leading-snug mt-0.5">We analyze your traffic and suggest cheaper models, caching, and prompt tweaks</div>
              </div>
            </div>
          </div>
        </div>

        {/* Value props */}
        <div className="flex gap-3 mb-8">
          <div className="flex-1 bg-white/[0.06] border border-white/[0.10] rounded-lg px-3 py-3 text-center">
            <div className="text-white text-[0.8125rem] font-medium">Zero modification</div>
            <div className="text-slate-400 text-[0.6875rem] mt-0.5">Requests pass through unchanged</div>
          </div>
          <div className="flex-1 bg-white/[0.06] border border-white/[0.10] rounded-lg px-3 py-3 text-center">
            <div className="text-white text-[0.8125rem] font-medium">&lt;50ms latency</div>
            <div className="text-slate-400 text-[0.6875rem] mt-0.5">Proxy overhead you won't notice</div>
          </div>
          <div className="flex-1 bg-white/[0.06] border border-white/[0.10] rounded-lg px-3 py-3 text-center">
            <div className="text-white text-[0.8125rem] font-medium">Free tier</div>
            <div className="text-slate-400 text-[0.6875rem] mt-0.5">10K requests/mo, no card required</div>
          </div>
        </div>

        {/* Founder note */}
        <div className="mt-auto pt-6 border-t border-white/[0.09]">
          <p className="text-slate-400 text-[0.8125rem] leading-relaxed">
            Built by{' '}
            <span className="text-slate-200 font-medium">Gaurav Dagade</span>
            {' '}— I was tired of guessing where my OpenAI budget went. Preto is the tool I wished existed.
          </p>
        </div>
      </div>
    </div>
  );
}
