import { jsPDF } from "jspdf";
import type { Recipe } from "../types";
import { formatFactor, scaleIngredientLine } from "./recipeScale";

export function exportRecipeToPdf(
  recipe: Recipe,
  ownerName: string,
  scaleFactor = 1
): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  // Warm cream background on page 1
  const paintPageBackground = () => {
    doc.setFillColor(255, 245, 232); // #FFF5E8
    doc.rect(0, 0, pageWidth, pageHeight, "F");
    // Subtle top rose-cocoa accent line
    doc.setFillColor(201, 95, 108); // #C95F6C
    doc.rect(0, 0, pageWidth, 4, "F");
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      paintPageBackground();
      y = 20;
    }
  };

  paintPageBackground();

  // Header brand line
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(176, 76, 89); // #B04C59
  doc.text(`LIVRO DE RECEITAS DA FAMÍLIA  ·  POR ${ownerName.toUpperCase()}`, margin, y);
  y += 8;

  // Category kicker
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(176, 76, 89);
  doc.text(recipe.category.toUpperCase(), margin, y);
  y += 10;

  // Title
  doc.setFont("times", "bold");
  doc.setFontSize(26);
  doc.setTextColor(51, 27, 20); // #331B14
  const titleLines = doc.splitTextToSize(recipe.title, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 10 + 2;

  // Metadata line
  const metaParts: string[] = [];
  if (recipe.author) metaParts.push(`Autoria: ${recipe.author}`);
  if (recipe.prepTime) metaParts.push(`Tempo: ${recipe.prepTime}`);
  if (recipe.yieldText) {
    const yieldLabel =
      Math.abs(scaleFactor - 1) > 0.01
        ? `Rendimento ajustado (${formatFactor(scaleFactor)}): ${recipe.yieldText}`
        : `Rendimento: ${recipe.yieldText}`;
    metaParts.push(yieldLabel);
  }
  if (recipe.rating > 0) metaParts.push(`Avaliação: ${recipe.rating}/5`);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(102, 69, 54); // #664536
  const metaText = doc.splitTextToSize(metaParts.join("   ·   "), contentWidth);
  doc.text(metaText, margin, y);
  y += metaText.length * 5 + 4;

  // Divider
  doc.setDrawColor(200, 100, 59);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Optional embedded real recipe photo
  if (recipe.photoUrl && recipe.photoUrl.startsWith("data:image/")) {
    try {
      const imgType = recipe.photoUrl.includes("image/png") ? "PNG" : "JPEG";
      const imgWidth = Math.min(92, contentWidth * 0.55);
      const imgHeight = 56;
      ensureSpace(imgHeight + 8);
      doc.addImage(recipe.photoUrl, imgType, margin, y, imgWidth, imgHeight);
      y += imgHeight + 10;
    } catch {
      // Skip image gracefully if unreadable
    }
  }

  // Ingredients
  ensureSpace(16);
  doc.setFont("times", "bold");
  doc.setFontSize(15);
  doc.setTextColor(36, 18, 12);
  doc.text("Ingredientes", margin, y);
  y += 7;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(50, 28, 20);

  for (const ing of recipe.ingredients) {
    const displayed = scaleIngredientLine(ing, scaleFactor).scaled;
    const lines = doc.splitTextToSize(displayed, contentWidth - 8);
    ensureSpace(lines.length * 5.2 + 2);
    // Small checkbox square
    doc.setDrawColor(169, 77, 45);
    doc.setLineWidth(0.3);
    doc.rect(margin, y - 3.2, 3.2, 3.2);
    doc.text(lines, margin + 6, y);
    y += lines.length * 5.2 + 1.8;
  }

  y += 6;

  // Preparation steps
  ensureSpace(16);
  doc.setFont("times", "bold");
  doc.setFontSize(15);
  doc.setTextColor(36, 18, 12);
  doc.text("Modo de Preparo", margin, y);
  y += 8;

  recipe.steps.forEach((step, idx) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    const stepLines = doc.splitTextToSize(step, contentWidth - 10);
    ensureSpace(stepLines.length * 5.4 + 4);

    doc.setFont("times", "bold");
    doc.setFontSize(11);
    doc.setTextColor(169, 77, 45);
    doc.text(`${idx + 1}.`, margin, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(50, 28, 20);
    doc.text(stepLines, margin + 8, y);
    y += stepLines.length * 5.4 + 3.5;
  });

  // Notes
  if (recipe.notes && recipe.notes.trim()) {
    y += 5;
    ensureSpace(22);
    doc.setDrawColor(218, 193, 168);
    doc.setLineWidth(0.35);
    doc.line(margin, y, pageWidth - margin, y);
    y += 7;

    doc.setFont("times", "bold");
    doc.setFontSize(13);
    doc.setTextColor(36, 18, 12);
    doc.text("Observações", margin, y);
    y += 6;

    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.setTextColor(102, 69, 54);
    const noteLines = doc.splitTextToSize(recipe.notes.trim(), contentWidth);
    ensureSpace(noteLines.length * 5 + 6);
    doc.text(noteLines, margin, y);
  }

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(135, 98, 80);
    doc.text(
      `Livro de Receitas da Família  ·  Receitas guardadas com carinho`,
      margin,
      pageHeight - 9
    );
    doc.text(`${p} / ${totalPages}`, pageWidth - margin, pageHeight - 9, {
      align: "right",
    });
  }

  const slug = recipe.title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  doc.save(`${slug || "receita"}.pdf`);
}
