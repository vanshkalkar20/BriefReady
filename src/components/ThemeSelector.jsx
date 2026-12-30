import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeContext.jsx';

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'System', Icon: Monitor },
];

export default function ThemeSelector() {
  const { preference, systemTheme, setPreference } = useTheme();

  function handleKeyDown(event, currentIndex) {
    let nextIndex = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % THEME_OPTIONS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length;
    }
    if (nextIndex === -1) return;

    event.preventDefault();
    const nextOption = THEME_OPTIONS[nextIndex];
    setPreference(nextOption.id);
    const group = event.currentTarget.parentElement;
    const buttons = group?.querySelectorAll('[role="radio"]');
    buttons?.[nextIndex]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className="inline-flex shrink-0 items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-subtle)] p-0.5"
    >
      {THEME_OPTIONS.map(({ id, label, Icon }, index) => {
        const isSelected = preference === id;
        const tooltip =
          id === 'system'
            ? `System theme (currently ${systemTheme})`
            : `${label} theme`;

        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={tooltip}
            title={tooltip}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => setPreference(id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition sm:px-2.5 ${
              isSelected
                ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] shadow-xs ring-1 ring-[var(--color-border)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
