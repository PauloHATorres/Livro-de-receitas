import { transcribeRecipe } from "../utils/recipeApi";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Check,
  Loader2,
  Plus,
  ScanText,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  type CardTone,
  type Category,
  type Collection,
  type Recipe,
} from "../types";
import {
  compressImageToDataUrl,
  fileToTranscriptionPayload,
} from "../utils/imageUtils";
import { ConfirmDialog } from "./ConfirmDialog";

interface RecipeFormModalProps {
  open: boolean;
  editingRecipe: Recipe | null;
  defaultAuthor: string;
  collections: Collection[];
  onClose: () => void;
  onSave: (
    data: Omit<Recipe, "id" | "createdAt" | "updatedAt" | "isFavorite">,
    existingId?: string
  ) => Promise<void>;
}

interface DraftState {
  title: string;
  category: Category;
  author: string;
  prepTime: string;
  prepMinutes: string;
  yieldText: string;
  yieldCount: string;
  yieldUnit: string;
  rating: number;
  photoUrl: string;
  cardTone: CardTone;
  collectionIds: string[];
  ingredients: string[];
  steps: string[];
  notes: string;
}

function buildInitialDraft(
  editingRecipe: Recipe | null,
  defaultAuthor: string
): DraftState {
  if (editingRecipe) {
    return {
      title: editingRecipe.title,
      category: editingRecipe.category,
      author: editingRecipe.author,
      prepTime: editingRecipe.prepTime,
      prepMinutes: editingRecipe.prepMinutes ? String(editingRecipe.prepMinutes) : "",
      yieldText: editingRecipe.yieldText,
      yieldCount: editingRecipe.yieldCount ? String(editingRecipe.yieldCount) : "",
      yieldUnit: editingRecipe.yieldUnit,
      rating: editingRecipe.rating,
      photoUrl: editingRecipe.photoUrl || "",
      cardTone: editingRecipe.cardTone || "terracotta",
      collectionIds: [...editingRecipe.collectionIds],
      ingredients:
        editingRecipe.ingredients.length > 0 ? [...editingRecipe.ingredients] : [""],
      steps: editingRecipe.steps.length > 0 ? [...editingRecipe.steps] : [""],
      notes: editingRecipe.notes || "",
    };
  }
  return {
    title: "",
    category: "Pratos Principais",
    author: defaultAuthor || "Mamãe",
    prepTime: "",
    prepMinutes: "",
    yieldText: "",
    yieldCount: "",
    yieldUnit: "porções",
    rating: 0,
    photoUrl: "",
    cardTone: "terracotta",
    collectionIds: [],
    ingredients: [""],
    steps: [""],
    notes: "",
  };
}

function inferMinutes(text: string): number {
  const lower = text.toLowerCase();
  let total = 0;
  const hMatch = lower.match(/(\d+)\s*h/);
  const mMatch = lower.match(/(\d+)\s*m/);
  if (hMatch) total += Number(hMatch[1]) * 60;
  if (mMatch) total += Number(mMatch[1]);
  if (!hMatch && !mMatch) {
    const bare = lower.match(/^(\d+)$/);
    if (bare) total = Number(bare[1]);
  }
  return total;
}

const LIQUID_ROW_COUNT = 11;

/**
 * Start offsets (0..1) for each row: random each call, but smooth from row to
 * row (two sine waves with random phases), so neighbours move together and
 * the edge bends instead of breaking.
 */
function rowOffsets(count: number): number[] {
  const a = Math.random() * Math.PI * 2;
  const b = Math.random() * Math.PI * 2;
  const raw = Array.from(
    { length: count },
    (_, i) => 0.65 * Math.sin(a + i * 0.62) + 0.35 * Math.sin(b + i * 1.45)
  );
  const lo = Math.min(...raw);
  const hi = Math.max(...raw);
  return raw.map((v) => (hi === lo ? 0.5 : (v - lo) / (hi - lo)));
}

export function RecipeFormModal({
  open,
  editingRecipe,
  defaultAuthor,
  collections,
  onClose,
  onSave,
}: RecipeFormModalProps) {
  const [draft, setDraft] = useState<DraftState>(() =>
    buildInitialDraft(editingRecipe, defaultAuthor)
  );
  const [initialSnapshot, setInitialSnapshot] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showUnsavedConfirm, setShowUnsavedConfirm] = useState(false);

  // Transcription state
  const [isSaving,setIsSaving] = useState(false);
  const [saveError,setSaveError] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeError, setTranscribeError] = useState("");
  const [transcribeSuccess, setTranscribeSuccess] = useState("");

  // Quick bulk ingredient paste toggle
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [isClosing, setIsClosing] = useState(false);
  const [liquidOffsets, setLiquidOffsets] = useState<number[]>(() =>
    rowOffsets(LIQUID_ROW_COUNT)
  );

  const photoInputRef = useRef<HTMLInputElement>(null);
  const notebookInputRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setIsClosing(false);
    setLiquidOffsets(rowOffsets(LIQUID_ROW_COUNT));
    const initial = buildInitialDraft(editingRecipe, defaultAuthor);
    setDraft(initial);
    setInitialSnapshot(JSON.stringify(initial));
    setErrors({});
    setTranscribeError("");
    setTranscribeSuccess("");
    setShowUnsavedConfirm(false);
    setBulkMode(false);
    setBulkText("");
  }, [open, editingRecipe, defaultAuthor]);

  const animateClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 250);
  };

  const liquidRowProps = (index: number) => {
    const offset = liquidOffsets[index] ?? 0;
    const enterDelay = Math.round(offset * 460);
    const exitDelay = Math.round((1 - offset) * 140);
    const xShift = Math.round((offset - 0.5) * 76);
    const yShift = Math.round(30 + offset * 48);
    return {
      className: isClosing ? "liquid-row-out" : "liquid-row-in",
      style: {
        "--liquid-delay": `${enterDelay}ms`,
        "--liquid-exit-delay": `${exitDelay}ms`,
        "--liquid-x": `${xShift}px`,
        "--liquid-y": `${yShift}px`,
      } as React.CSSProperties,
    };
  };

  const isDirty = useMemo(() => {
    if (!initialSnapshot) return false;
    return JSON.stringify(draft) !== initialSnapshot;
  }, [draft, initialSnapshot]);

  const requestClose = () => {
    if (isDirty) {
      setShowUnsavedConfirm(true);
    } else {
      animateClose();
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !showUnsavedConfirm) {
        requestClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!open) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 960, 0.8);
      setDraft((prev) => ({ ...prev, photoUrl: dataUrl }));
    } catch {
      setErrors((prev) => ({
        ...prev,
        photo: "Não foi possível carregar essa imagem. Tente outro arquivo.",
      }));
    } finally {
      e.target.value = "";
    }
  };

  const handleNotebookTranscribe = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTranscribeError("");
    setTranscribeSuccess("");
    setIsTranscribing(true);

    try {
      const payload = await fileToTranscriptionPayload(file);
      const rec = await transcribeRecipe(payload);
      setDraft((prev) => ({
        ...prev,
        title: rec.title || prev.title,
        category:
          rec.category && CATEGORIES.includes(rec.category)
            ? rec.category
            : prev.category,
        author: rec.author || prev.author,
        prepTime: rec.prepTime || prev.prepTime,
        prepMinutes:
          rec.prepMinutes && rec.prepMinutes > 0
            ? String(rec.prepMinutes)
            : prev.prepMinutes,
        yieldText: rec.yieldText || prev.yieldText,
        yieldCount:
          rec.yieldCount && rec.yieldCount > 0
            ? String(rec.yieldCount)
            : prev.yieldCount,
        yieldUnit: rec.yieldUnit || prev.yieldUnit,
        ingredients:
          rec.ingredients && rec.ingredients.length > 0
            ? rec.ingredients
            : prev.ingredients,
        steps: rec.steps && rec.steps.length > 0 ? rec.steps : prev.steps,
        notes: rec.notes || prev.notes,
      }));
      setErrors({});
      setTranscribeSuccess(
        "Campos preenchidos pela leitura da foto. Revise antes de salvar."
      );
    } catch (err) {
      setTranscribeError(
        err instanceof Error
          ? err.message
          : "Erro ao enviar a foto para transcrição."
      );
    } finally {
      setIsTranscribing(false);
      e.target.value = "";
    }
  };

  const applyBulkIngredients = () => {
    const parsed = bulkText
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean);
    if (parsed.length > 0) {
      setDraft((prev) => ({ ...prev, ingredients: parsed }));
    }
    setBulkMode(false);
    setBulkText("");
  };

  const toggleCollection = (colId: string) => {
    setDraft((prev) => ({
      ...prev,
      collectionIds: prev.collectionIds.includes(colId)
        ? prev.collectionIds.filter((id) => id !== colId)
        : [...prev.collectionIds, colId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const cleanTitle = draft.title.trim();
    const cleanIngredients = draft.ingredients.map((s) => s.trim()).filter(Boolean);
    const cleanSteps = draft.steps.map((s) => s.trim()).filter(Boolean);

    if (!cleanTitle) {
      nextErrors.title = "Informe o nome da receita.";
    }
    if (cleanIngredients.length === 0) {
      nextErrors.ingredients = "Adicione pelo menos um ingrediente.";
    }
    if (cleanSteps.length === 0) {
      nextErrors.steps = "Adicione pelo menos uma etapa no modo de preparo.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const minutesNum =
      Number(draft.prepMinutes) > 0
        ? Math.round(Number(draft.prepMinutes))
        : inferMinutes(draft.prepTime);

    const yieldNum = Number(String(draft.yieldCount).replace(",", "."));
    const safeYieldCount = Number.isFinite(yieldNum) && yieldNum > 0 ? yieldNum : 0;

    if (isSaving) return;
    setIsSaving(true); setSaveError("");
    try { await onSave(
      {
        title: cleanTitle,
        category: draft.category,
        author: draft.author.trim() || defaultAuthor || "Família",
        prepTime:
          draft.prepTime.trim() || (minutesNum > 0 ? `${minutesNum}min` : ""),
        prepMinutes: minutesNum,
        yieldText:
          draft.yieldText.trim() ||
          (safeYieldCount > 0 ? `${safeYieldCount} ${draft.yieldUnit || "porções"}` : ""),
        yieldCount: safeYieldCount,
        yieldUnit: draft.yieldUnit.trim() || "porções",
        rating: draft.rating,
        photoUrl: draft.photoUrl || undefined,
        cardTone: draft.cardTone,
        collectionIds: draft.collectionIds,
        ingredients: cleanIngredients,
        steps: cleanSteps,
        notes: draft.notes.trim() || undefined,
      },
      editingRecipe?.id
    );
    animateClose();
    } catch (e) { setSaveError(e instanceof Error ? e.message : "Não foi possível salvar."); } finally { setIsSaving(false); }
  };

  return (
    <div
      className={`fixed inset-0 z-[55] overflow-y-auto backdrop-blur-sm ${
        isClosing ? "animate-backdrop-out" : "animate-backdrop-in"
      }`}
      style={{ backgroundColor: "var(--c-backdrop)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-form-title"
    >
      <div className="min-h-dvh w-full max-w-2xl mx-auto sm:py-8 sm:px-4">
        {saveError && <p role="alert" className="p-3 text-center text-red-700">{saveError}</p>}
        <form
          onSubmit={handleSubmit}
          noValidate
          className={`bg-modal text-ink sm:rounded-[34px] border border-line shadow-2xl overflow-hidden min-h-dvh sm:min-h-0 flex flex-col ${
            isClosing ? "animate-form-emerge-out" : "animate-form-emerge-in"
          }`}
        >
          {/* Sticky Header */}
          <div className="sticky top-0 z-20 flex items-center justify-between px-5 sm:px-7 h-16 bg-modal/95 backdrop-blur-md border-b border-line">
            <h1
              id="recipe-form-title"
              className="font-display text-2xl font-bold text-ink"
            >
              {editingRecipe ? "Editar Receita" : "Nova Receita"}
            </h1>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Fechar formulário"
              className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-ink-soft hover:text-ink hover:bg-surface-hi cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-7 space-y-7 flex-1">
            {/* Subtle auxiliary AI transcription section */}
            <section
              {...liquidRowProps(0)}
              className={`rounded-[24px] bg-surface border border-line p-5 theme-card-shadow ${liquidRowProps(0).className}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                    <ScanText className="w-4 h-4 text-accent-text shrink-0" />
                    <span>Importar receita do caderno</span>
                  </h2>
                  <p className="text-xs leading-relaxed text-ink-soft">
                    Envie uma foto e deixe a IA preencher os campos para você revisar.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => notebookInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-full bg-surface-hi hover:brightness-95 disabled:opacity-60 border border-line text-ink text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-accent-text" />
                      <span>Lendo foto...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4 text-accent-text" />
                      <span>Enviar foto</span>
                    </>
                  )}
                </button>
                <input
                  ref={notebookInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleNotebookTranscribe}
                  className="sr-only"
                />
              </div>

              {transcribeError && (
                <p
                  role="alert"
                  className="mt-3 text-xs font-medium"
                  style={{ color: "var(--c-danger-text)" }}
                >
                  {transcribeError}
                </p>
              )}
              {transcribeSuccess && (
                <p
                  role="status"
                  className="mt-3 text-xs font-medium text-accent-text inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{transcribeSuccess}</span>
                </p>
              )}
            </section>

            {/* Basic Info */}
            <div className="space-y-4">
              <div
                style={liquidRowProps(1).style}
                className={liquidRowProps(1).className}
              >
                <label
                  htmlFor="rec-title"
                  className="block text-sm font-medium text-ink-soft mb-1.5"
                >
                  Nome da receita *
                </label>
                <input
                  id="rec-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, title: e.target.value }));
                    if (errors.title) setErrors((p) => ({ ...p, title: "" }));
                  }}
                  placeholder="Ex.: Bolo de Cenoura com Calda"
                  className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
                />
                {errors.title && (
                  <p
                    className="mt-1.5 text-xs font-medium"
                    style={{ color: "var(--c-danger-text)" }}
                  >
                    {errors.title}
                  </p>
                )}
              </div>

              <div
                style={liquidRowProps(2).style}
                className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${liquidRowProps(2).className}`}
              >
                <div>
                  <label
                    htmlFor="rec-category"
                    className="block text-sm font-medium text-ink-soft mb-1.5"
                  >
                    Categoria
                  </label>
                  <select
                    id="rec-category"
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        category: e.target.value as Category,
                      }))
                    }
                    className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink focus:outline-none focus:border-accent"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rec-author"
                    className="block text-sm font-medium text-ink-soft mb-1.5"
                  >
                    Autor / Origem
                  </label>
                  <input
                    id="rec-author"
                    type="text"
                    value={draft.author}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, author: e.target.value }))
                    }
                    placeholder="Ex.: Mamãe, Vó Nair..."
                    className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div
                style={liquidRowProps(3).style}
                className={`grid grid-cols-2 sm:grid-cols-3 gap-4 ${liquidRowProps(3).className}`}
              >
                <div>
                  <label
                    htmlFor="rec-time"
                    className="block text-sm font-medium text-ink-soft mb-1.5"
                  >
                    Tempo
                  </label>
                  <input
                    id="rec-time"
                    type="text"
                    value={draft.prepTime}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, prepTime: e.target.value }))
                    }
                    placeholder="Ex.: 50min"
                    className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rec-yield-count"
                    className="block text-sm font-medium text-ink-soft mb-1.5"
                  >
                    Rendimento (nº)
                  </label>
                  <input
                    id="rec-yield-count"
                    type="number"
                    min="0"
                    step="0.5"
                    value={draft.yieldCount}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, yieldCount: e.target.value }))
                    }
                    placeholder="8"
                    className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent tabular-nums"
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label
                    htmlFor="rec-yield-unit"
                    className="block text-sm font-medium text-ink-soft mb-1.5"
                  >
                    Unidade
                  </label>
                  <input
                    id="rec-yield-unit"
                    type="text"
                    value={draft.yieldUnit}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        yieldUnit: e.target.value,
                        yieldText: p.yieldCount
                          ? `${p.yieldCount} ${e.target.value}`
                          : p.yieldText,
                      }))
                    }
                    placeholder="porções"
                    className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Rating */}
              <div
                style={liquidRowProps(4).style}
                className={`flex items-center justify-between gap-4 pt-1 ${liquidRowProps(4).className}`}
              >
                <span className="text-sm font-medium text-ink-soft">
                  Avaliação da família
                </span>
                <div className="inline-flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          rating: p.rating === star ? 0 : star,
                        }))
                      }
                      aria-label={`${star} ${star === 1 ? "estrela" : "estrelas"}`}
                      className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-hi cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= draft.rating
                            ? "fill-accent text-accent"
                            : "text-ink-muted/60"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Real photo slot + Card tone when no photo */}
            <div
              style={liquidRowProps(5).style}
              className={`space-y-3 ${liquidRowProps(5).className}`}
            >
              <span className="block text-sm font-medium text-ink-soft">
                Foto do prato (opcional)
              </span>

              {draft.photoUrl ? (
                <div className="relative rounded-[22px] overflow-hidden bg-surface border border-line h-44 sm:h-52">
                  <img
                    src={draft.photoUrl}
                    alt="Prévia da foto enviada"
                    className="w-full h-full object-cover recipe-photo-natural"
                  />
                  <div className="absolute bottom-3 right-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="min-h-[40px] px-3.5 rounded-full bg-black/70 text-white text-xs font-semibold cursor-pointer backdrop-blur-sm"
                    >
                      Trocar foto
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, photoUrl: "" }))}
                      aria-label="Remover foto"
                      className="w-10 h-10 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer backdrop-blur-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="w-full min-h-[76px] rounded-[22px] border border-dashed border-line bg-surface hover:bg-surface-hi/70 text-ink-soft text-sm font-medium flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Camera className="w-5 h-5 text-accent-text" />
                    <span>Adicionar foto do celular ou computador</span>
                  </button>

                  <div>
                    <span className="block text-xs text-ink-soft mb-2">
                      Cor do card quando estiver sem foto
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: "terracotta", label: "Destaque", colorVar: "var(--c-card-feature)" },
                          { id: "cream", label: "Claro", colorVar: "var(--c-card-light)" },
                          { id: "cocoa", label: "Suave", colorVar: "var(--c-card-alt)" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={draft.cardTone === opt.id}
                          onClick={() =>
                            setDraft((p) => ({ ...p, cardTone: opt.id }))
                          }
                          className={`min-h-[42px] px-3 rounded-2xl flex items-center justify-center gap-2 text-xs font-medium cursor-pointer border ${
                            draft.cardTone === opt.id
                              ? "border-accent bg-surface-hi text-ink"
                              : "border-line bg-surface text-ink-soft"
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: opt.colorVar }}
                          />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
              {errors.photo && (
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--c-danger-text)" }}
                >
                  {errors.photo}
                </p>
              )}
            </div>

            {/* Collections */}
            {collections.length > 0 && (
              <div
                style={liquidRowProps(6).style}
                className={liquidRowProps(6).className}
              >
                <span className="block text-sm font-medium text-ink-soft mb-2">
                  Coleções
                </span>
                <div className="flex flex-wrap gap-2">
                  {collections.map((col) => {
                    const active = draft.collectionIds.includes(col.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCollection(col.id)}
                        className={`min-h-[40px] px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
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
            )}

            {/* Ingredients */}
            <div
              style={liquidRowProps(7).style}
              className={`space-y-3 ${liquidRowProps(7).className}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-ink">
                  Ingredientes *
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (!bulkMode) {
                      setBulkText(draft.ingredients.filter(Boolean).join("\n"));
                    }
                    setBulkMode((prev) => !prev);
                  }}
                  className="text-xs font-semibold text-accent-text hover:underline cursor-pointer min-h-[36px] px-2"
                >
                  {bulkMode ? "Editar em lista" : "Colar vários de uma vez"}
                </button>
              </div>

              {bulkMode ? (
                <div className="space-y-2">
                  <textarea
                    rows={5}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder="Um ingrediente por linha..."
                    className="w-full p-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted text-sm leading-relaxed focus:outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={applyBulkIngredients}
                    className="min-h-[42px] px-4 rounded-full bg-accent text-accent-fg text-xs font-semibold cursor-pointer"
                  >
                    Aplicar lista
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {draft.ingredients.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const next = [...draft.ingredients];
                          next[idx] = e.target.value;
                          setDraft((p) => ({ ...p, ingredients: next }));
                          if (errors.ingredients) {
                            setErrors((p) => ({ ...p, ingredients: "" }));
                          }
                        }}
                        placeholder={`Ingrediente ${idx + 1} (ex.: 2 xícaras de farinha)`}
                        className="flex-1 min-w-0 h-11 px-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted text-sm focus:outline-none focus:border-accent"
                      />
                      {draft.ingredients.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = draft.ingredients.filter((_, i) => i !== idx);
                            setDraft((p) => ({ ...p, ingredients: next }));
                          }}
                          aria-label={`Remover ingrediente ${idx + 1}`}
                          className="w-11 h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hi shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        ingredients: [...p.ingredients, ""],
                      }))
                    }
                    className="min-h-[42px] px-4 rounded-full bg-surface hover:bg-surface-hi border border-line text-accent-text text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Adicionar ingrediente</span>
                  </button>
                </div>
              )}
              {errors.ingredients && (
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--c-danger-text)" }}
                >
                  {errors.ingredients}
                </p>
              )}
            </div>

            {/* Steps */}
            <div
              style={liquidRowProps(8).style}
              className={`space-y-3 ${liquidRowProps(8).className}`}
            >
              <h2 className="font-display text-xl font-bold text-ink">
                Modo de Preparo *
              </h2>
              <div className="space-y-3">
                {draft.steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 rounded-full bg-surface-hi text-accent-text text-xs font-bold flex items-center justify-center shrink-0 mt-2.5 tabular-nums"
                    >
                      {idx + 1}
                    </span>
                    <textarea
                      rows={2}
                      value={step}
                      onChange={(e) => {
                        const next = [...draft.steps];
                        next[idx] = e.target.value;
                        setDraft((p) => ({ ...p, steps: next }));
                        if (errors.steps) {
                          setErrors((p) => ({ ...p, steps: "" }));
                        }
                      }}
                      placeholder={`Descreva o passo ${idx + 1}...`}
                      className="flex-1 min-w-0 p-3.5 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted text-sm leading-relaxed focus:outline-none focus:border-accent"
                    />
                    {draft.steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = draft.steps.filter((_, i) => i !== idx);
                          setDraft((p) => ({ ...p, steps: next }));
                        }}
                        aria-label={`Remover etapa ${idx + 1}`}
                        className="w-11 h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hi shrink-0 cursor-pointer mt-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({ ...p, steps: [...p.steps, ""] }))
                  }
                  className="min-h-[42px] px-4 rounded-full bg-surface hover:bg-surface-hi border border-line text-accent-text text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar etapa</span>
                </button>
              </div>
              {errors.steps && (
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--c-danger-text)" }}
                >
                  {errors.steps}
                </p>
              )}
            </div>

            {/* Notes */}
            <div
              style={liquidRowProps(9).style}
              className={liquidRowProps(9).className}
            >
              <label
                htmlFor="rec-notes"
                className="block font-display text-xl font-bold text-ink mb-2"
              >
                Observações
              </label>
              <textarea
                id="rec-notes"
                rows={3}
                value={draft.notes}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, notes: e.target.value }))
                }
                placeholder="Dicas da família, substituições, segredinhos de forno..."
                className="w-full p-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted text-sm leading-relaxed focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Sticky footer save bar */}
          <div
            style={liquidRowProps(10).style}
            className={`sticky bottom-0 z-20 px-5 sm:px-7 py-4 pb-safe bg-modal/95 backdrop-blur-md border-t border-line flex items-center gap-3 ${liquidRowProps(10).className}`}
          >
            <button
              type="button"
              onClick={requestClose}
              className="min-h-[48px] px-5 rounded-full bg-surface-hi text-ink text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit" disabled={isSaving}
              className="flex-1 min-h-[48px] px-6 rounded-full bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer"
            >
              {editingRecipe ? "Salvar alterações" : "Guardar receita"}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={showUnsavedConfirm}
        title="Descartar alterações?"
        description="Você tem mudanças não salvas nesta receita. Se sair agora, elas serão perdidas."
        confirmLabel="Descartar"
        cancelLabel="Continuar editando"
        destructive
        onConfirm={() => {
          setShowUnsavedConfirm(false);
          animateClose();
        }}
        onCancel={() => setShowUnsavedConfirm(false)}
      />
    </div>
  );
}
