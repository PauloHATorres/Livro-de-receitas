import { useState } from "react";
import { ArrowLeft, Plus, Trash2, X } from "lucide-react";
import type {
  CardTone,
  Collection,
  CollectionIconKey,
  Recipe,
} from "../types";
import { CollectionIcon } from "./Icons";
import { RecipeCard } from "./RecipeCard";
import { ConfirmDialog } from "./ConfirmDialog";

interface CollectionsViewProps {
  collections: Collection[];
  recipes: Recipe[];
  selectedCollectionId: string | null;
  onSelectCollection: (id: string | null) => void;
  onOpenRecipe: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onCreateCollection: (col: Omit<Collection, "id">) => void;
  onDeleteCollection: (id: string) => void;
}

const ICON_OPTIONS: Array<{ key: CollectionIconKey; label: string }> = [
  { key: "utensils", label: "Mesa" },
  { key: "cake", label: "Doces" },
  { key: "wheat", label: "Pães" },
  { key: "leaf", label: "Leves" },
  { key: "sparkles", label: "Festas" },
  { key: "heart", label: "Família" },
  { key: "coffee", label: "Café" },
  { key: "book", label: "Caderno" },
];

const TONE_OPTIONS: Array<{ key: CardTone; label: string; colorVar: string }> = [
  { key: "cream", label: "Claro", colorVar: "var(--c-card-light)" },
  { key: "terracotta", label: "Destaque", colorVar: "var(--c-card-feature)" },
  { key: "cocoa", label: "Suave", colorVar: "var(--c-card-alt)" },
];

export function CollectionsView({
  collections,
  recipes,
  selectedCollectionId,
  onSelectCollection,
  onOpenRecipe,
  onToggleFavorite,
  onCreateCollection,
  onDeleteCollection,
}: CollectionsViewProps) {
  const [showNewModal, setShowNewModal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<CollectionIconKey>("book");
  const [tone, setTone] = useState<CardTone>("terracotta");
  const [error, setError] = useState("");

  const activeCollection = selectedCollectionId
    ? collections.find((c) => c.id === selectedCollectionId) || null
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Informe um nome para a coleção.");
      return;
    }
    onCreateCollection({
      name: trimmed,
      description: description.trim() || "Receitas reunidas com carinho",
      icon,
      tone,
    });
    setName("");
    setDescription("");
    setIcon("book");
    setTone("terracotta");
    setError("");
    setShowNewModal(false);
  };

  if (activeCollection) {
    const colRecipes = recipes.filter((r) =>
      r.collectionIds.includes(activeCollection.id)
    );
    return (
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onSelectCollection(null)}
              className="inline-flex items-center gap-2 min-h-[44px] -ml-2 px-2 text-sm font-medium text-accent-text hover:text-ink transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Todas as coleções</span>
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink mt-1 text-balance">
              {activeCollection.name}
            </h1>
            <p className="text-[15px] text-ink-soft mt-1.5">
              {activeCollection.description} ·{" "}
              <span className="tabular-nums">
                {colRecipes.length}{" "}
                {colRecipes.length === 1 ? "receita" : "receitas"}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setConfirmDeleteId(activeCollection.id)}
            aria-label={`Excluir coleção ${activeCollection.name}`}
            className="w-11 h-11 rounded-full bg-surface hover:bg-surface-hi text-ink-soft hover:text-ink flex items-center justify-center shrink-0 cursor-pointer border border-line theme-card-shadow"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {colRecipes.length === 0 ? (
          <div className="rounded-[28px] bg-surface border border-line p-10 text-center theme-card-shadow">
            <div className="w-16 h-16 rounded-[20px] bg-surface-hi text-accent-text flex items-center justify-center mx-auto mb-4">
              <CollectionIcon icon={activeCollection.icon} className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Nenhuma receita aqui ainda
            </h2>
            <p className="mt-2 text-sm text-ink-soft max-w-sm mx-auto">
              Abra qualquer receita ou edite seu cadastro para incluí-la em{" "}
              {activeCollection.name}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {colRecipes.map((recipe, idx) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onOpen={onOpenRecipe}
                onToggleFavorite={onToggleFavorite}
                fallbackTone={idx % 2 === 0 ? "cream" : "terracotta"}
              />
            ))}
          </div>
        )}

        <ConfirmDialog
          open={Boolean(confirmDeleteId)}
          title="Excluir coleção?"
          description="A coleção será removida, mas suas receitas continuarão salvas normalmente no livro."
          confirmLabel="Excluir coleção"
          destructive
          onConfirm={() => {
            if (confirmDeleteId) {
              onDeleteCollection(confirmDeleteId);
              onSelectCollection(null);
            }
            setConfirmDeleteId(null);
          }}
          onCancel={() => setConfirmDeleteId(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[2rem] sm:text-4xl font-bold text-ink leading-tight">
            Coleções
          </h1>
          <p className="text-[15px] text-ink-soft mt-1">
            Receitas organizadas por ocasião e memória
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="min-h-[44px] px-4 rounded-full bg-surface hover:bg-surface-hi border border-line text-ink text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer theme-card-shadow"
        >
          <Plus className="w-4 h-4 text-accent-text" />
          <span>Nova coleção</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {collections.map((col) => {
          const count = recipes.filter((r) =>
            r.collectionIds.includes(col.id)
          ).length;

          const surfaceClass =
            col.tone === "cream"
              ? "card-tone-light"
              : col.tone === "terracotta"
                ? "card-tone-feature"
                : "card-tone-alt";

          const iconStyle: React.CSSProperties =
            col.tone === "cream"
              ? {
                  backgroundColor: "var(--c-card-light-emblem)",
                  color: "var(--c-card-light-kicker)",
                }
              : col.tone === "terracotta"
                ? {
                    backgroundColor: "var(--c-card-feature-emblem)",
                    color: "var(--c-card-feature-ink)",
                  }
                : {
                    backgroundColor: "var(--c-card-alt-emblem)",
                    color: "var(--c-card-alt-kicker)",
                  };

          const metaColor =
            col.tone === "cream"
              ? "var(--c-card-light-meta)"
              : col.tone === "terracotta"
                ? "var(--c-card-feature-meta)"
                : "var(--c-card-alt-meta)";

          return (
            <button
              key={col.id}
              type="button"
              onClick={() => onSelectCollection(col.id)}
              className={`group relative overflow-hidden rounded-[22px] sm:rounded-[26px] p-4 sm:p-5 text-left min-h-[142px] sm:min-h-[164px] flex flex-col justify-between transition-all duration-150 active:scale-[0.97] cursor-pointer theme-card-shadow ${surfaceClass}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  style={iconStyle}
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] sm:rounded-[16px] flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.05]"
                >
                  <CollectionIcon icon={col.icon} className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <span
                  style={{ color: metaColor }}
                  className="text-[11px] font-semibold tabular-nums"
                >
                  {count}
                </span>
              </div>

              <div className="mt-4">
                <h2 className="font-display text-[1.18rem] sm:text-2xl font-bold leading-[1.18] text-balance">
                  {col.name}
                </h2>
                <p
                  style={{ color: metaColor }}
                  className="text-[11.5px] sm:text-sm mt-1 line-clamp-2 leading-snug"
                >
                  {col.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Create collection dialog */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-sm sm:p-4"
          style={{ backgroundColor: "var(--c-backdrop)" }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-collection-title"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-[32px] sm:rounded-[32px] bg-modal border border-line text-ink p-6 pb-safe shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2
                id="new-collection-title"
                className="font-display text-2xl font-bold text-ink"
              >
                Nova coleção
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                aria-label="Fechar"
                className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-ink-soft hover:text-ink hover:bg-surface-hi cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label
                htmlFor="col-name"
                className="block text-sm font-medium text-ink-soft mb-1.5"
              >
                Nome da coleção
              </label>
              <input
                id="col-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Ex.: Café da Manhã"
                className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
              />
              {error && (
                <p
                  className="mt-1.5 text-xs font-medium"
                  style={{ color: "var(--c-danger-text)" }}
                >
                  {error}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="col-desc"
                className="block text-sm font-medium text-ink-soft mb-1.5"
              >
                Descrição curta
              </label>
              <input
                id="col-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex.: Pães, bolos e geleias para acordar bem"
                className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-ink-soft mb-2">
                Cor do card
              </span>
              <div className="grid grid-cols-3 gap-2">
                {TONE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={tone === opt.key}
                    onClick={() => setTone(opt.key)}
                    className={`min-h-[44px] px-3 rounded-2xl flex items-center gap-2 text-sm cursor-pointer border transition-colors ${
                      tone === opt.key
                        ? "border-accent bg-surface-hi text-ink font-medium"
                        : "border-line bg-surface text-ink-soft"
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: opt.colorVar }}
                    />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-ink-soft mb-2">
                Ícone
              </span>
              <div className="grid grid-cols-4 gap-2">
                {ICON_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={icon === opt.key}
                    onClick={() => setIcon(opt.key)}
                    className={`min-h-[52px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] cursor-pointer transition-colors ${
                      icon === opt.key
                        ? "bg-accent text-accent-fg font-medium"
                        : "bg-surface text-ink-soft hover:bg-surface-hi border border-line"
                    }`}
                  >
                    <CollectionIcon icon={opt.key} className="w-4 h-4" />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="min-h-[48px] px-5 rounded-full bg-surface-hi text-ink text-sm font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[48px] rounded-full bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer"
              >
                Criar coleção
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
