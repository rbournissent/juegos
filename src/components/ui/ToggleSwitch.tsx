export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  accent?: 'indigo' | 'emerald' | 'amber';
}

const ACCENT_BG: Record<NonNullable<ToggleSwitchProps['accent']>, string> = {
  indigo: 'peer-checked:bg-indigo-600',
  emerald: 'peer-checked:bg-emerald-500',
  amber: 'peer-checked:bg-amber-500',
};

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  accent = 'indigo',
}: ToggleSwitchProps) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
      {(label || description) && (
        <div className="min-w-0">
          {label && (
            <span className="font-semibold text-xs text-slate-900 dark:text-white block">
              {label}
            </span>
          )}
          {description && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
              {description}
            </span>
          )}
        </div>
      )}
      <span className="relative inline-flex items-center shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <span
          className={`w-11 h-6 bg-slate-300 dark:bg-slate-700 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-slate-300 dark:after:border-transparent after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5 ${ACCENT_BG[accent]}`}
        />
      </span>
    </label>
  );
}
