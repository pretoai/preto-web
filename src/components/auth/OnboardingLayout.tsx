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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-[720px] mx-auto px-8 py-12">
        {/* Header Row */}
        <div className="flex items-center justify-between mb-6">
          <a href="/dashboard" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <img src="/images/logo/logo-icon.svg" alt="" className="w-7 h-7" />
            <span className="text-gray-900 text-xl font-bold">Preto.ai</span>
          </a>
          <div className="flex items-center space-x-4">
            <span className="text-xs text-gray-400">~2 min setup</span>
            <Link
              to="/dashboard"
              className="flex items-center space-x-1 text-sm text-gray-400 hover:text-gray-600 transition-colors"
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
                        ? 'bg-brand-primary text-white'
                        : isActive
                        ? 'bg-brand-primary text-white ring-2 ring-brand-primary/30 ring-offset-1'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {isComplete ? '✓' : stepNum}
                  </div>
                  <span
                    className={`text-sm font-medium transition-colors ${
                      isActive ? 'text-gray-900' : isComplete ? 'text-brand-primary' : 'text-gray-400'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {i < STEP_LABELS.length - 1 && (
                  <div className={`flex-1 h-px mx-3 ${isComplete ? 'bg-brand-primary' : 'bg-gray-200'}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-gray-200 rounded-full mb-8 overflow-hidden">
          <div
            className="h-full bg-brand-primary rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Content Card */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8 mb-6">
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
