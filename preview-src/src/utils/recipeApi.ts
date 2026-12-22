import type { Category, PanSpec, Recipe } from "../types.ts";

type Row = Record<string, unknown>;
// Same public Apps Script web-app endpoint as the current production frontend.
const API_URL = "https://script.google.com/macros/s/AKfycbweuT445Xa1D77iz_DPaf4eMDQpKoc2I8t20inQMm5y5Gp7Le2zpHVnqB6DuTY1QfP8gQ/exec";
const str = (v: unknown) => String(v ?? "").trim();
const num = (v: unknown) => Number(str(v).replace(",", ".")) || 0;
const field = (r: Row, ...keys: string[]) => keys.map(k => r[k]).find(v => v != null && v !== "") ?? "";
const normalize = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const lines = (v: unknown) => Array.isArray(v) ? v.map(str).filter(Boolean) : str(v).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
export function categoryFor(value: unknown): Category {
  const s = normalize(str(value));
  if (/bolo|doce|sobremesa|torta doce|biscoito/.test(s)) return "Bolos e Doces";
  if (/pao|paes|massa|pizza/.test(s)) return "Pães e Massas";
  if (/salada/.test(s)) return "Saladas";
  if (/bebida|suco|drink/.test(s)) return "Bebidas";
  return "Pratos Principais";
}
function minutes(v: string) {
  const h = v.match(/(\d+)\s*h/i), m = v.match(/(\d+)\s*m/i);
  return h || m ? Number(h?.[1] || 0)*60 + Number(m?.[1] || 0) : /^\d+$/.test(v) ? Number(v) : 0;
}
function date(v: unknown) {
  const d = new Date(str(v));
  return Number.isNaN(+d) ? "1970-01-01T00:00:00.000Z" : d.toISOString();
}
export function mapRecipe(r: Row): Recipe {
  const category = str(r.Categorias), prepTime = str(r["Tempo Medio"]), yieldText = str(r.Rendimento);
  const yieldMatch = yieldText.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
  const tipo = normalize(str(field(r,"Tipo Forma","TipoForma","tipoForma","Forma Tipo","Forma")));
  const heightCm = num(field(r,"Forma Altura","Altura Forma","formaAltura","Altura"));
  const widthCm = num(field(r,"Forma Largura","Largura Forma","formaLargura","Largura"));
  const lengthCm = num(field(r,"Forma Comprimento","Comprimento Forma","formaComprimento","Comprimento"));
  const diameterCm = num(field(r,"Forma Diametro","Forma Diâmetro","Diametro Forma","Diâmetro Forma","formaDiametro","Diametro","Diâmetro"));
  const pan: PanSpec | undefined = heightCm && ((tipo.includes("redonda") && diameterCm) || (/(retangular|quadrada)/.test(tipo) && widthCm && lengthCm))
    ? {shape: tipo.includes("redonda") ? "round" : "rect", heightCm, widthCm, lengthCm, diameterCm, innerDiameterCm: 0} : undefined;
  return {
    id: str(r.ID), title: str(r.Título) || "Sem título", category: categoryFor(category), sourceCategory: category,
    author: str(r["Origem/Autor"]), prepTime, prepMinutes: minutes(prepTime), yieldText,
    yieldCount: num(yieldMatch?.[1]), yieldUnit: yieldMatch?.[2] || "porções",
    rating: Math.min(5, Math.max(0,num(r.Avaliação))), isFavorite: normalize(str(r.Favorita)) === "sim",
    photoUrl: str(r.Foto) || undefined, ingredients: lines(r.Ingredientes), steps: lines(r["Modo de Preparo"]),
    notes: str(r.Observações), collectionIds: [], pan,
    createdAt: date(field(r,"Data de Cadastro","Data Cadastro","Data","Criado em")),
    updatedAt: date(field(r,"Última Atualização","Data Atualização","Data de Cadastro","Data Cadastro","Data","Criado em"))
  };
}
async function request(action: string, payload?: Row, signal?: AbortSignal) {
  const response = await fetch(payload ? API_URL : API_URL+"?action="+encodeURIComponent(action), {
    ...(payload ? {method:"POST", body:JSON.stringify({action,...payload})} : {}),
    signal: signal ?? AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Não foi possível conectar ao livro ("+response.status+").");
  const data = await response.json();
  if (data.status === "erro" || (payload && data.status !== "ok")) throw new Error(data.mensagem || "Falha ao acessar o livro.");
  return data;
}
export async function listRecipes(signal?: AbortSignal): Promise<Recipe[]> {
  const data = await request("listar",undefined,signal);
  if (!Array.isArray(data.receitas)) throw new Error("Resposta inválida do livro.");
  const recipes = data.receitas.map(mapRecipe) as Recipe[];
  if (recipes.some(r => !r.id) || new Set(recipes.map(r=>r.id)).size !== recipes.length) throw new Error("Identificadores inválidos no acervo.");
  return recipes;
}
export function recipePayload(r: Recipe, original?: Recipe): Row {
  const p = original?.pan ?? r.pan;
  return {
    id: original?.id || "", titulo:r.title, categorias: original && r.category===original.category ? original.sourceCategory || r.category : r.category,
    tempoMedio:r.prepTime, rendimento:r.yieldText, tipoForma:p ? p.shape==="round"?"redonda":"retangular" : "",
    comprimento:p?.lengthCm || "", largura:p?.widthCm || "", diametro:p?.diameterCm || "", alturaForma:p?.heightCm || "",
    ingredientes:r.ingredients.join("\n"), modoPreparo:r.steps.join("\n"),
    foto:r.photoUrl?.startsWith("data:image/") && r.photoUrl!==original?.photoUrl ? r.photoUrl : "",
    favorita:r.isFavorite?"Sim":"Não", origemAutor:r.author, avaliacao:r.rating, observacoes:r.notes || ""
  };
}
export async function saveRecipe(r: Recipe, original?: Recipe) { return request(original ? "editar":"salvar",recipePayload(r,original)); }
export async function favoriteRecipe(id: string, value: boolean) { return request("favoritar",{id,favorita:value?"Sim":"Não"}); }
export async function transcribeRecipe(image: {imageBase64:string;mimeType:string}) {
  const d = await request("lerReceitaIA",{imagens:[`data:${image.mimeType};base64,${image.imageBase64}`]});
  const r = d.receita;
  if (!r || typeof r !== "object") throw new Error("Não foi possível transcrever a foto.");
  return {title:str(r.titulo), category: r.categorias ? categoryFor(r.categorias):undefined, author:str(r.origemAutor),
    prepTime:str(r.tempoPreparo), prepMinutes:minutes(str(r.tempoPreparo)), yieldText:str(r.rendimento), yieldCount:0, yieldUnit:"",
    ingredients:lines(r.ingredientes),steps:lines(r.modoPreparo),notes:str(r.observacoes)};
}
