import {
  BookOpen,
  CakeSlice,
  ChefHat,
  Coffee,
  CookingPot,
  Heart,
  LayoutGrid,
  Leaf,
  Sparkles,
  Utensils,
  Wheat,
  Wine,
} from "lucide-react";
import type { Category, CategoryFilter, CollectionIconKey } from "../types";

export function CategoryIcon({
  category,
  className = "w-5 h-5",
}: {
  category: CategoryFilter;
  className?: string;
}) {
  switch (category) {
    case "Todas":
      return <LayoutGrid className={className} strokeWidth={1.75} />;
    case "Pratos Principais":
      return <CookingPot className={className} strokeWidth={1.75} />;
    case "Bolos e Doces":
      return <CakeSlice className={className} strokeWidth={1.75} />;
    case "Pães e Massas":
      return <Wheat className={className} strokeWidth={1.75} />;
    case "Saladas":
      return <Leaf className={className} strokeWidth={1.75} />;
    case "Bebidas":
      return <Wine className={className} strokeWidth={1.75} />;
    default:
      return <ChefHat className={className} strokeWidth={1.75} />;
  }
}

export function RecipePlaceholderIcon({
  category,
  className = "w-10 h-10",
}: {
  category: Category;
  className?: string;
}) {
  switch (category) {
    case "Pratos Principais":
      return <CookingPot className={className} strokeWidth={1.5} />;
    case "Bolos e Doces":
      return <CakeSlice className={className} strokeWidth={1.5} />;
    case "Pães e Massas":
      return <ChefHat className={className} strokeWidth={1.5} />;
    case "Saladas":
      return <Leaf className={className} strokeWidth={1.5} />;
    case "Bebidas":
      return <Wine className={className} strokeWidth={1.5} />;
    default:
      return <ChefHat className={className} strokeWidth={1.5} />;
  }
}

export function CollectionIcon({
  icon,
  className = "w-6 h-6",
}: {
  icon: CollectionIconKey;
  className?: string;
}) {
  switch (icon) {
    case "utensils":
      return <Utensils className={className} strokeWidth={1.65} />;
    case "cake":
      return <CakeSlice className={className} strokeWidth={1.65} />;
    case "wheat":
      return <Wheat className={className} strokeWidth={1.65} />;
    case "leaf":
      return <Leaf className={className} strokeWidth={1.65} />;
    case "sparkles":
      return <Sparkles className={className} strokeWidth={1.65} />;
    case "heart":
      return <Heart className={className} strokeWidth={1.65} />;
    case "coffee":
      return <Coffee className={className} strokeWidth={1.65} />;
    case "book":
    default:
      return <BookOpen className={className} strokeWidth={1.65} />;
  }
}

export const CATEGORY_SHORT_LABEL: Record<CategoryFilter, string> = {
  Todas: "Todas",
  "Pratos Principais": "Pratos\nPrincipais",
  "Bolos e Doces": "Bolos e\nDoces",
  "Pães e Massas": "Pães e\nMassas",
  Saladas: "Saladas",
  Bebidas: "Bebidas",
};
