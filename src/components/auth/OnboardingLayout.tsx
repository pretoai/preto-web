import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

interface OnboardingLayoutProps {
  step: 1 | 2 | 3;
  children: ReactNode;
  footer: ReactNode;
}

const STEP_LABELS = ['Connect', 'Verify', 'Tag'];

export default function OnboardingLayout({ step, children, footer }: OnboardingLayoutProps) {
  const progress = (step / 3) * 100;

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      <div className="max-w-[720px] mx-auto px-8 py-12">
        {/* Header Row */}
        <div className="flex items-center justify-between mb-6">
          <a href="/dashboard" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <img src="/images/logo/logo-icon.svg" alt="" className="w-7 h-7" />
            <span className="text-white text-xl font-bold">Preto.ai</span>
          </a>
          <div className="flex items-center space-x-4">
            <span className="text-xs text-gray-600">~2 min setup</span>
            <Link
              to="/dashboard"
              className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-300 transition-colors"
              title="Exit to Dashboard"
            >
              <X className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Labeled Stepper */}
        <div className="flex items-center justify-between mb-2">
          {STEP_LABELS.map((label, i) => {
            const stepNum = i + 1;
            const isActive = stepNum === step;
            const isComplete = stepNum < step;
            return (
              <div key={label} className="flex items-center space-x-2 flex-1">
                <div className="flex items-center space-x-2">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold transition-colors duration-300 ${
                      isComplete
                        ? 'bg-brand-primary text-[#0A0A0A]'
                        : isActive
                        ? 'bg-brand-primary text-[#0A0A0A] ring-2 ring-brand-primary/30 ring-offset-1 ring-offset-[#0A0A0A]'
                        : 'bg-[#2a2a2a] text-gray-500'
                    }`}
                  >
                    {isComplete ? '✓' : stepNum}
                  </div>
                  <span
                    className={`text-sm font-medium transition-colors ${
                      isActive ? 'text-white' : isComplete ? 'text-brand-primary' : 'text-gray-600'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {i < STEP_LABELS.length - 1 && (
                  <div className={`flex-1 h-px mx-3 ${isComplete ? 'bg-brand-primary' : 'bg-[#2a2a2a]'}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="w-full h-px bg-[#2a2a2a] rounded-full mb-8 overflow-hidden">
          <div
            className="h-full bg-brand-primary rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Content Card */}
        <div className="bg-[#111111] border border-[#2a2a2a] rounded-xl shadow-xl p-8 mb-6">
          {children}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between">
          {footer}
        </div>
      </div>
    </div>
  );
}
