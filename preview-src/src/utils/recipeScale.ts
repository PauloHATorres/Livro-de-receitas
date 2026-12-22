import type { PanSpec } from "../types";

export interface ScaledIngredient {
  original: string;
  scaled: string;
  hasQuantity: boolean;
}

const FRACTION_DISPLAY: Array<{ value: number; text: string }> = [
  { value: 0.25, text: "1/4" },
  { value: 0.33, text: "1/3" },
  { value: 0.5, text: "1/2" },
  { value: 0.67, text: "2/3" },
  { value: 0.75, text: "3/4" },
];

export function formatFriendlyNumber(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return "0";

  // Large quantities (grams/ml) round cleanly
  if (num >= 100) {
    const rounded = Math.round(num);
    return String(rounded).replace(".", ",");
  }

  if (num >= 10) {
    const rounded = Math.round(num * 2) / 2;
    return Number.isInteger(rounded)
      ? String(rounded)
      : rounded.toFixed(1).replace(".", ",");
  }

  const whole = Math.floor(num);
  const remainder = num - whole;

  if (remainder < 0.08) {
    return String(whole);
  }
  if (remainder > 0.92) {
    return String(whole + 1);
  }

  for (const frac of FRACTION_DISPLAY) {
    if (Math.abs(remainder - frac.value) < 0.07) {
      return whole > 0 ? `${whole} ${frac.text}` : frac.text;
    }
  }

  return Number(num.toFixed(1)).toString().replace(".", ",");
}

function parseSingleQuantity(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");

  // Mixed fraction e.g. "1 1/2"
  const mixedMatch = cleaned.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    return den > 0 ? whole + num / den : null;
  }

  // Simple fraction e.g. "1/2"
  const fracMatch = cleaned.match(/^(\d+)\/(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    return den > 0 ? num / den : null;
  }

  // Decimal or integer
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

export function scaleIngredientLine(line: string, factor: number): ScaledIngredient {
  const trimmed = line.trim();
  if (!trimmed || Math.abs(factor - 1) < 0.005) {
    return { original: trimmed, scaled: trimmed, hasQuantity: false };
  }

  // Match leading quantity (mixed fraction, fraction, or decimal/integer), optionally followed by "a" / "-" range
  const leadingMatch = trimmed.match(
    /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)(\s*(?:a|-)\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?))?(\s*.*)/i
  );

  if (leadingMatch) {
    const first = parseSingleQuantity(leadingMatch[1]);
    if (first !== null) {
      const scaledFirst = formatFriendlyNumber(first * factor);
      const separator = leadingMatch[2] && leadingMatch[3] ? " a " : "";
      const second = leadingMatch[3] ? parseSingleQuantity(leadingMatch[3]) : null;
      const scaledSecond = second !== null ? formatFriendlyNumber(second * factor) : "";
      const rest = leadingMatch[4] ?? "";
      return {
        original: trimmed,
        scaled: `${scaledFirst}${separator}${scaledSecond}${rest}`,
        hasQuantity: true,
      };
    }
  }

  // Also check "Polpa de 3 maracujás" or "Suco de 1 limão"
  const embeddedMatch = trimmed.match(
    /^([a-zA-ZÀ-ÿ\s]+?\bde\s+)(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)(\s+.*)/i
  );
  if (embeddedMatch) {
    const qty = parseSingleQuantity(embeddedMatch[2]);
    if (qty !== null) {
      return {
        original: trimmed,
        scaled: `${embeddedMatch[1]}${formatFriendlyNumber(qty * factor)}${embeddedMatch[3]}`,
        hasQuantity: true,
      };
    }
  }

  return { original: trimmed, scaled: trimmed, hasQuantity: false };
}

export function calculatePanVolumeLiters(pan: PanSpec): number {
  const h = Math.max(0.5, pan.heightCm || 0);
  if (pan.shape === "round") {
    const r = Math.max(1, (pan.diameterCm || 0) / 2);
    return (Math.PI * r * r * h) / 1000;
  }
  if (pan.shape === "bundt") {
    const outerR = Math.max(1, (pan.diameterCm || 0) / 2);
    const innerR = Math.min(outerR - 0.5, Math.max(0.5, (pan.innerDiameterCm || 0) / 2));
    return (Math.PI * (outerR * outerR - innerR * innerR) * h) / 1000;
  }
  const w = Math.max(1, pan.widthCm || 0);
  const l = Math.max(1, pan.lengthCm || 0);
  return (w * l * h) / 1000;
}

export function formatFactor(factor: number): string {
  if (!Number.isFinite(factor) || factor <= 0) return "1×";
  if (Math.abs(factor - Math.round(factor)) < 0.02) {
    return `${Math.round(factor)}×`;
  }
  return `${factor.toFixed(2).replace(".", ",")}×`;
}
