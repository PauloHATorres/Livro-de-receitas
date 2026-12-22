import { BookOpen, Heart, Home, Plus, User } from "lucide-react";
import type { ActiveTab } from "../types";

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onNewRecipe: () => void;
  formOpen?: boolean;
}

const TAB_ORDER: ActiveTab[] = ["receitas", "favoritas", "colecoes", "perfil"];

export function BottomNav({
  activeTab,
  onSelectTab,
  onNewRecipe,
  formOpen = false,
}: BottomNavProps) {
  const navBtn = (tab: ActiveTab, label: string, Icon: typeof Home) => {
    const isActive = activeTab === tab;
    return (
      <button
        type="button"
        onClick={() => onSelectTab(tab)}
        aria-current={isActive ? "page" : undefined}
        style={{ color: isActive ? "var(--c-nav-active)" : "var(--c-nav-ink)" }}
        className={`relative z-10 flex flex-col items-center justify-center min-h-[50px] min-w-[60px] px-2.5 rounded-full transition-all duration-200 cursor-pointer ${
          isActive
            ? "glass-active-drop"
            : "hover:bg-ink/6"
        }`}
      >
        <Icon
          className={`w-[21px] h-[21px] transition-transform duration-200 ${
            isActive ? "scale-105" : ""
          } ${isActive && tab === "favoritas" ? "fill-current" : ""}`}
          strokeWidth={isActive ? 2.25 : 1.8}
        />
        <span
          className={`text-[11px] leading-none mt-1.5 whitespace-nowrap ${
            isActive ? "font-semibold" : "font-medium"
          }`}
        >
          {label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-nav-offset left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-[468px]"
    >
      <div className="glass-bottom-nav h-[64px] px-1.5 sm:px-3 rounded-full flex items-center justify-around overflow-visible">
        {navBtn(TAB_ORDER[0], "Receitas", Home)}
        {navBtn(TAB_ORDER[1], "Favoritas", Heart)}

        {/* Central themed accent + button */}
        <button
          type="button"
          onClick={onNewRecipe}
          aria-label="Nova Receita"
          aria-expanded={formOpen}
          className="glass-plus-btn relative z-10 w-[52px] h-[52px] rounded-full hover:brightness-105 active:scale-90 text-accent-fg flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0"
        >
          <Plus
            className={`w-6 h-6 transition-transform duration-300 ease-out ${
              formOpen ? "rotate-45 scale-95" : "rotate-0"
            }`}
            strokeWidth={2.4}
          />
        </button>

        {navBtn(TAB_ORDER[2], "Coleções", BookOpen)}
        {navBtn(TAB_ORDER[3], "Perfil", User)}
      </div>
    </nav>
  );
}
