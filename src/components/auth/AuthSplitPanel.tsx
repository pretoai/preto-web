export default function AuthSplitPanel() {
  const bars = [38, 52, 44, 62, 48, 70, 64, 82, 74, 90, 84, 46];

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
          <img src="/images/logo/logo-dark.svg" alt="Preto.ai" className="h-8" />
        </div>

        {/* Headline */}
        <div className="mb-3">
          <h2 className="text-white text-[2.25rem] font-bold leading-[1.2] tracking-tight">
            Cut your AI costs.
          </h2>
          <h2 className="text-blue-400 text-[2.25rem] font-bold leading-[1.2] tracking-tight">
            Not your features.
          </h2>
        </div>

        <p className="text-white/55 text-[0.9375rem] leading-relaxed mb-8">
          Track every token. Find every waste.
          <br />
          Save 40–60% on LLM spend with zero code changes.
        </p>

        {/* Savings preview card */}
        <div className="bg-white/[0.06] border border-white/10 rounded-xl p-5 mb-4 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-white/45 text-[0.6875rem] font-semibold uppercase tracking-wider">
              Monthly Savings
            </span>
            <span className="text-emerald-400 text-[0.75rem] font-medium bg-emerald-400/10 px-2.5 py-0.5 rounded-full">
              ↑ 52% saved
            </span>
          </div>
          <div className="text-white text-[2rem] font-bold tracking-tight mb-0.5">$12,400</div>
          <div className="text-white/35 text-xs mb-4">vs. $25,800 prior month spend</div>
          {/* Mini bar chart */}
          <div className="flex items-end gap-1 h-9">
            {bars.map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm transition-all"
                style={{
                  height: `${h}%`,
                  background: i === bars.length - 1 ? 'rgba(96,165,250,0.9)' : 'rgba(255,255,255,0.15)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Quote */}
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-5 mb-8">
          <p className="text-white/75 text-[0.875rem] leading-relaxed mb-3">
            "Saved us $12K/month on our OpenAI bill. Setup took 5 minutes — just a one-line endpoint change."
          </p>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-blue-500/25 border border-blue-400/20 flex items-center justify-center text-[0.6875rem] text-blue-300 font-semibold shrink-0">
              AT
            </div>
            <span className="text-white/35 text-xs">Alex T., CTO at TechCorp</span>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-auto grid grid-cols-3 gap-4 pt-6 border-t border-white/[0.09]">
          <div>
            <div className="text-white text-2xl font-bold tracking-tight">$2.4M</div>
            <div className="text-white/35 text-xs mt-0.5">saved for teams</div>
          </div>
          <div>
            <div className="text-white text-2xl font-bold tracking-tight">50M+</div>
            <div className="text-white/35 text-xs mt-0.5">requests tracked</div>
          </div>
          <div>
            <div className="text-white text-2xl font-bold tracking-tight">500+</div>
            <div className="text-white/35 text-xs mt-0.5">teams worldwide</div>
          </div>
        </div>
      </div>
    </div>
  );
}
