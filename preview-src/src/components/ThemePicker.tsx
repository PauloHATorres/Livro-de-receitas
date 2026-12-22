import { useEffect } from "react";
import { Check, X } from "lucide-react";
import { THEME_OPTIONS, type ThemeId } from "../types";

interface ThemePickerProps {
  open: boolean;
  activeTheme: ThemeId;
  onSelect: (theme: ThemeId) => void;
  onClose: () => void;
}

export function ThemePicker({
  open,
  activeTheme,
  onSelect,
  onClose,
}: ThemePickerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4 backdrop-blur-sm animate-backdrop-in"
      style={{ backgroundColor: "var(--c-backdrop)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-picker-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-[30px] sm:rounded-[30px] bg-modal border border-line text-ink p-5 sm:p-6 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pb-2 sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-ink/20" />
        </div>

        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2
              id="theme-picker-title"
              className="font-display text-2xl font-bold text-ink"
            >
              Paleta de cores
            </h2>
            <p className="text-xs text-ink-soft mt-0.5">
              Escolha o visual do seu livro
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar seletor de paleta"
            className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-ink-soft hover:text-ink hover:bg-surface-hi cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {THEME_OPTIONS.map((theme) => {
            const isActive = activeTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelect(theme.id)}
                className={`w-full min-h-[68px] p-3.5 rounded-[20px] flex items-center gap-3.5 text-left transition-all active:scale-[0.99] cursor-pointer border ${
                  isActive
                    ? "bg-surface-hi border-accent"
                    : "bg-surface border-line hover:bg-surface-hi/70"
                }`}
              >
                {/* 3-color preview swatch */}
                <div className="flex items-center -space-x-2 shrink-0" aria-hidden="true">
                  {theme.swatches.map((hex, idx) => (
                    <span
                      key={hex}
                      className="w-8 h-8 rounded-full border-2 border-white shadow-sm"
                      style={{
                        backgroundColor: hex,
                        zIndex: 3 - idx,
                      }}
                    />
                  ))}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[15px] text-ink leading-tight">
                    {theme.name}
                  </p>
                  <p className="text-xs text-ink-soft mt-0.5 truncate">
                    {theme.description}
                  </p>
                </div>

                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    isActive
                      ? "bg-accent text-accent-fg"
                      : "bg-surface-hi text-transparent"
                  }`}
                  aria-hidden="true"
                >
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
