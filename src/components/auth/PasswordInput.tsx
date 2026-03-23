import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Check, X } from 'lucide-react';

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  showRequirements?: boolean;
  onValidityChange?: (isValid: boolean) => void;
}

export default function PasswordInput({
  value,
  onChange,
  placeholder = 'Create a password',
  showRequirements = false,
  onValidityChange,
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  const requirements = {
    length: value.length >= 8,
    uppercase: /[A-Z]/.test(value),
    number: /[0-9]/.test(value),
  };

  const isValid = requirements.length && requirements.uppercase && requirements.number;

  // Notify parent of validity changes (using useEffect to avoid setState during render)
  useEffect(() => {
    if (onValidityChange && showRequirements) {
      onValidityChange(isValid);
    }
  }, [isValid, onValidityChange, showRequirements]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <Input
          id="password"
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="new-password"
          required
          aria-required="true"
          aria-describedby={showRequirements ? 'password-requirements' : undefined}
          className="pr-10"
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
          onClick={() => setShowPassword(!showPassword)}
          aria-label="Toggle password visibility"
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4 text-gray-400" />
          ) : (
            <Eye className="h-4 w-4 text-gray-400" />
          )}
        </Button>
      </div>

      {showRequirements && value.length > 0 && (
        <div id="password-requirements" className="space-y-1 mt-2" aria-live="polite">
          <RequirementItem
            met={requirements.length}
            text="At least 8 characters"
          />
          <RequirementItem
            met={requirements.uppercase}
            text="One uppercase letter"
          />
          <RequirementItem
            met={requirements.number}
            text="One number"
          />
        </div>
      )}
    </div>
  );
}

function RequirementItem({ met, text }: { met: boolean; text: string }) {
  return (
    <div className="flex items-center space-x-2">
      {met ? (
        <Check className="h-3 w-3 text-green-600" />
      ) : (
        <X className="h-3 w-3 text-gray-300" />
      )}
      <span className={`text-xs ${met ? 'text-green-600' : 'text-gray-400'}`}>
        {text}
      </span>
    </div>
  );
}
