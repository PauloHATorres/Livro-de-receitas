import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowRight, BookOpen, Heart, Palette, RotateCcw } from "lucide-react";
import {
  DEFAULT_FILTERS,
  THEME_OPTIONS,
  type ActiveTab,
  type Collection,
  type FilterState,
  type OwnerProfile,
  type Recipe,
  type SortOption,
  type ThemeId,
} from "./types";
import {
  DEFAULT_PROFILE,
  INITIAL_COLLECTIONS,
} from "./data/seedData";
import { OwnerAvatar } from "./components/OwnerAvatar";
import { SearchAndCategories } from "./components/SearchAndCategories";
import { RecipeCard } from "./components/RecipeCard";
import { BottomNav } from "./components/BottomNav";
import { FilterSheet } from "./components/FilterSheet";
import { CollectionsView } from "./components/CollectionsView";
import { ProfileView } from "./components/ProfileView";
import { RecipeDetailModal } from "./components/RecipeDetailModal";
import { RecipeFormModal } from "./components/RecipeFormModal";
import { RecipeCalculatorModal } from "./components/RecipeCalculatorModal";
import { listRecipes, saveRecipe, favoriteRecipe } from "./utils/recipeApi";
import { RecipeLoader } from "./components/RecipeLoader";
import { ThemePicker } from "./components/ThemePicker";

const STORAGE_KEYS = {
  recipes: "familia_preview_recipes_v1",
  collections: "familia_preview_collections_v1",
  profile: "familia_preview_profile_v1",
  checked: "familia_preview_checked_v1",
  theme: "familia_preview_theme_v2",
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function applyRecipeFilters(
  list: Recipe[],
  filters: FilterState,
  onlyFavorites: boolean
): Recipe[] {
  const q = normalizeText(filters.search.trim());

  const filtered = list.filter((recipe) => {
    if (onlyFavorites && !recipe.isFavorite) return false;
    if (filters.category !== "Todas" && recipe.category !== filters.category) {
      return false;
    }
    if (filters.collectionId && !recipe.collectionIds.includes(filters.collectionId)) {
      return false;
    }
    if (filters.photo === "com_foto" && !recipe.photoUrl) return false;
    if (filters.photo === "sem_foto" && recipe.photoUrl) return false;

    if (q) {
      const haystack = normalizeText(
        [
          recipe.title,
          recipe.author,
          recipe.category,
          recipe.sourceCategory || "",
          recipe.notes || "",
          ...recipe.ingredients,
        ].join(" ")
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sort) {
      case "az":
        return a.title.localeCompare(b.title, "pt-BR");
      case "tempo":
        return (a.prepMinutes || 9999) - (b.prepMinutes || 9999);
      case "avaliacao":
        return (b.rating || 0) - (a.rating || 0) || a.title.localeCompare(b.title, "pt-BR");
      case "antigas":
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case "recentes":
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
  });

  return sorted;
}

function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.category !== "Todas") count += 1;
  if (filters.collectionId) count += 1;
  if (filters.photo !== "todas") count += 1;
  if (filters.sort !== "recentes") count += 1;
  return count;
}

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const writeBusy = useRef(false);
  const metadataRef = useRef(readStorage<Record<string, Pick<Recipe, "collectionIds" | "lastViewedAt" | "cardTone">>>(STORAGE_KEYS.recipes, {}));
  const refreshRecipes = async (signal?: AbortSignal) => {
    const data = await listRecipes(signal);
    if (!signal?.aborted) setRecipes(data.map(r => ({...r, ...metadataRef.current[r.id]})));
    return data;
  };
  const load = async (signal?: AbortSignal) => {
    setLoadState("loading");
    try {
      await refreshRecipes(signal);
      if (!signal?.aborted) setLoadState("ready");
    } catch (e) {
      if (!signal?.aborted) { setLoadError(e instanceof Error ? e.message : "Erro ao carregar."); setLoadState("error"); }
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);
  const [collections, setCollections] = useState<Collection[]>(() =>
    readStorage<Collection[]>(STORAGE_KEYS.collections, INITIAL_COLLECTIONS)
  );
  const [profile, setProfile] = useState<OwnerProfile>(() => {
    const stored = readStorage<OwnerProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE);
    return {
      ...DEFAULT_PROFILE,
      ...stored,
      avatarUrl: stored.avatarUrl || DEFAULT_PROFILE.avatarUrl,
    };
  });
  const [checkedMap, setCheckedMap] = useState<Record<string, number[]>>(() =>
    readStorage<Record<string, number[]>>(STORAGE_KEYS.checked, {})
  );
  const [theme, setTheme] = useState<ThemeId>(() => {
    const stored = readStorage<string>(STORAGE_KEYS.theme, "terracota");
    return THEME_OPTIONS.some((t) => t.id === stored)
      ? (stored as ThemeId)
      : "terracota";
  });

  // Navigation & filters
  const [activeTab, setActiveTab] = useState<ActiveTab>("receitas");
  const [homeFilters, setHomeFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [favFilters, setFavFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [showAllHome, setShowAllHome] = useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(
    null
  );

  // Modals & transient state
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [calcRecipeId, setCalcRecipeId] = useState<string | null>(null);
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [scaleFactors, setScaleFactors] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string>("");
  const [wipeFallback, setWipeFallback] = useState<{
    id: number;
    x: number;
    y: number;
    radius: number;
    color: string;
  } | null>(null);
  const wipeTimerRef = useRef<number | null>(null);
  const themeTriggerOriginRef = useRef<{ x: number; y: number } | null>(null);

  const openThemePickerFromEl = (el: HTMLElement | null) => {
    if (el) {
      const rect = el.getBoundingClientRect();
      themeTriggerOriginRef.current = {
        x: rect.left + rect.width / 2,
        y: rect.bottom,
      };
    } else {
      themeTriggerOriginRef.current = null;
    }
    setThemePickerOpen(true);
  };

  useEffect(() => {
    return () => {
      if (wipeTimerRef.current !== null) {
        window.clearTimeout(wipeTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? "" : prev));
    }, 3000);
  };

  // Sync active theme to document root & meta theme-color
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeStorage(STORAGE_KEYS.theme, theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    const active = THEME_OPTIONS.find((t) => t.id === theme);
    if (meta && active) {
      meta.setAttribute("content", active.swatches[0]);
    }
  }, [theme]);

  // Circular dark-mode-style wipe when switching palettes
  const handleSelectTheme = (nextTheme: ThemeId) => {
    if (nextTheme === theme) {
      setThemePickerOpen(false);
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const origin = themeTriggerOriginRef.current;
    const x = origin?.x ?? window.innerWidth - 38;
    const y = origin?.y ?? 62;
    const endRadius =
      Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      ) + 24;

    const commitTheme = () => {
      document.documentElement.dataset.theme = nextTheme;
      writeStorage(STORAGE_KEYS.theme, nextTheme);
      const meta = document.querySelector('meta[name="theme-color"]');
      const active = THEME_OPTIONS.find((t) => t.id === nextTheme);
      if (meta && active) {
        meta.setAttribute("content", active.swatches[0]);
      }
      flushSync(() => {
        setTheme(nextTheme);
        setThemePickerOpen(false);
      });
    };

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };

    if (prefersReducedMotion) {
      commitTheme();
      return;
    }

    if (typeof docWithVT.startViewTransition === "function") {
      document.documentElement.classList.add("theme-wiping");
      const transition = docWithVT.startViewTransition(commitTheme);

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 920,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {
          // Safe ignore if interrupted by a rapid subsequent tap
        });

      transition.finished.finally(() => {
        document.documentElement.classList.remove("theme-wiping");
      });
      return;
    }

    // Smooth radial wave fallback for browsers without View Transitions API
    const nextColor =
      THEME_OPTIONS.find((t) => t.id === nextTheme)?.swatches[0] || "#FFF7ED";
    if (wipeTimerRef.current !== null) {
      window.clearTimeout(wipeTimerRef.current);
    }
    setWipeFallback({ id: Date.now(), x, y, radius: endRadius, color: nextColor });
    commitTheme();
    wipeTimerRef.current = window.setTimeout(() => {
      setWipeFallback(null);
    }, 980);
  };

  // Only preview-local metadata is persisted; the Apps Script is authoritative.
  useEffect(() => {
    if (loadState !== "ready") return;
    metadataRef.current = Object.fromEntries(recipes.map(r => [r.id, {collectionIds:r.collectionIds,lastViewedAt:r.lastViewedAt,cardTone:r.cardTone}]));
    writeStorage(STORAGE_KEYS.recipes, metadataRef.current);
  }, [recipes, loadState]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.collections, collections);
  }, [collections]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.profile, profile);
  }, [profile]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.checked, checkedMap);
  }, [checkedMap]);

  // Derived lists
  const filteredHomeRecipes = useMemo(
    () => applyRecipeFilters(recipes, homeFilters, false),
    [recipes, homeFilters]
  );

  const filteredFavRecipes = useMemo(
    () => applyRecipeFilters(recipes, favFilters, true),
    [recipes, favFilters]
  );

  const recentRecipes = useMemo(() => {
    return [...recipes]
      .filter((r) => Boolean(r.lastViewedAt))
      .sort(
        (a, b) =>
          new Date(b.lastViewedAt || 0).getTime() -
          new Date(a.lastViewedAt || 0).getTime()
      )
      .slice(0, 3);
  }, [recipes]);

  const homeHasQuery =
    Boolean(homeFilters.search.trim()) || countActiveFilters(homeFilters) > 0;

  const displayedHomeRecipes =
    showAllHome || homeHasQuery
      ? filteredHomeRecipes
      : filteredHomeRecipes.slice(0, 5);

  const activeRecipe = useMemo(
    () => recipes.find((r) => r.id === openRecipeId) || null,
    [recipes, openRecipeId]
  );

  const calcRecipe = useMemo(
    () => recipes.find((r) => r.id === calcRecipeId) || null,
    [recipes, calcRecipeId]
  );

  const currentFilters = activeTab === "favoritas" ? favFilters : homeFilters;
  const setCurrentFilters =
    activeTab === "favoritas" ? setFavFilters : setHomeFilters;
  const currentFilterResultCount =
    activeTab === "favoritas"
      ? filteredFavRecipes.length
      : filteredHomeRecipes.length;

  // Handlers
  const handleOpenRecipe = (recipeId: string) => {
    setOpenRecipeId(recipeId);
    const now = new Date().toISOString();
    setRecipes((prev) =>
      prev.map((r) => (r.id === recipeId ? { ...r, lastViewedAt: now } : r))
    );
  };

  const handleToggleFavorite = async (recipeId: string) => {
    const r = recipes.find(r => r.id === recipeId);
    if (!r || writeBusy.current) return;
    writeBusy.current = true;
    try {
      await favoriteRecipe(recipeId, !r.isFavorite);
      setRecipes(prev => prev.map(item => item.id === recipeId ? {...item, isFavorite: !r.isFavorite} : item));
    } catch (e) { showToast(e instanceof Error ? e.message : "Erro ao atualizar favorita."); }
    finally { writeBusy.current = false; }
  };

  const handleSetRating = async (recipeId: string, rating: number) => {
    const r = recipes.find(r => r.id === recipeId);
    if (!r || writeBusy.current) return;
    writeBusy.current = true;
    const next = {...r, rating: r.rating === rating ? 0 : rating};
    try {
      await saveRecipe(next, r);
      setRecipes(prev => prev.map(item => item.id === recipeId ? {...item, rating: next.rating} : item));
    } catch (e) { showToast(e instanceof Error ? e.message : "Erro ao atualizar avaliação."); }
    finally { writeBusy.current = false; }
  };

  const handleToggleIngredient = (recipeId: string, idx: number) => {
    setCheckedMap((prev) => {
      const current = new Set(prev[recipeId] || []);
      if (current.has(idx)) {
        current.delete(idx);
      } else {
        current.add(idx);
      }
      return { ...prev, [recipeId]: Array.from(current) };
    });
  };

  const handleClearCheckedIngredients = (recipeId: string) => {
    setCheckedMap((prev) => ({ ...prev, [recipeId]: [] }));
  };

  const handleToggleRecipeCollection = (recipeId: string, collectionId: string) => {
    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id !== recipeId) return r;
        const exists = r.collectionIds.includes(collectionId);
        return {
          ...r,
          collectionIds: exists
            ? r.collectionIds.filter((id) => id !== collectionId)
            : [...r.collectionIds, collectionId],
        };
      })
    );
  };

  const handleSaveRecipe = async (
    data: Omit<Recipe, "id" | "createdAt" | "updatedAt" | "isFavorite">,
    existingId?: string
  ) => {
    if (writeBusy.current) throw new Error("Aguarde a operação atual.");
    const original = recipes.find(r => r.id === existingId);
    if (existingId && !original) throw new Error("Receita não encontrada.");
    const now = new Date().toISOString();
    const next: Recipe = {...original, ...data, id: existingId || "", isFavorite:original?.isFavorite || false,
      createdAt:original?.createdAt || now, updatedAt:now};
    writeBusy.current = true;
    try {
      const result = await saveRecipe(next, original);
      if (original) metadataRef.current[original.id] = {collectionIds:data.collectionIds,cardTone:data.cardTone,lastViewedAt:original.lastViewedAt};
      try {
        const fresh = await refreshRecipes();
        const added = !original && (fresh.find(r => r.id === String(result.id || "")) || fresh.find(r => !recipes.some(old => old.id === r.id) && r.title === data.title));
        if (added) {
          setRecipes(prev => prev.map(r => r.id === added.id ? {...r,collectionIds:data.collectionIds,cardTone:data.cardTone} : r));
          setOpenRecipeId(added.id);
        }
        showToast("Receita salva no livro da família.");
      } catch { showToast("Salva no livro. Recarregue a página para atualizar."); }
    } finally { writeBusy.current = false; }
  };

  const handleDeleteRecipe = () => { showToast("Exclusão não está disponível no serviço atual."); };

  const handleCreateCollection = (col: Omit<Collection, "id">) => {
    const newCol: Collection = { ...col, id: `col-${Date.now()}` };
    setCollections((prev) => [...prev, newCol]);
    showToast(`Coleção "${col.name}" criada.`);
  };

  const handleDeleteCollection = (colId: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== colId));
    setRecipes((prev) =>
      prev.map((r) => ({
        ...r,
        collectionIds: r.collectionIds.filter((id) => id !== colId),
      }))
    );
    showToast("Coleção excluída.");
  };

  const handleExportBackup = () => {
    const payload = {
      app: "Livro de Receitas da Família",
      exportedAt: new Date().toISOString(),
      profile,
      collections,
      recipes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `livro-receitas-familia-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (_file: File) => { throw new Error("Importação em lote não está disponível no serviço atual."); };
  const handleResetSamples = () => { void load(); };

  const openNewRecipeForm = () => {
    setEditingRecipe(null);
    setFormOpen(true);
  };

  const openEditRecipeForm = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setFormOpen(true);
  };

  const activeCollectionFilterName = homeFilters.collectionId
    ? collections.find((c) => c.id === homeFilters.collectionId)?.name
    : "";

  const TAB_ORDER: ActiveTab[] = ["receitas", "favoritas", "colecoes", "perfil"];
  const [tabDirection, setTabDirection] = useState<"left" | "right" | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const touchStartRef = useRef<{
    x: number;
    y: number;
    locked: "h" | "v" | null;
    ignored: boolean;
  } | null>(null);

  const navigateToTab = (nextTab: ActiveTab) => {
    if (nextTab === activeTab) return;
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(nextTab);
    setTabDirection(nextIdx > prevIdx ? "right" : "left");
    setActiveTab(nextTab);
    if (nextTab !== "colecoes") {
      setSelectedCollectionId(null);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const anyModalOpen =
    filterSheetOpen ||
    themePickerOpen ||
    Boolean(openRecipeId) ||
    formOpen ||
    calcModalOpen;

  const shouldIgnoreSwipeTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    if (target.closest("input, textarea, select, [role='tablist'], .no-scrollbar")) {
      return true;
    }
    return false;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (anyModalOpen || e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      locked: null,
      ignored: shouldIgnoreSwipeTarget(e.target),
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    if (!start || start.ignored || anyModalOpen || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (!start.locked) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        start.locked = "h";
      } else if (Math.abs(dy) > 12) {
        start.locked = "v";
      }
    }

    if (start.locked === "h") {
      const currentIdx = TAB_ORDER.indexOf(activeTab);
      const atLeftEdge = currentIdx === 0 && dx > 0;
      const atRightEdge = currentIdx === TAB_ORDER.length - 1 && dx < 0;
      const damped = atLeftEdge || atRightEdge ? dx * 0.22 : dx * 0.52;
      setSwipeOffset(Math.max(-90, Math.min(90, damped)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.ignored || start.locked !== "h" || anyModalOpen) {
      setSwipeOffset(0);
      return;
    }

    const endTouch = e.changedTouches[0];
    const dx = endTouch ? endTouch.clientX - start.x : 0;
    const currentIdx = TAB_ORDER.indexOf(activeTab);

    setSwipeOffset(0);

    if (dx <= -62 && currentIdx < TAB_ORDER.length - 1) {
      navigateToTab(TAB_ORDER[currentIdx + 1]);
    } else if (dx >= 62 && currentIdx > 0) {
      navigateToTab(TAB_ORDER[currentIdx - 1]);
    }
  };

  const tabAnimClass =
    swipeOffset !== 0
      ? ""
      : tabDirection === "right"
        ? "animate-tab-from-right"
        : tabDirection === "left"
          ? "animate-tab-from-left"
          : "";

  return (
    <div className="min-h-dvh bg-canvas text-ink pb-32 overflow-x-clip">
      {/* Main responsive editorial container with horizontal swipe between tabs */}
      <main
        className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStartRef.current = null;
          setSwipeOffset(0);
        }}
      >
        <div
          key={activeTab}
          className={tabAnimClass}
          style={
            swipeOffset !== 0
              ? {
                  transform: `translate3d(${swipeOffset}px, 0, 0)`,
                  transition: "none",
                }
              : undefined
          }
        >
        {loadState !== "ready" ? (
          loadState === "loading" ? <RecipeLoader /> :
          <div role="alert" className="rounded-2xl bg-surface border border-line p-6 text-center">
            <p>Não foi possível carregar suas receitas.</p><p className="text-sm text-ink-soft mt-2">{loadError}</p>
            <button type="button" className="mt-4 rounded-full bg-accent text-accent-fg px-5 py-3" onClick={() => void load()}>Tentar novamente</button>
          </div>
        ) : <>
        <p className="text-xs text-ink-muted text-center mb-4">Preview • Alterações em receitas são salvas no livro real.</p>
        {/* ==================== HOME (RECEITAS) ==================== */}
        {activeTab === "receitas" && (
          <div className="space-y-5 sm:space-y-7">
            {/* Clean editorial header: avatar + Livro de Receitas + palette trigger */}
            <header className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => navigateToTab("perfil")}
                aria-label="Abrir perfil do livro"
                className="flex items-center gap-3.5 min-w-0 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-full pr-2"
              >
                <div className="shrink-0 transition-transform group-active:scale-95">
                  <OwnerAvatar name={profile.name} avatarUrl={profile.avatarUrl} />
                </div>
                <div className="min-w-0 text-left">
                  <h1 className="font-display font-bold text-[1.45rem] sm:text-[1.78rem] leading-[1.08] tracking-[-0.015em] text-ink truncate">
                    Livro de Receitas
                  </h1>
                  <p className="mt-0.5 text-[13.5px] sm:text-[14.5px] text-accent-text flex items-center gap-1.5 leading-none">
                    <span>por</span>
                    <span className="font-script text-[1.28rem] sm:text-[1.42rem] leading-none text-accent-text truncate">
                      {profile.name}
                    </span>
                    <span aria-hidden="true" className="text-accent text-[12px]">
                      ♡
                    </span>
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => openThemePickerFromEl(e.currentTarget)}
                aria-label="Mudar paleta de cores"
                title="Mudar paleta de cores"
                className="w-11 h-11 rounded-full bg-surface hover:bg-surface-hi border border-line text-accent-text flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all theme-card-shadow"
              >
                <Palette className="w-5 h-5" strokeWidth={1.9} />
              </button>
            </header>

            {/* Expandable search + calculator + filter button + horizontal category icons */}
            <SearchAndCategories
              search={homeFilters.search}
              onSearchChange={(value) =>
                setHomeFilters((prev) => ({ ...prev, search: value }))
              }
              selectedCategory={homeFilters.category}
              onCategoryChange={(category) =>
                setHomeFilters((prev) => ({ ...prev, category }))
              }
              onOpenFilters={() => setFilterSheetOpen(true)}
              onOpenCalculator={() => {
                setCalcRecipeId(null);
                setCalcModalOpen(true);
              }}
              activeFilterCount={countActiveFilters(homeFilters)}
            />

            {/* Active filter reset summary */}
            {homeHasQuery && (
              <div className="flex flex-wrap items-center justify-between gap-3 -mt-2 text-xs text-ink-soft">
                <p className="tabular-nums">
                  {filteredHomeRecipes.length}{" "}
                  {filteredHomeRecipes.length === 1
                    ? "receita encontrada"
                    : "receitas encontradas"}
                  {homeFilters.category !== "Todas"
                    ? ` · ${homeFilters.category}`
                    : ""}
                  {activeCollectionFilterName
                    ? ` · ${activeCollectionFilterName}`
                    : ""}
                  {homeFilters.photo === "com_foto"
                    ? " · Com foto"
                    : homeFilters.photo === "sem_foto"
                      ? " · Sem foto"
                      : ""}
                </p>
                <button
                  type="button"
                  onClick={() => setHomeFilters(DEFAULT_FILTERS)}
                  className="inline-flex items-center gap-1 text-accent-text hover:text-ink font-semibold cursor-pointer min-h-[36px] px-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              </div>
            )}

            {/* Main recipe list */}
            <section aria-labelledby="home-recipes-heading" className="space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <h2
                    id="home-recipes-heading"
                    className="font-display text-[1.55rem] sm:text-[1.95rem] font-bold text-ink leading-tight truncate"
                  >
                    Minhas Receitas
                  </h2>
                  <span className="text-xs text-ink-muted tabular-nums shrink-0">
                    {filteredHomeRecipes.length}
                  </span>
                </div>

                {filteredHomeRecipes.length > 5 && !homeHasQuery && (
                  <button
                    type="button"
                    onClick={() => setShowAllHome((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-sm font-medium text-accent-text hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{showAllHome ? "Ver menos" : "Ver todas"}</span>
                    <ArrowRight
                      className={`w-4 h-4 transition-transform ${
                        showAllHome ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}
              </div>

              {displayedHomeRecipes.length === 0 ? (
                <div className="rounded-[28px] bg-surface border border-line p-10 text-center theme-card-shadow">
                  <div className="w-16 h-16 rounded-[20px] bg-surface-hi text-accent-text flex items-center justify-center mx-auto mb-4">
                    <BookOpen className="w-7 h-7" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-ink">
                    Nenhuma receita encontrada
                  </h3>
                  <p className="mt-2 text-sm text-ink-soft max-w-sm mx-auto">
                    Tente buscar por outro ingrediente ou limpe os filtros para ver todo o livro da família.
                  </p>
                  <button
                    type="button"
                    onClick={() => setHomeFilters(DEFAULT_FILTERS)}
                    className="mt-5 min-h-[46px] px-5 rounded-full bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer"
                  >
                    Limpar busca e filtros
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                  {displayedHomeRecipes.map((recipe, idx) => (
                    <RecipeCard
                      key={recipe.id}
                      recipe={recipe}
                      onOpen={handleOpenRecipe}
                      onToggleFavorite={handleToggleFavorite}
                      fallbackTone={idx % 3 === 2 ? "terracotta" : "cream"}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Recent recipes section as native horizontal snap carousel on mobile */}
            {!homeHasQuery && recentRecipes.length > 0 && (
              <section aria-labelledby="recent-recipes-heading" className="pt-1 space-y-3">
                <h2
                  id="recent-recipes-heading"
                  className="font-display text-[1.35rem] sm:text-2xl font-bold text-ink"
                >
                  Vistas recentemente
                </h2>
                <div className="flex sm:grid sm:grid-cols-3 gap-2.5 sm:gap-3 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
                  {recentRecipes.map((rec) => (
                    <button
                      key={`recent-${rec.id}`}
                      type="button"
                      onClick={() => handleOpenRecipe(rec.id)}
                      className="shrink-0 w-[216px] sm:w-auto snap-start rounded-[20px] bg-surface hover:bg-surface-hi/70 active:scale-[0.98] border border-line p-3.5 text-left transition-all cursor-pointer min-h-[84px] flex flex-col justify-between theme-card-shadow"
                    >
                      <span className="text-[10.5px] font-semibold tracking-[0.08em] uppercase text-accent-text truncate">
                        {rec.category}
                      </span>
                      <span className="font-display text-[1.05rem] font-bold text-ink leading-snug mt-0.5 line-clamp-1">
                        {rec.title}
                      </span>
                      <span className="text-[11.5px] text-ink-soft mt-1 tabular-nums truncate">
                        {rec.author} · {rec.prepTime}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ==================== FAVORITAS ==================== */}
        {activeTab === "favoritas" && (
          <div className="space-y-6 sm:space-y-7">
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-[2.1rem] sm:text-4xl font-bold text-ink leading-tight">
                  Favoritos
                </h1>
                <p className="text-[15px] text-ink-soft mt-1">
                  Suas receitas salvas com carinho
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="fav-sort" className="text-xs text-ink-soft shrink-0">
                  Ordenar:
                </label>
                <select
                  id="fav-sort"
                  value={favFilters.sort}
                  onChange={(e) =>
                    setFavFilters((prev) => ({
                      ...prev,
                      sort: e.target.value as SortOption,
                    }))
                  }
                  className="h-11 px-3.5 rounded-2xl bg-surface border border-line text-ink text-sm focus:outline-none focus:border-accent theme-card-shadow"
                >
                  <option value="recentes">Mais recentes</option>
                  <option value="az">Nome (A–Z)</option>
                  <option value="tempo">Menor tempo</option>
                  <option value="avaliacao">Melhor avaliação</option>
                  <option value="antigas">Mais antigas</option>
                </select>
              </div>
            </header>

            <SearchAndCategories
              search={favFilters.search}
              onSearchChange={(value) =>
                setFavFilters((prev) => ({ ...prev, search: value }))
              }
              selectedCategory={favFilters.category}
              onCategoryChange={(category) =>
                setFavFilters((prev) => ({ ...prev, category }))
              }
              onOpenFilters={() => setFilterSheetOpen(true)}
              onOpenCalculator={() => {
                setCalcRecipeId(null);
                setCalcModalOpen(true);
              }}
              activeFilterCount={countActiveFilters(favFilters)}
              searchPlaceholder="Buscar nas favoritas..."
            />

            {filteredFavRecipes.length === 0 ? (
              <div className="rounded-[28px] bg-surface border border-line p-10 text-center theme-card-shadow">
                <div className="w-16 h-16 rounded-[20px] bg-surface-hi text-accent-text flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-7 h-7" />
                </div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  {recipes.some((r) => r.isFavorite)
                    ? "Nenhuma favorita combina com o filtro"
                    : "Ainda não há receitas favoritas"}
                </h2>
                <p className="mt-2 text-sm text-ink-soft max-w-sm mx-auto">
                  {recipes.some((r) => r.isFavorite)
                    ? "Tente limpar a busca ou escolher outra categoria."
                    : "Toque no coração de uma receita para deixá-la sempre por perto aqui."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (recipes.some((r) => r.isFavorite)) {
                      setFavFilters(DEFAULT_FILTERS);
                    } else {
                      setActiveTab("receitas");
                    }
                  }}
                  className="mt-5 min-h-[46px] px-5 rounded-full bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer"
                >
                  {recipes.some((r) => r.isFavorite)
                    ? "Limpar filtros"
                    : "Explorar receitas"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredFavRecipes.map((recipe, idx) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    onOpen={handleOpenRecipe}
                    onToggleFavorite={handleToggleFavorite}
                    fallbackTone={idx % 2 === 0 ? "cream" : "terracotta"}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== COLEÇÕES ==================== */}
        {activeTab === "colecoes" && (
          <CollectionsView
            collections={collections}
            recipes={recipes}
            selectedCollectionId={selectedCollectionId}
            onSelectCollection={setSelectedCollectionId}
            onOpenRecipe={handleOpenRecipe}
            onToggleFavorite={handleToggleFavorite}
            onCreateCollection={handleCreateCollection}
            onDeleteCollection={handleDeleteCollection}
          />
        )}

        {/* ==================== PERFIL ==================== */}
        {activeTab === "perfil" && (
          <ProfileView
            profile={profile}
            recipes={recipes}
            collections={collections}
            activeTheme={theme}
            onOpenThemePicker={openThemePickerFromEl}
            onUpdateProfile={setProfile}
            onOpenCollection={(colId) => {
              setSelectedCollectionId(colId);
              setActiveTab("colecoes");
            }}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetSamples={handleResetSamples}
          />
        )}
        </>}
        </div>
      </main>

      {/* Floating Frosted Glass Bottom Navigation */}
      {loadState === "ready" && <BottomNav
        activeTab={activeTab}
        onSelectTab={navigateToTab}
        onNewRecipe={openNewRecipeForm}
        formOpen={formOpen}
      />}

      {/* Modals & Sheets */}
      <ThemePicker
        open={themePickerOpen}
        activeTheme={theme}
        onSelect={handleSelectTheme}
        onClose={() => setThemePickerOpen(false)}
      />

      <FilterSheet
        open={filterSheetOpen}
        filters={currentFilters}
        collections={collections}
        onChange={setCurrentFilters}
        onClose={() => setFilterSheetOpen(false)}
        resultCount={currentFilterResultCount}
      />

      <RecipeDetailModal
        recipe={activeRecipe}
        collections={collections}
        ownerName={profile.name}
        checkedIndices={activeRecipe ? checkedMap[activeRecipe.id] || [] : []}
        scaleFactor={activeRecipe ? scaleFactors[activeRecipe.id] || 1 : 1}
        onResetScale={() => {
          if (!activeRecipe) return;
          setScaleFactors((prev) => ({ ...prev, [activeRecipe.id]: 1 }));
        }}
        onClose={() => setOpenRecipeId(null)}
        onToggleFavorite={handleToggleFavorite}
        onSetRating={handleSetRating}
        onToggleIngredient={handleToggleIngredient}
        onClearCheckedIngredients={handleClearCheckedIngredients}
        onToggleRecipeCollection={handleToggleRecipeCollection}
        onEdit={openEditRecipeForm}
        onOpenCalculator={(rec) => {
          setCalcRecipeId(rec.id);
          setCalcModalOpen(true);
        }}
        onDelete={handleDeleteRecipe}
      />

      <RecipeFormModal
        open={formOpen}
        editingRecipe={editingRecipe}
        defaultAuthor={profile.name}
        collections={collections}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveRecipe}
      />

      <RecipeCalculatorModal
        open={calcModalOpen}
        recipe={calcRecipe}
        recipes={recipes}
        scaleFactors={scaleFactors}
        initialFactor={calcRecipe ? scaleFactors[calcRecipe.id] || 1 : 1}
        onApply={(recipeId, factor, openAfter) => {
          setScaleFactors((prev) => ({ ...prev, [recipeId]: factor }));
          if (openAfter) {
            setOpenRecipeId(recipeId);
          }
          showToast("Medidas ajustadas para leitura.");
        }}
        onClose={() => {
          setCalcModalOpen(false);
          setCalcRecipeId(null);
        }}
      />

      {/* Fallback radial wipe layer for browsers without View Transitions */}
      {wipeFallback && (
        <div
          key={wipeFallback.id}
          aria-hidden="true"
          className="fixed inset-0 z-[120] pointer-events-none theme-wipe-fallback-layer"
          style={
            {
              backgroundColor: wipeFallback.color,
              "--wipe-x": `${wipeFallback.x}px`,
              "--wipe-y": `${wipeFallback.y}px`,
              "--wipe-r": `${wipeFallback.radius}px`,
            } as React.CSSProperties
          }
        />
      )}

      {/* Subtle polite toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-[80] px-5 py-3 rounded-full bg-ink text-canvas text-sm font-semibold shadow-2xl whitespace-nowrap max-w-[calc(100vw-32px)] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
