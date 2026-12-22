import { useState } from "react";
import { Clock, Heart, Star, User } from "lucide-react";
import type { CardTone, Recipe } from "../types";
import { RecipePlaceholderIcon } from "./Icons";

interface RecipeCardProps {
  recipe: Recipe;
  onOpen: (recipeId: string) => void;
  onToggleFavorite: (recipeId: string) => void;
  fallbackTone?: CardTone;
}

export function RecipeCard({
  recipe,
  onOpen,
  onToggleFavorite,
  fallbackTone,
}: RecipeCardProps) {
  const [imgError, setImgError] = useState(false);
  const hasPhoto = Boolean(recipe.photoUrl && !imgError);
  const tone: CardTone = hasPhoto
    ? "cream"
    : recipe.cardTone || fallbackTone || "terracotta";

  const isCream = tone === "cream";
  const isTerracotta = tone === "terracotta";

  const cardSurfaceClass = isCream
    ? "card-tone-light"
    : isTerracotta
      ? "card-tone-feature"
      : "card-tone-alt";

  const kickerColor = isCream
    ? "var(--c-card-light-kicker)"
    : isTerracotta
      ? "var(--c-card-feature-kicker)"
      : "var(--c-card-alt-kicker)";

  const metaColor = isCream
    ? "var(--c-card-light-meta)"
    : isTerracotta
      ? "var(--c-card-feature-meta)"
      : "var(--c-card-alt-meta)";

  const emblemStyle: React.CSSProperties = isCream
    ? {
        backgroundColor: "var(--c-card-light-emblem)",
        color: "var(--c-card-light-kicker)",
      }
    : isTerracotta
      ? {
          backgroundColor: "var(--c-card-feature-emblem)",
          color: "var(--c-card-feature-ink)",
        }
      : {
          backgroundColor: "var(--c-card-alt-emblem)",
          color: "var(--c-card-alt-kicker)",
        };

  const favBtnStyle: React.CSSProperties = isCream
    ? recipe.isFavorite
      ? {
          backgroundColor: "var(--c-card-light-emblem)",
          color: "var(--c-card-light-kicker)",
        }
      : {
          backgroundColor: "rgba(46, 26, 18, 0.06)",
          color: "var(--c-card-light-meta)",
        }
    : isTerracotta
      ? recipe.isFavorite
        ? {
            backgroundColor: "#FFFFFF",
            color: "var(--c-card-feature)",
          }
        : {
            backgroundColor: "rgba(255, 255, 255, 0.16)",
            color: "var(--c-card-feature-ink)",
          }
      : recipe.isFavorite
        ? {
            backgroundColor: "var(--c-accent)",
            color: "var(--c-accent-fg)",
          }
        : {
            backgroundColor: "rgba(128, 96, 80, 0.14)",
            color: "var(--c-card-alt-meta)",
          };

  const dividerStyle: React.CSSProperties = {
    backgroundColor: isTerracotta
      ? "rgba(255, 255, 255, 0.18)"
      : "rgba(120, 88, 70, 0.16)",
  };

  return (
    <article
      className={`group relative rounded-[22px] overflow-hidden transition-all duration-150 active:scale-[0.988] flex items-stretch min-h-[126px] sm:min-h-[146px] theme-card-shadow ${cardSurfaceClass}`}
    >
      {/* Subtle organic curve accent for photo-less cards */}
      {!hasPhoto && isTerracotta && (
        <svg
          aria-hidden="true"
          viewBox="0 0 180 120"
          className="pointer-events-none absolute -bottom-4 -right-6 w-36 h-24"
          style={{ color: "var(--c-card-feature-curve)" }}
          fill="currentColor"
        >
          <path d="M20 120 C55 55, 110 35, 180 20 L180 120 Z" />
        </svg>
      )}
      {!hasPhoto && !isTerracotta && !isCream && (
        <svg
          aria-hidden="true"
          viewBox="0 0 180 120"
          className="pointer-events-none absolute -bottom-4 -right-6 w-36 h-24"
          style={{ color: "var(--c-card-alt-curve)" }}
          fill="currentColor"
        >
          <path d="M20 120 C65 65, 120 40, 180 28 L180 120 Z" />
        </svg>
      )}

      {/* Main clickable card surface */}
      <button
        type="button"
        onClick={() => onOpen(recipe.id)}
        className="flex flex-1 items-stretch text-left w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent cursor-pointer"
        aria-label={`Abrir receita ${recipe.title}, por ${recipe.author}, ${recipe.prepTime}`}
      >
        {/* Left media / intentional emblem zone */}
        {hasPhoto ? (
          <div className="w-[38%] max-w-[162px] shrink-0 p-1.5">
            <div className="w-full h-full rounded-[16px] overflow-hidden bg-black/10">
              <img
                src={recipe.photoUrl}
                alt={`Foto da receita ${recipe.title}`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover recipe-photo-natural transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
          </div>
        ) : (
          <div className="w-[88px] sm:w-[112px] shrink-0 flex items-center justify-center pl-3 pr-2 py-3 relative">
            <div
              style={emblemStyle}
              className="w-[58px] h-[58px] sm:w-[70px] sm:h-[70px] rounded-[18px] flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.04]"
            >
              <RecipePlaceholderIcon
                category={recipe.category}
                className="w-7 h-7 sm:w-8 sm:h-8"
              />
            </div>
            <span
              aria-hidden="true"
              style={dividerStyle}
              className="absolute right-0 top-4 bottom-4 w-px"
            />
          </div>
        )}

        {/* Right info column */}
        <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-center py-3.5 pl-3.5 pr-12 sm:pl-4 sm:pr-14">
          <span
            style={{ color: kickerColor }}
            className="text-[10.5px] font-semibold tracking-[0.08em] uppercase truncate"
          >
            {recipe.category}
          </span>

          <h3 className="font-display font-bold text-[1.2rem] sm:text-[1.35rem] leading-[1.16] mt-0.5 line-clamp-2 text-balance">
            {recipe.title}
          </h3>

          <div
            style={{ color: metaColor }}
            className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <User className="w-3.5 h-3.5 shrink-0 opacity-80" strokeWidth={1.9} />
              <span className="truncate max-w-[96px]">{recipe.author || "Família"}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5 shrink-0 opacity-80" strokeWidth={1.9} />
              <span>{recipe.prepTime || "—"}</span>
            </span>
            {recipe.rating > 0 && (
              <span
                className="inline-flex items-center gap-0.5 tabular-nums shrink-0"
                aria-label={`Avaliação ${recipe.rating} de 5`}
              >
                <Star
                  className="w-3 h-3 fill-current"
                  style={{ color: kickerColor }}
                  strokeWidth={1.5}
                />
                <span>{recipe.rating}</span>
              </span>
            )}
          </div>
        </div>
      </button>

      {/* Independent Favorite Toggle Button (44x44px hitbox) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(recipe.id);
        }}
        aria-pressed={recipe.isFavorite}
        aria-label={
          recipe.isFavorite
            ? `Remover ${recipe.title} das favoritas`
            : `Adicionar ${recipe.title} às favoritas`
        }
        style={favBtnStyle}
        className="absolute top-2.5 right-2.5 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-150 hover:brightness-95 active:scale-90 cursor-pointer"
      >
        <Heart
          className={`w-[19px] h-[19px] transition-transform duration-150 ${
            recipe.isFavorite ? "fill-current scale-105" : ""
          }`}
          strokeWidth={1.85}
        />
      </button>
    </article>
  );
}
