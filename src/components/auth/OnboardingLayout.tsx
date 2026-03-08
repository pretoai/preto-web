import { ReactNode } from 'react';

interface OnboardingLayoutProps {
  step: 1 | 2 | 3;
  children: ReactNode;
  footer: ReactNode;
}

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
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500">Step {step} of 3</span>
            <div className="flex space-x-1.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                    i <= step ? 'bg-brand-primary' : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>
          </div>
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
