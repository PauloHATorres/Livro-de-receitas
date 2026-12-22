import { useEffect, useMemo, useState } from "react";
import { Calculator, Circle, Square, X } from "lucide-react";
import type { PanShape, PanSpec, Recipe } from "../types";
import {
  calculatePanVolumeLiters,
  formatFactor,
  scaleIngredientLine,
} from "../utils/recipeScale";

interface RecipeCalculatorModalProps {
  open: boolean;
  recipe: Recipe | null;
  recipes?: Recipe[];
  scaleFactors?: Record<string, number>;
  initialFactor: number;
  onApply: (recipeId: string, factor: number, openAfter?: boolean) => void;
  onClose: () => void;
}

type CalcMode = "yield" | "pan";

const PRESET_FACTORS = [0.5, 1, 1.5, 2, 3];

const DEFAULT_PAN: PanSpec = {
  shape: "round",
  diameterCm: 22,
  innerDiameterCm: 8,
  widthCm: 20,
  lengthCm: 30,
  heightCm: 6,
};

function PanInputs({
  label,
  spec,
  onChange,
}: {
  label: string;
  spec: PanSpec;
  onChange: (next: PanSpec) => void;
}) {
  const volume = calculatePanVolumeLiters(spec);

  return (
    <div
      className="rounded-[24px] p-5 space-y-4 border border-black/8"
      style={{
        backgroundColor: "var(--c-detail-sheet)",
        color: "var(--c-detail-ink)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h3
          className="font-display text-lg font-bold"
          style={{ color: "var(--c-detail-ink)" }}
        >
          {label}
        </h3>
        <span
          className="text-xs font-semibold tabular-nums"
          style={{ color: "var(--c-detail-accent)" }}
        >
          {volume.toFixed(2).replace(".", ",")} L
        </span>
      </div>

      {/* Shape selector */}
      <div
        className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl"
        style={{ backgroundColor: "var(--c-detail-well)" }}
      >
        {(
          [
            { key: "round", label: "Redonda" },
            { key: "rect", label: "Retangular" },
            { key: "bundt", label: "Com furo" },
          ] as Array<{ key: PanShape; label: string }>
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            aria-pressed={spec.shape === opt.key}
            onClick={() => onChange({ ...spec, shape: opt.key })}
            style={
              spec.shape === opt.key
                ? {
                    backgroundColor: "var(--c-accent)",
                    color: "var(--c-accent-fg)",
                  }
                : { color: "var(--c-detail-soft)" }
            }
            className="min-h-[40px] px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            {opt.key === "rect" ? (
              <Square className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{opt.label}</span>
          </button>
        ))}
      </div>

      {/* Dimension fields */}
      <div className="grid grid-cols-2 gap-3">
        {spec.shape === "rect" ? (
          <>
            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: "var(--c-detail-soft)" }}
              >
                Largura (cm)
              </label>
              <input
                type="number"
                min="4"
                max="80"
                step="0.5"
                value={spec.widthCm}
                onChange={(e) =>
                  onChange({ ...spec, widthCm: Number(e.target.value) || 0 })
                }
                style={{
                  backgroundColor: "var(--c-detail-well)",
                  color: "var(--c-detail-ink)",
                }}
                className="w-full h-11 px-3 rounded-xl border border-black/10 text-sm font-semibold tabular-nums focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: "var(--c-detail-soft)" }}
              >
                Comprimento (cm)
              </label>
              <input
                type="number"
                min="4"
                max="80"
                step="0.5"
                value={spec.lengthCm}
                onChange={(e) =>
                  onChange({ ...spec, lengthCm: Number(e.target.value) || 0 })
                }
                style={{
                  backgroundColor: "var(--c-detail-well)",
                  color: "var(--c-detail-ink)",
                }}
                className="w-full h-11 px-3 rounded-xl border border-black/10 text-sm font-semibold tabular-nums focus:outline-none focus:border-accent"
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: "var(--c-detail-soft)" }}
              >
                Diâmetro (cm)
              </label>
              <input
                type="number"
                min="6"
                max="60"
                step="0.5"
                value={spec.diameterCm}
                onChange={(e) =>
                  onChange({ ...spec, diameterCm: Number(e.target.value) || 0 })
                }
                style={{
                  backgroundColor: "var(--c-detail-well)",
                  color: "var(--c-detail-ink)",
                }}
                className="w-full h-11 px-3 rounded-xl border border-black/10 text-sm font-semibold tabular-nums focus:outline-none focus:border-accent"
              />
            </div>
            {spec.shape === "bundt" && (
              <div>
                <label
                  className="block text-xs font-medium mb-1"
                  style={{ color: "var(--c-detail-soft)" }}
                >
                  Furo central (cm)
                </label>
                <input
                  type="number"
                  min="2"
                  max="25"
                  step="0.5"
                  value={spec.innerDiameterCm}
                  onChange={(e) =>
                    onChange({
                      ...spec,
                      innerDiameterCm: Number(e.target.value) || 0,
                    })
                  }
                  style={{
                    backgroundColor: "var(--c-detail-well)",
                    color: "var(--c-detail-ink)",
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-black/10 text-sm font-semibold tabular-nums focus:outline-none focus:border-accent"
                />
              </div>
            )}
          </>
        )}

        <div>
          <label
            className="block text-xs font-medium mb-1"
            style={{ color: "var(--c-detail-soft)" }}
          >
            Altura (cm)
          </label>
          <input
            type="number"
            min="1"
            max="30"
            step="0.5"
            value={spec.heightCm}
            onChange={(e) =>
              onChange({ ...spec, heightCm: Number(e.target.value) || 0 })
            }
            style={{
              backgroundColor: "var(--c-detail-well)",
              color: "var(--c-detail-ink)",
            }}
            className="w-full h-11 px-3 rounded-xl border border-black/10 text-sm font-semibold tabular-nums focus:outline-none focus:border-accent"
          />
        </div>
      </div>
    </div>
  );
}

export function RecipeCalculatorModal({
  open,
  recipe,
  recipes = [],
  scaleFactors = {},
  initialFactor,
  onApply,
  onClose,
}: RecipeCalculatorModalProps) {
  const [mode, setMode] = useState<CalcMode>("yield");
  const [selectedId, setSelectedId] = useState<string>("");
  const [yieldFactor, setYieldFactor] = useState<number>(initialFactor || 1);
  const [targetYield, setTargetYield] = useState<string>("");
  const [originPan, setOriginPan] = useState<PanSpec>({ ...DEFAULT_PAN });
  const [targetPan, setTargetPan] = useState<PanSpec>({
    ...DEFAULT_PAN,
    diameterCm: 26,
  });

  const isStandalone = !recipe;
  const activeRecipe = useMemo(() => {
    if (recipe) return recipe;
    return recipes.find((r) => r.id === selectedId) || recipes[0] || null;
  }, [recipe, recipes, selectedId]);

  useEffect(() => {
    if (!open) return;
    if (recipe) {
      setSelectedId(recipe.id);
    } else if (recipes.length > 0 && !recipes.some((r) => r.id === selectedId)) {
      setSelectedId(recipes[0].id);
    }
  }, [open, recipe, recipes, selectedId]);

  useEffect(() => { if (open) setOriginPan(activeRecipe?.pan ? {...activeRecipe.pan} : {...DEFAULT_PAN}); }, [open, activeRecipe?.id]);

  useEffect(() => {
    if (!open) return;
    const baseFactor = recipe
      ? initialFactor > 0
        ? initialFactor
        : 1
      : activeRecipe && scaleFactors[activeRecipe.id] > 0
        ? scaleFactors[activeRecipe.id]
        : 1;
    setYieldFactor(baseFactor);
    setTargetYield(
      activeRecipe && activeRecipe.yieldCount > 0
        ? String(Number((activeRecipe.yieldCount * baseFactor).toFixed(1)))
        : ""
    );
  }, [open, recipe, activeRecipe, initialFactor, scaleFactors]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const activeFactor = useMemo(() => {
    if (mode === "yield") {
      return Number.isFinite(yieldFactor) && yieldFactor > 0 ? yieldFactor : 1;
    }
    const vOrig = calculatePanVolumeLiters(originPan);
    const vTarget = calculatePanVolumeLiters(targetPan);
    if (vOrig <= 0 || vTarget <= 0) return 1;
    return vTarget / vOrig;
  }, [mode, yieldFactor, originPan, targetPan]);

  if (!open) return null;

  const baseYield =
    activeRecipe && activeRecipe.yieldCount > 0 ? activeRecipe.yieldCount : 0;
  const computedYieldText =
    baseYield > 0
      ? `${Number((baseYield * activeFactor).toFixed(1)).toString().replace(".", ",")} ${
          activeRecipe?.yieldUnit || "porções"
        }`
      : formatFactor(activeFactor);

  const previewItems = activeRecipe
    ? activeRecipe.ingredients.map((line) =>
        scaleIngredientLine(line, activeFactor)
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-[60] overflow-y-auto backdrop-blur-sm"
      style={{ backgroundColor: "var(--c-backdrop)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="calculator-title"
    >
      <div className="min-h-dvh w-full max-w-2xl mx-auto sm:py-8 sm:px-4">
        <div className="bg-modal text-ink sm:rounded-[34px] border border-line shadow-2xl overflow-hidden min-h-dvh sm:min-h-0 flex flex-col">
          {/* Header */}
          <div className="sticky top-0 z-20 flex items-center justify-between px-5 sm:px-7 h-16 bg-modal/95 backdrop-blur-md border-b border-line">
            <div className="flex items-center gap-2.5 min-w-0">
              <Calculator className="w-5 h-5 text-accent-text shrink-0" />
              <h1
                id="calculator-title"
                className="font-display text-2xl font-bold truncate"
              >
                Ajustar Receita
              </h1>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar calculadora"
              className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-ink-soft hover:text-ink hover:bg-surface-hi cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-7 space-y-6 flex-1">
            <div>
              {isStandalone && recipes.length > 0 ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="calc-recipe-picker"
                    className="block text-xs font-semibold tracking-[0.08em] uppercase text-accent-text"
                  >
                    Receita para ajustar
                  </label>
                  <select
                    id="calc-recipe-picker"
                    value={activeRecipe?.id || ""}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="w-full h-12 px-4 rounded-2xl bg-surface border border-line text-ink text-[15px] font-semibold focus:outline-none focus:border-accent theme-card-shadow"
                  >
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="text-xs font-semibold tracking-[0.08em] uppercase text-accent-text">
                  {activeRecipe ? activeRecipe.title : "Conversão livre"}
                </p>
              )}
              <p className="text-sm text-ink-soft mt-1.5">
                Escolha como deseja recalcular os ingredientes.
              </p>
            </div>

            {/* Mode selector */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-[22px] bg-surface-hi border border-line">
              <button
                type="button"
                aria-pressed={mode === "yield"}
                onClick={() => setMode("yield")}
                className={`min-h-[46px] px-3 rounded-[16px] text-sm font-semibold transition-colors cursor-pointer ${
                  mode === "yield"
                    ? "bg-accent text-accent-fg"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                Rendimento / Peso
              </button>
              <button
                type="button"
                aria-pressed={mode === "pan"}
                onClick={() => setMode("pan")}
                className={`min-h-[46px] px-3 rounded-[16px] text-sm font-semibold transition-colors cursor-pointer ${
                  mode === "pan"
                    ? "bg-accent text-accent-fg"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                Por Forma
              </button>
            </div>

            {mode === "yield" ? (
              <div
                className="rounded-[24px] p-5 space-y-5 border border-black/8"
                style={{
                  backgroundColor: "var(--c-detail-sheet)",
                  color: "var(--c-detail-ink)",
                }}
              >
                <div>
                  <span
                    className="block text-xs font-semibold tracking-[0.06em] uppercase mb-2.5"
                    style={{ color: "var(--c-detail-accent)" }}
                  >
                    Multiplicador rápido
                  </span>
                  <div className="grid grid-cols-5 gap-2">
                    {PRESET_FACTORS.map((f) => {
                      const active = Math.abs(yieldFactor - f) < 0.01;
                      return (
                        <button
                          key={f}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setYieldFactor(f);
                            if (baseYield > 0) {
                              setTargetYield(
                                String(Number((baseYield * f).toFixed(1)))
                              );
                            }
                          }}
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--c-accent)",
                                  color: "var(--c-accent-fg)",
                                }
                              : {
                                  backgroundColor: "var(--c-detail-well)",
                                  color: "var(--c-detail-ink)",
                                }
                          }
                          className="min-h-[46px] rounded-2xl text-sm font-bold tabular-nums transition-all hover:brightness-95 cursor-pointer"
                        >
                          {formatFactor(f)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {baseYield > 0 && (
                  <div className="pt-2 border-t border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <label
                        htmlFor="calc-target-yield"
                        className="block text-sm font-semibold"
                        style={{ color: "var(--c-detail-ink)" }}
                      >
                        Rendimento desejado
                      </label>
                      <p
                        className="text-xs tabular-nums"
                        style={{ color: "var(--c-detail-soft)" }}
                      >
                        Receita original: {baseYield}{" "}
                        {activeRecipe?.yieldUnit || "porções"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        id="calc-target-yield"
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={targetYield}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTargetYield(val);
                          const parsed = Number(val.replace(",", "."));
                          if (Number.isFinite(parsed) && parsed > 0) {
                            setYieldFactor(parsed / baseYield);
                          }
                        }}
                        style={{
                          backgroundColor: "var(--c-detail-well)",
                          color: "var(--c-detail-ink)",
                        }}
                        className="w-24 h-12 px-3 rounded-2xl border border-black/12 font-bold text-center tabular-nums focus:outline-none focus:border-accent"
                      />
                      <span
                        className="text-sm font-medium"
                        style={{ color: "var(--c-detail-soft)" }}
                      >
                        {activeRecipe?.yieldUnit || "porções"}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PanInputs
                  label="Forma original"
                  spec={originPan}
                  onChange={setOriginPan}
                />
                <PanInputs
                  label="Nova forma"
                  spec={targetPan}
                  onChange={setTargetPan}
                />
              </div>
            )}

            {/* Result summary band */}
            <div className="rounded-[24px] card-tone-feature p-5 flex items-center justify-between gap-4 theme-card-shadow">
              <div>
                <p
                  className="text-xs font-semibold tracking-[0.08em] uppercase"
                  style={{ color: "var(--c-card-feature-kicker)" }}
                >
                  Proporção calculada
                </p>
                <p className="font-display text-3xl font-bold tabular-nums mt-0.5">
                  {formatFactor(activeFactor)}
                </p>
              </div>
              <div className="text-right">
                <p
                  className="text-xs"
                  style={{ color: "var(--c-card-feature-meta)" }}
                >
                  Estimativa
                </p>
                <p className="font-semibold text-base tabular-nums mt-0.5">
                  {computedYieldText}
                </p>
              </div>
            </div>

            {/* Ingredient preview card */}
            {activeRecipe && (
              <section
                className="rounded-[26px] p-5 sm:p-6 border border-black/8"
                style={{
                  backgroundColor: "var(--c-detail-sheet)",
                  color: "var(--c-detail-ink)",
                }}
              >
                <h2
                  className="font-display text-xl font-bold mb-3"
                  style={{ color: "var(--c-detail-ink)" }}
                >
                  Prévia dos ingredientes
                </h2>
                <ul className="divide-y divide-black/8">
                  {previewItems.map((item, idx) => (
                    <li
                      key={`${idx}-${item.original}`}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 text-sm"
                    >
                      <span
                        className="font-medium"
                        style={{ color: "var(--c-detail-ink)" }}
                      >
                        {item.scaled}
                      </span>
                      {Math.abs(activeFactor - 1) > 0.01 && item.hasQuantity && (
                        <span
                          className="text-xs shrink-0"
                          style={{ color: "var(--c-detail-muted)" }}
                        >
                          antes: {item.original}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Sticky CTA */}
          <div className="sticky bottom-0 z-20 px-5 sm:px-7 py-4 pb-safe bg-modal/95 backdrop-blur-md border-t border-line flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-full bg-surface-hi text-ink text-sm font-semibold cursor-pointer"
            >
              {activeRecipe ? "Cancelar" : "Fechar"}
            </button>
            {activeRecipe && (
              <button
                type="button"
                onClick={() => {
                  onApply(activeRecipe.id, activeFactor, isStandalone);
                  onClose();
                }}
                className="flex-1 min-h-[48px] px-6 rounded-full bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold cursor-pointer tabular-nums"
              >
                Aplicar ({formatFactor(activeFactor)})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
