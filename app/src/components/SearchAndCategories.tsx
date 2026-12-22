import { useEffect, useRef, useState } from "react";
import { Calculator, Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, type CategoryFilter } from "../types";
import { CATEGORY_SHORT_LABEL, CategoryIcon } from "./Icons";

interface SearchAndCategoriesProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedCategory: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  onOpenFilters: () => void;
  onOpenCalculator?: () => void;
  activeFilterCount: number;
  searchPlaceholder?: string;
}

const ALL_CATEGORIES: CategoryFilter[] = ["Todas", ...CATEGORIES];

export function SearchAndCategories({
  search,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onOpenFilters,
  onOpenCalculator,
  activeFilterCount,
  searchPlaceholder = "Buscar receitas...",
}: SearchAndCategoriesProps) {
  const [expanded, setExpanded] = useState(Boolean(search));
  const inputRef = useRef<HTMLInputElement>(null);

  const isExpanded = expanded || search.length > 0;

  useEffect(() => {
    if (expanded) {
      const id = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(id);
    }
  }, [expanded]);

  const handleCloseSearch = () => {
    if (search) {
      onSearchChange("");
      inputRef.current?.focus();
      return;
    }
    setExpanded(false);
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Compact toolbar with smoothly expanding search + calculator + filter button */}
      <div className="relative flex items-center gap-2 h-[48px]">
        {/* Left label fades smoothly as the search pill expands over it */}
        <span
          aria-hidden={isExpanded}
          className={`pointer-events-none select-none absolute left-0 top-1/2 -translate-y-1/2 font-display text-[1.18rem] sm:text-[1.3rem] font-bold text-ink truncate transition-all duration-200 ${
            isExpanded
              ? "opacity-0 -translate-x-2"
              : "opacity-100 translate-x-0"
          }`}
        >
          Explorar
        </span>

        {/* Always-flex-1 right-aligned slot so width transitions from 48px to 100% smoothly */}
        <div className="flex-1 min-w-0 flex justify-end">
          <div
            className={`relative flex items-center h-[48px] rounded-[16px] bg-surface border theme-card-shadow overflow-hidden transition-[width,border-color,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isExpanded
                ? "w-full border-accent/60 ring-2 ring-accent/15"
                : "w-[48px] border-line hover:bg-surface-hi"
            }`}
          >
            {isExpanded ? (
              <>
                <Search
                  className="w-[18px] h-[18px] text-accent-text pointer-events-none shrink-0 ml-3.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="search"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      if (search) {
                        onSearchChange("");
                      } else {
                        setExpanded(false);
                      }
                    }
                  }}
                  onBlur={() => {
                    if (!search.trim()) {
                      setExpanded(false);
                    }
                  }}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full h-full px-2.5 bg-transparent text-ink placeholder:text-ink-muted text-[15px] focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleCloseSearch}
                  aria-label={search ? "Limpar busca" : "Fechar busca"}
                  className="w-10 h-10 mr-1 shrink-0 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hi cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label={searchPlaceholder}
                title="Buscar receitas"
                className="w-full h-full flex items-center justify-center text-ink-soft hover:text-ink cursor-pointer active:scale-95 transition-transform"
              >
                <Search className="w-[19px] h-[19px]" strokeWidth={1.95} />
              </button>
            )}
          </div>
        </div>

        {/* Recipe yield / pan calculator trigger right next to Filters */}
        {onOpenCalculator && (
          <button
            type="button"
            onClick={onOpenCalculator}
            aria-label="Abrir calculadora de receitas"
            title="Calculadora de proporções e formas"
            className="shrink-0 w-[48px] h-[48px] rounded-[16px] bg-surface hover:bg-surface-hi active:scale-95 border border-line text-accent-text flex items-center justify-center transition-all duration-150 cursor-pointer theme-card-shadow"
          >
            <Calculator className="w-[19px] h-[19px]" strokeWidth={1.9} />
          </button>
        )}

        {/* Filter button */}
        <button
          type="button"
          onClick={onOpenFilters}
          aria-label={
            activeFilterCount > 0
              ? `Abrir filtros (${activeFilterCount} ativos)`
              : "Abrir filtros"
          }
          className="relative shrink-0 w-[48px] h-[48px] rounded-[16px] bg-accent hover:bg-accent-hover active:scale-95 text-accent-fg flex items-center justify-center transition-all duration-150 cursor-pointer theme-card-shadow"
        >
          <SlidersHorizontal className="w-[19px] h-[19px]" strokeWidth={2} />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-ink text-canvas text-[10px] font-bold flex items-center justify-center tabular-nums shadow">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Horizontal scrollable category chips */}
      <div
        role="tablist"
        aria-label="Filtrar por categoria"
        className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x"
      >
        {ALL_CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onCategoryChange(category)}
              className={`shrink-0 snap-start w-[76px] sm:w-[90px] min-h-[68px] px-1.5 py-2 rounded-[20px] flex flex-col items-center justify-center gap-1 text-center transition-all duration-150 active:scale-[0.96] cursor-pointer ${
                isActive
                  ? "bg-accent text-accent-fg theme-card-shadow"
                  : "bg-surface hover:bg-surface-hi text-ink-soft border border-line theme-card-shadow"
              }`}
            >
              <CategoryIcon category={category} className="w-[19px] h-[19px] shrink-0" />
              <span className="text-[10.5px] font-medium leading-[1.15] whitespace-pre-line">
                {CATEGORY_SHORT_LABEL[category]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
