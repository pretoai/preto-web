export default function AuthSplitPanel() {
  return (
    <div className="hidden lg:flex lg:w-1/2 bg-[#0A2540] p-12 flex-col justify-between overflow-hidden">
      <div className="max-w-[480px] mx-auto w-full">
        {/* Logo */}
        <div className="mb-12">
          <img src="/images/logo/logo-dark.svg" alt="Preto.ai" className="h-8" />
        </div>

        {/* Headline */}
        <div className="mb-4">
          <h2 className="text-white text-3xl font-bold leading-tight tracking-tight">
            Cut your AI costs.
            <br />
            Not your features.
          </h2>
        </div>

        {/* Subtext */}
        <div className="mb-12">
          <p className="text-white/70 text-base leading-relaxed">
            Track every token. Find every waste.
            <br />
            Save 40-60% on LLM spend.
          </p>
        </div>

        {/* Social Proof Quote */}
        <div className="border-l-3 border-white/30 pl-5 mb-10">
          <p className="text-white/90 text-sm italic leading-relaxed mb-2">
            "Saved us $12K/month on our OpenAI bill. Setup took 5 minutes."
          </p>
          <p className="text-white/50 text-xs">
            — Alex T., CTO at TechCorp
          </p>
        </div>

        {/* Stats Bar */}
        <div className="flex gap-10">
          <div>
            <div className="text-white text-xl font-bold">$2.4M</div>
            <div className="text-white/50 text-xs">saved</div>
          </div>
          <div>
            <div className="text-white text-xl font-bold">50M+</div>
            <div className="text-white/50 text-xs">requests tracked</div>
          </div>
          <div>
            <div className="text-white text-xl font-bold">500+</div>
            <div className="text-white/50 text-xs">teams</div>
          </div>
        </div>
      </div>
    </div>
  );
}
