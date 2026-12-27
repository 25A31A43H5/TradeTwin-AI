import { Languages } from 'lucide-react';
import type { SupportedLanguage } from '../../types';

const LANGUAGE_OPTIONS: { code: SupportedLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'hi', label: 'हिन्दी' },
];

interface LanguageSelectorProps {
  value: SupportedLanguage;
  onChange: (lang: SupportedLanguage) => void;
  disabled?: boolean;
}

export function LanguageSelector({ value, onChange, disabled = false }: LanguageSelectorProps) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-lg border border-navy-700 bg-navy-950 p-1"
      role="group"
      aria-label="AI explanation language"
    >
      <Languages className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
      {LANGUAGE_OPTIONS.map((opt) => {
        const active = value === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.code)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
              active
                ? 'bg-teal-500/20 text-teal-300 border border-teal-500/35'
                : 'border border-transparent text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
