export function RecipeLoader() { return (
<div id="preparo" role="status" aria-live="polite">
      <svg viewBox="0 0 100 80" width="88" height="70" aria-hidden="true">
        <ellipse cx="50" cy="72" rx="23" ry="2" fill="var(--borda)"/>
        <ellipse cx="50" cy="40" rx="38" ry="9" fill="var(--papel-2)" stroke="var(--terracota)" strokeWidth="1.5"/>
        <g className="colher" fill="var(--marrom)">
          <path d="M48 43 47 9a3 3 0 0 1 6 0l-1 34Z"/>
          <ellipse cx="50" cy="47" rx="7" ry="10"/>
        </g>
        <path d="M15 43 Q50 32 85 43 Q50 60 15 43" fill="var(--fundo)"/>
        <path d="M30 43q10 3 23 1" fill="none" stroke="var(--papel)" strokeLinecap="round" strokeWidth="1.6"/>
        <path d="M12 40c0 12 76 12 76 0Q84 62 62 69l-1 2H39l-1-2Q16 62 12 40Z"
              fill="var(--papel)" stroke="var(--terracota)" strokeWidth="1.6" strokeLinejoin="round"/>
        <path d="M15 48Q50 59 85 48" fill="none" stroke="var(--terracota)" strokeWidth="1.3"/>
      </svg>
      Preparando as receitas…
    </div>
); }
