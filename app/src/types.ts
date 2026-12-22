export type Category =
  | "Pratos Principais"
  | "Bolos e Doces"
  | "Pães e Massas"
  | "Saladas"
  | "Bebidas";

export type CategoryFilter = "Todas" | Category;

export type SortOption =
  | "recentes"
  | "antigas"
  | "az"
  | "tempo"
  | "avaliacao";

export type PhotoFilter = "todas" | "com_foto" | "sem_foto";

export type CardTone = "terracotta" | "cream" | "cocoa";

export type CollectionIconKey =
  | "utensils"
  | "cake"
  | "wheat"
  | "leaf"
  | "sparkles"
  | "heart"
  | "coffee"
  | "book";

export type ActiveTab = "receitas" | "favoritas" | "colecoes" | "perfil";

export type ThemeId = "confeitaria" | "terracota" | "salvia" | "cacau";

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
  swatches: [string, string, string]; // canvas, card, accent
  mode: "light" | "dark";
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "terracota",
    name: "Creme & Terracota",
    description: "Creme, bege, terracota e marrom quente",
    swatches: ["#FFF7ED", "#EAD0B3", "#C8643B"],
    mode: "light",
  },
  {
    id: "confeitaria",
    name: "Confeitaria Solar",
    description: "Creme iluminado, rosa frutado e chocolate",
    swatches: ["#FBF4EA", "#FFFFFF", "#C9536A"],
    mode: "light",
  },
  {
    id: "salvia",
    name: "Cozinha & Sálvia",
    description: "Claro fresco com verde sálvia",
    swatches: ["#F4F3EE", "#FFFFFF", "#3F6A58"],
    mode: "light",
  },
  {
    id: "cacau",
    name: "Cacau Noturno",
    description: "Chocolate escuro quente e cobre",
    swatches: ["#231611", "#FBF0E2", "#C9683E"],
    mode: "dark",
  },
];

export interface Recipe {
  id: string;
  title: string;
  category: Category;
  author: string;
  prepTime: string;
  prepMinutes: number;
  yieldText: string;
  yieldCount: number;
  yieldUnit: string;
  rating: number;
  isFavorite: boolean;
  photoUrl?: string;
  cardTone?: CardTone;
  ingredients: string[];
  steps: string[];
  notes?: string;
  collectionIds: string[];
  createdAt: string;
  updatedAt: string;
  lastViewedAt?: string;
  sourceCategory?: string;
  pan?: PanSpec;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  icon: CollectionIconKey;
  tone: CardTone;
}

export interface OwnerProfile {
  name: string;
  tagline: string;
  avatarUrl?: string;
}

export interface FilterState {
  search: string;
  category: CategoryFilter;
  sort: SortOption;
  photo: PhotoFilter;
  collectionId: string;
}

export type PanShape = "round" | "rect" | "bundt";

export interface PanSpec {
  shape: PanShape;
  diameterCm: number;
  innerDiameterCm: number;
  widthCm: number;
  lengthCm: number;
  heightCm: number;
}

export const CATEGORIES: Category[] = [
  "Pratos Principais",
  "Bolos e Doces",
  "Pães e Massas",
  "Saladas",
  "Bebidas",
];

export const DEFAULT_FILTERS: FilterState = {
  search: "",
  category: "Todas",
  sort: "recentes",
  photo: "todas",
  collectionId: "",
};
