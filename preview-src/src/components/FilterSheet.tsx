import { useEffect } from "react";
import { X } from "lucide-react";
import {
  CATEGORIES,
  DEFAULT_FILTERS,
  type Collection,
  type FilterState,
  type PhotoFilter,
  type SortOption,
} from "../types";

interface FilterSheetProps {
  open: boolean;
  filters: FilterState;
  collections: Collection[];
  onChange: (next: FilterState) => void;
  onClose: () => void;
  resultCount: number;
}

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "recentes", label: "Mais recentes" },
  { value: "az", label: "Nome (A–Z)" },
  { value: "tempo", label: "Menor tempo" },
  { value: "avaliacao", label: "Melhor avaliação" },
  { value: "antigas", label: "Mais antigas" },
];

const PHOTO_OPTIONS: Array<{ value: PhotoFilter; label: string }> = [
  { value: "todas", label: "Todas" },
  { value: "com_foto", label: "Com foto" },
  { value: "sem_foto", label: "Sem foto" },
];

export function FilterSheet({
  open,
  filters,
  collections,
  onChange,
  onClose,
  resultCount,
}: FilterSheetProps) {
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
      style={{ backgroundColor: "var(--c-backdrop)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="filter-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] bg-modal border border-line text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle for mobile */}
        <div className="flex justify-center pt-3 sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-ink/20" />
        </div>

        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-line">
          <h2
            id="filter-sheet-title"
            className="font-display text-2xl font-bold text-ink"
          >
            Filtrar e Ordenar
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar filtros"
            className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-ink-soft hover:text-ink hover:bg-surface-hi cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Ordenação */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.08em] uppercase text-accent-text mb-3">
              Ordenar por
            </h3>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((opt) => {
                const active = filters.sort === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...filters, sort: opt.value })}
                    className={`min-h-[42px] px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-accent text-accent-fg"
                        : "bg-surface text-ink-soft hover:bg-surface-hi border border-line"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Categoria */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.08em] uppercase text-accent-text mb-3">
              Categoria
            </h3>
            <div className="flex flex-wrap gap-2">
              {(["Todas", ...CATEGORIES] as const).map((cat) => {
                const active = filters.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...filters, category: cat })}
                    className={`min-h-[42px] px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-accent text-accent-fg"
                        : "bg-surface text-ink-soft hover:bg-surface-hi border border-line"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Coleção */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.08em] uppercase text-accent-text mb-3">
              Coleção
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!filters.collectionId}
                onClick={() => onChange({ ...filters, collectionId: "" })}
                className={`min-h-[42px] px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  !filters.collectionId
                    ? "bg-accent text-accent-fg"
                    : "bg-surface text-ink-soft hover:bg-surface-hi border border-line"
                }`}
              >
                Qualquer coleção
              </button>
              {collections.map((col) => {
                const active = filters.collectionId === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...filters, collectionId: col.id })}
                    className={`min-h-[42px] px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-accent text-accent-fg"
                        : "bg-surface text-ink-soft hover:bg-surface-hi border border-line"
                    }`}
                  >
                    {col.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fotografia */}
          <div>
            <h3 className="text-xs font-semibold tracking-[0.08em] uppercase text-accent-text mb-3">
              Fotografia
            </h3>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-[18px] bg-surface-hi border border-line">
              {PHOTO_OPTIONS.map((opt) => {
                const active = filters.photo === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...filters, photo: opt.value })}
                    className={`min-h-[42px] rounded-[14px] text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-accent text-accent-fg"
                        : "text-ink-soft hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky footer actions */}
        <div className="px-6 py-4 pb-safe border-t border-line flex items-center gap-3 bg-modal">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_FILTERS, search: filters.search })}
            className="min-h-[48px] px-5 rounded-full bg-surface-hi hover:brightness-95 text-ink text-sm font-semibold transition-colors cursor-pointer"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-5 rounded-full bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold transition-colors cursor-pointer tabular-nums"
          >
            Ver {resultCount} {resultCount === 1 ? "receita" : "receitas"}
          </button>
        </div>
      </div>
    </div>
  );
}
