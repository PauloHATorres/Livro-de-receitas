import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calculator,
  Check,
  Clock,
  FileDown,
  Heart,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
  User,
  Utensils,
} from "lucide-react";
import type { Collection, Recipe } from "../types";
import { RecipePlaceholderIcon } from "./Icons";
import { formatFactor, scaleIngredientLine } from "../utils/recipeScale";
import { exportRecipeToPdf } from "../utils/pdfExport";
import { ConfirmDialog } from "./ConfirmDialog";

interface RecipeDetailModalProps {
  recipe: Recipe | null;
  collections: Collection[];
  ownerName: string;
  checkedIndices: number[];
  scaleFactor: number;
  onResetScale: () => void;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onSetRating: (id: string, rating: number) => void;
  onToggleIngredient: (recipeId: string, index: number) => void;
  onClearCheckedIngredients: (recipeId: string) => void;
  onToggleRecipeCollection: (recipeId: string, collectionId: string) => void;
  onEdit: (recipe: Recipe) => void;
  onOpenCalculator: (recipe: Recipe) => void;
  onDelete: (id: string) => void;
}

export function RecipeDetailModal({
  recipe,
  collections,
  ownerName,
  checkedIndices,
  scaleFactor,
  onResetScale,
  onClose,
  onToggleFavorite,
  onSetRating,
  onToggleIngredient,
  onClearCheckedIngredients,
  onToggleRecipeCollection,
  onEdit,
  onOpenCalculator,
  onDelete,
}: RecipeDetailModalProps) {
  const [imgError, setImgError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<string>("");
  const [pdfBusy, setPdfBusy] = useState(false);

  useEffect(() => {
    setImgError(false);
    setPdfStatus("");
  }, [recipe?.id]);

  useEffect(() => {
    if (!recipe) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !confirmDelete) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [recipe, confirmDelete, onClose]);

  if (!recipe) return null;

  const hasPhoto = Boolean(recipe.photoUrl && !imgError);
  const checkedSet = new Set(checkedIndices);
  const isScaled = Math.abs(scaleFactor - 1) > 0.01;

  const handleDownloadPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    setPdfStatus("Preparando PDF…");
    try {
      const result = await exportRecipeToPdf(recipe, ownerName, scaleFactor);
      setPdfStatus(recipe.photoUrl && !result.photoIncluded ? "PDF baixado. A foto estava indisponível." : "PDF baixado com sucesso.");
      window.setTimeout(() => setPdfStatus(""), 2800);
    } catch {
      setPdfStatus("Não foi possível gerar o PDF.");
    } finally { setPdfBusy(false); }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto backdrop-blur-sm"
      style={{ backgroundColor: "var(--c-backdrop)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-detail-title"
    >
      <div className="min-h-dvh w-full max-w-3xl mx-auto sm:py-8 sm:px-4">
        {/* Reading-first light sheet */}
        <div
          className="sm:rounded-[34px] overflow-hidden shadow-2xl min-h-dvh sm:min-h-0"
          style={{
            backgroundColor: "var(--c-detail-sheet)",
            color: "var(--c-detail-ink)",
          }}
        >
          {/* Top navigation bar inside reading sheet */}
          <div
            className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 h-16 backdrop-blur-md border-b border-black/8"
            style={{ backgroundColor: "var(--c-detail-sheet)" }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Voltar para a lista"
              className="min-h-[44px] px-2 -ml-2 rounded-full inline-flex items-center gap-2 text-sm font-semibold hover:bg-black/6 cursor-pointer"
              style={{ color: "var(--c-detail-soft)" }}
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Voltar</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onToggleFavorite(recipe.id)}
                aria-pressed={recipe.isFavorite}
                aria-label={
                  recipe.isFavorite
                    ? "Remover das favoritas"
                    : "Adicionar às favoritas"
                }
                style={
                  recipe.isFavorite
                    ? {
                        backgroundColor: "var(--c-detail-accent-soft)",
                        color: "var(--c-detail-accent)",
                      }
                    : { color: "var(--c-detail-soft)" }
                }
                className="w-11 h-11 rounded-full flex items-center justify-center transition-colors hover:bg-black/6 cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 ${recipe.isFavorite ? "fill-current" : ""}`}
                />
              </button>
              <button
                type="button"
                onClick={() => onEdit(recipe)}
                aria-label="Editar receita"
                style={{ color: "var(--c-detail-soft)" }}
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-black/6 cursor-pointer"
              >
                <Pencil className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Optional real recipe photo (never AI-filled) */}
          {hasPhoto ? (
            <div
              className="w-full h-60 sm:h-80 overflow-hidden"
              style={{ backgroundColor: "var(--c-detail-well)" }}
            >
              <img
                src={recipe.photoUrl}
                alt={`Foto da receita ${recipe.title}`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover recipe-photo-natural"
              />
            </div>
          ) : (
            <div className="px-6 sm:px-10 pt-8">
              <div
                className="w-14 h-14 rounded-[18px] flex items-center justify-center"
                style={{
                  backgroundColor: "var(--c-detail-accent-soft)",
                  color: "var(--c-detail-accent)",
                }}
              >
                <RecipePlaceholderIcon category={recipe.category} className="w-7 h-7" />
              </div>
            </div>
          )}

          {/* Reading content */}
          <div className="px-6 sm:px-10 pt-6 pb-12 space-y-8">
            {/* Title & Metadata */}
            <header>
              <p
                className="text-xs font-semibold tracking-[0.1em] uppercase"
                style={{ color: "var(--c-detail-accent)" }}
              >
                {recipe.category}
              </p>
              <h1
                id="recipe-detail-title"
                className="font-display text-3xl sm:text-[2.6rem] font-bold leading-[1.15] mt-2 text-balance"
                style={{ color: "var(--c-detail-ink)" }}
              >
                {recipe.title}
              </h1>

              {/* Metadata row */}
              <div
                className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm"
                style={{ color: "var(--c-detail-soft)" }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-4 h-4" style={{ color: "var(--c-detail-accent)" }} />
                  <span>{recipe.author || "Família"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-4 h-4" style={{ color: "var(--c-detail-accent)" }} />
                  <span>{recipe.prepTime || "Não informado"}</span>
                </span>
                {recipe.yieldText && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Utensils className="w-4 h-4" style={{ color: "var(--c-detail-accent)" }} />
                    <span>{recipe.yieldText}</span>
                  </span>
                )}
              </div>

              {/* Interactive star rating */}
              <div className="mt-4 flex items-center gap-2">
                <div
                  className="inline-flex items-center"
                  role="group"
                  aria-label="Avaliar receita"
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= recipe.rating;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => onSetRating(recipe.id, star)}
                        aria-label={`Avaliar com ${star} ${
                          star === 1 ? "estrela" : "estrelas"
                        }`}
                        aria-pressed={filled}
                        className="w-10 h-10 -ml-1 first:ml-0 flex items-center justify-center rounded-full hover:bg-black/6 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${filled ? "fill-current" : ""}`}
                          style={{
                            color: filled
                              ? "var(--c-detail-accent)"
                              : "var(--c-detail-muted)",
                          }}
                          strokeWidth={1.6}
                        />
                      </button>
                    );
                  })}
                </div>
                <span
                  className="text-xs font-medium tabular-nums"
                  style={{ color: "var(--c-detail-soft)" }}
                >
                  {recipe.rating > 0 ? `${recipe.rating} de 5` : "Sem avaliação"}
                </span>
              </div>

              {/* Compact 3-column mobile action strip */}
              <div className="mt-5 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onOpenCalculator(recipe)}
                  className="min-h-[52px] px-2 rounded-2xl bg-accent hover:bg-accent-hover active:scale-[0.97] text-accent-fg text-xs sm:text-sm font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer"
                >
                  <Calculator className="w-4 h-4 shrink-0" />
                  <span className="truncate">Ajustar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(recipe)}
                  style={{
                    backgroundColor: "var(--c-detail-well)",
                    color: "var(--c-detail-ink)",
                  }}
                  className="min-h-[52px] px-2 rounded-2xl hover:brightness-95 active:scale-[0.97] text-xs sm:text-sm font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer"
                >
                  <Pencil
                    className="w-4 h-4 shrink-0"
                    style={{ color: "var(--c-detail-accent)" }}
                  />
                  <span className="truncate">Editar</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={pdfBusy}
                  aria-busy={pdfBusy}
                  style={{
                    backgroundColor: "var(--c-detail-ink)",
                    color: "#FFFFFF",
                  }}
                  className="min-h-[52px] px-2 rounded-2xl hover:opacity-90 active:scale-[0.97] text-xs sm:text-sm font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer"
                >
                  <FileDown className="w-4 h-4 shrink-0" />
                  <span className="truncate">{pdfBusy ? "Preparando…" : "Baixar PDF"}</span>
                </button>
              </div>

              {pdfStatus && (
                <p
                  role="status"
                  className="mt-2.5 text-xs font-medium"
                  style={{ color: "var(--c-detail-accent)" }}
                >
                  {pdfStatus}
                </p>
              )}

              {isScaled && (
                <div
                  className="mt-4 p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3"
                  style={{
                    backgroundColor: "var(--c-detail-accent-soft)",
                    borderColor: "var(--c-detail-accent)",
                  }}
                >
                  <p
                    className="text-sm font-medium tabular-nums"
                    style={{ color: "var(--c-detail-ink)" }}
                  >
                    Exibindo medidas ajustadas em{" "}
                    <strong>{formatFactor(scaleFactor)}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={onResetScale}
                    style={{
                      backgroundColor: "var(--c-detail-sheet)",
                      color: "var(--c-detail-accent)",
                      borderColor: "var(--c-detail-accent)",
                    }}
                    className="min-h-[38px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Voltar ao original</span>
                  </button>
                </div>
              )}
            </header>

            <hr className="border-black/10" />

            {/* Ingredients checklist */}
            <section>
              <div className="flex items-end justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <h2
                    className="font-display text-2xl sm:text-[1.7rem] font-bold"
                    style={{ color: "var(--c-detail-ink)" }}
                  >
                    Ingredientes
                  </h2>
                  <p
                    className="text-xs mt-0.5 tabular-nums"
                    style={{ color: "var(--c-detail-soft)" }}
                  >
                    {checkedIndices.length} de {recipe.ingredients.length} separados
                  </p>
                  {/* Visual prep progress bar */}
                  <div className="mt-2 h-1.5 w-full max-w-[200px] rounded-full bg-black/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        backgroundColor: "var(--c-detail-accent)",
                        width: `${
                          recipe.ingredients.length > 0
                            ? Math.round(
                                (checkedIndices.length / recipe.ingredients.length) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
                {checkedIndices.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onClearCheckedIngredients(recipe.id)}
                    style={{ color: "var(--c-detail-accent)" }}
                    className="min-h-[40px] px-3 rounded-full text-xs font-semibold hover:bg-black/5 cursor-pointer"
                  >
                    Desmarcar todos
                  </button>
                )}
              </div>

              <ul className="divide-y divide-black/8">
                {recipe.ingredients.map((item, idx) => {
                  const isChecked = checkedSet.has(idx);
                  const scaled = scaleIngredientLine(item, scaleFactor);
                  return (
                    <li key={`${idx}-${item}`}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isChecked}
                        onClick={() => onToggleIngredient(recipe.id, idx)}
                        className="w-full min-h-[52px] py-3 flex items-center gap-4 text-left group cursor-pointer"
                      >
                        <span
                          aria-hidden="true"
                          style={
                            isChecked
                              ? {
                                  backgroundColor: "var(--c-detail-accent)",
                                  borderColor: "var(--c-detail-accent)",
                                  color: "#FFFFFF",
                                }
                              : {
                                  borderColor: "var(--c-detail-muted)",
                                }
                          }
                          className="w-6 h-6 rounded-lg shrink-0 flex items-center justify-center transition-colors border-2 bg-transparent"
                        >
                          {isChecked && <Check className="w-4 h-4" strokeWidth={2.8} />}
                        </span>
                        <span
                          className={`text-[16px] leading-snug transition-colors ${
                            isChecked ? "line-through" : ""
                          }`}
                          style={{
                            color: isChecked
                              ? "var(--c-detail-muted)"
                              : "var(--c-detail-ink)",
                          }}
                        >
                          {scaled.scaled}
                          {isScaled && scaled.hasQuantity && (
                            <span
                              className="ml-2 text-xs font-normal"
                              style={{ color: "var(--c-detail-muted)" }}
                            >
                              (orig.: {scaled.original})
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <hr className="border-black/10" />

            {/* Preparation steps */}
            <section>
              <h2
                className="font-display text-2xl sm:text-[1.7rem] font-bold mb-5"
                style={{ color: "var(--c-detail-ink)" }}
              >
                Modo de Preparo
              </h2>
              <ol className="space-y-6">
                {recipe.steps.map((step, idx) => (
                  <li key={`${idx}-${step.slice(0, 12)}`} className="flex gap-4">
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: "var(--c-detail-accent-soft)",
                        color: "var(--c-detail-accent)",
                      }}
                      className="w-8 h-8 rounded-full font-display font-bold text-[15px] flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                    >
                      {idx + 1}
                    </span>
                    <p
                      className="text-[16px] leading-[1.72] max-w-[65ch]"
                      style={{ color: "var(--c-detail-soft)" }}
                    >
                      {step}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Notes */}
            {recipe.notes && recipe.notes.trim() && (
              <section
                className="rounded-[24px] border border-black/8 p-6"
                style={{ backgroundColor: "var(--c-detail-well)" }}
              >
                <h2
                  className="font-display text-xl font-bold mb-2"
                  style={{ color: "var(--c-detail-ink)" }}
                >
                  Observações
                </h2>
                <p
                  className="text-[15px] leading-[1.7] max-w-[65ch]"
                  style={{ color: "var(--c-detail-soft)" }}
                >
                  {recipe.notes}
                </p>
              </section>
            )}

            {/* Quick collection membership */}
            {collections.length > 0 && (
              <section>
                <h2
                  className="text-xs font-semibold tracking-[0.08em] uppercase mb-3"
                  style={{ color: "var(--c-detail-soft)" }}
                >
                  Guardar nas coleções
                </h2>
                <div className="flex flex-wrap gap-2">
                  {collections.map((col) => {
                    const active = recipe.collectionIds.includes(col.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onToggleRecipeCollection(recipe.id, col.id)}
                        style={
                          active
                            ? {
                                backgroundColor: "var(--c-detail-ink)",
                                color: "#FFFFFF",
                              }
                            : {
                                backgroundColor: "var(--c-detail-well)",
                                color: "var(--c-detail-soft)",
                              }
                        }
                        className="min-h-[42px] px-4 rounded-full text-sm font-medium transition-all hover:brightness-95 cursor-pointer"
                      >
                        {col.name}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Excluir esta receita?"
        description={`Tem certeza que deseja excluir "${recipe.title}" do livro da família? Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir receita"
        destructive
        onConfirm={() => {
          onDelete(recipe.id);
          setConfirmDelete(false);
          onClose();
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
