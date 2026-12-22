import { jsPDF } from "jspdf";
import type { Recipe } from "../types";
import { formatFactor, formatFriendlyNumber, scaleIngredientLine } from "./recipeScale";

const FONTS = [
  ["PlayfairDisplay_400Regular.ttf", "Playfair", "normal"],
  ["PlayfairDisplay_400Regular_Italic.ttf", "Playfair", "italic"],
  ["Raleway_400Regular.ttf", "Raleway", "normal"],
  ["Raleway_700Bold.ttf", "Raleway", "bold"],
] as const;
let fontCache: Promise<ArrayBuffer[]> | undefined;
function loadFonts() {
  if (!fontCache) fontCache = Promise.all(FONTS.map(async ([file]) => {
    const response = await fetch(import.meta.env.BASE_URL + "pdf-fonts/" + file);
    if (!response.ok) throw new Error("Fonte do PDF indisponível");
    return response.arrayBuffer();
  })).catch(error => { fontCache = undefined; throw error; });
  return fontCache;
}
function base64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

// Fetch the actual recipe image with CORS enabled, then center-crop without distortion.
async function squarePhoto(url?: string): Promise<string | undefined> {
  if (!url || !/^(https?:\/\/|data:image\/)/i.test(url)) return undefined;
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      const timeout = window.setTimeout(() => { img.src = ""; reject(new Error("Tempo limite da foto")); }, 12000);
      img.crossOrigin = "anonymous";
      img.onload = () => { clearTimeout(timeout); resolve(img); };
      img.onerror = () => { clearTimeout(timeout); reject(new Error("Foto indisponível")); };
      img.src = url;
    });
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    if (!side) return undefined;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(1000, side);
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    // Match the softly rounded square in the supplied template.
    ctx.fillStyle = "#eee5da";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, (image.naturalWidth - side)/2, (image.naturalHeight - side)/2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.9);
  } catch { return undefined; }
}

type Font = "Raleway" | "Playfair";
const COLORS = {ink:"#392e28", terra:"#a65e48", muted:"#796b60", cream:"#f7f1e9", image:"#eee5da", line:"#dfd1c3"};
const M = 13.76, R = 196.24, WIDTH = R-M, BOTTOM = 276, PHOTO_X = 129.1, PHOTO_Y = 27.5, PHOTO_SIZE = 67;
const LEFT = M, RIGHT = 104.8;
type Cursor = {page:number; y:number};

export function buildRecipePdf(recipe: Recipe, ownerName: string, factor: number, fonts: ArrayBuffer[], photo?: string): jsPDF {
  const doc = new jsPDF({orientation:"portrait", unit:"mm", format:"a4", putOnlyUsedFonts:true, compress:true});
  FONTS.forEach(([file,family,style],i) => { doc.addFileToVFS(file,base64(fonts[i])); doc.addFont(file,family,style); });
  doc.setProperties({title:recipe.title,author:recipe.author || ownerName,subject:"Livro de Receitas da Família"});
  function font(family:Font,size:number,color=COLORS.ink,style="normal") { doc.setFont(family,style); doc.setFontSize(size); doc.setTextColor(color); }
  function text(value:string,x:number,y:number,family:Font="Raleway",size=10,color=COLORS.ink,style="normal",align:"left"|"right"|"center"="left") {
    font(family,size,color,style); doc.text(value,x,y,{align});
  }
  function split(value:string,width:number,family:Font="Raleway",size=10,style="normal"):string[] {font(family,size,COLORS.ink,style);return doc.splitTextToSize(value,width) as string[];}
  function line(y:number) { doc.setDrawColor(COLORS.line);doc.setLineWidth(.21);doc.line(M,y,R,y); }
  function pageFrame() {
    text("CADERNO AFETIVO", M,12,"Raleway",7.5,COLORS.terra,"bold");
    text("A4 RETRATO", R,12,"Raleway",7,COLORS.muted,"normal","right");line(15.5);
  }
  function makePage(page:number) {
    while (doc.getNumberOfPages()<page) {
      doc.addPage();pageFrame();
      let title = recipe.title;
      font("Playfair",15);
      while (doc.getTextWidth(title)>WIDTH && title.length>2) title=title.slice(0,-2)+"…";
      text(title,M,28,"Playfair",15);
      line(34);
    }
    doc.setPage(page);
  }
  pageFrame();
  if (photo) {
    doc.addImage(photo,"JPEG",PHOTO_X,PHOTO_Y,PHOTO_SIZE,PHOTO_SIZE);
  } else {
    doc.setFillColor(COLORS.image);doc.roundedRect(PHOTO_X,PHOTO_Y,PHOTO_SIZE,PHOTO_SIZE,1.5,1.5,"F");
    const cx=PHOTO_X+PHOTO_SIZE/2, cy=PHOTO_Y+PHOTO_SIZE/2-3;
    doc.setDrawColor("#cbb8a7");doc.setLineWidth(.22);doc.circle(cx,cy,6.3,"S");doc.line(cx-3.8,cy+1.2,cx+3.8,cy+1.2);
    doc.ellipse(cx,cy+1.2,3.8,1.9,"S");
    text(recipe.photoUrl?"FOTO INDISPONÍVEL":"SEM FOTO CADASTRADA",cx,cy+13,"Raleway",8,COLORS.muted,"normal","center");
  }
  text("RECEITA DA FAMÍLIA",M,35.9,"Raleway",7.5,COLORS.terra,"bold");
  let titleSize=27, titleLines=split(recipe.title,PHOTO_X-M-8,"Playfair",titleSize);
  if(titleLines.length>4){titleSize=21;titleLines=split(recipe.title,PHOTO_X-M-8,"Playfair",titleSize);}
  // Very unusual long titles must not run into the footer; continue them in the wider column.
  let titleY=48.9;
  titleLines.forEach(t=>{text(t,M,titleY,"Playfair",titleSize);titleY+=titleSize*.39;});
  let metaY=titleY+4.8;
  const scaled = Math.abs(factor-1)>.005;
  const meta = [
    recipe.prepTime,
    scaled && recipe.yieldCount>0 ? `${formatFriendlyNumber(recipe.yieldCount*factor)} ${recipe.yieldUnit}` : recipe.yieldText,
    scaled ? `Medidas ajustadas · ${formatFactor(factor)}` : "",
    recipe.author ? `Por ${recipe.author}` : "",
    recipe.rating>0 ? `Avaliação: ${recipe.rating}/5` : "",
  ].filter(Boolean);
  for(const value of meta) {
    for(const l of split(value.toUpperCase(), PHOTO_X-M-8,"Raleway",8,"bold")) {
      text(l,M,metaY,"Raleway",8,COLORS.terra,"bold");metaY+=7;
    }
  }
  const divider=Math.max(102.8,metaY+3);
  line(divider);
  const firstHeading=divider+10.6;
  const firstItem=firstHeading+10.5;
  let last:Cursor={page:1,y:firstItem};
  function drawColumn(items:string[],x:number,width:number,label:string,steps:boolean):Cursor {
    const cursor:Cursor={page:1,y:firstItem};
    text(label,x,firstHeading,"Playfair",17);
    function nextPage() { cursor.page++;makePage(cursor.page);text(label,x,44,"Playfair",17);cursor.y=54.5; }
    items.forEach((item,index)=>{
      const markerW=steps?9.5:4.8, lines=split(item,width-markerW,"Raleway",steps?9.7:9.8);
      if(cursor.y+Math.min(lines.length,2)*5.1>BOTTOM) nextPage();
      lines.forEach((l,i)=>{
        if(cursor.y>BOTTOM) nextPage();
        if(i===0){
          if(steps)text(String(index+1).padStart(2,"0"),x,cursor.y,"Playfair",12,COLORS.terra);
          else {doc.setDrawColor(COLORS.terra);doc.setLineWidth(.21);doc.circle(x+.7,cursor.y-1,.55,"S");}
        }
        text(l,x+markerW,cursor.y,"Raleway",steps?9.7:9.8);
        cursor.y+=5.05;
      });
      cursor.y+=steps?5.3:2.7;
    });
    if(cursor.page>last.page||(cursor.page===last.page&&cursor.y>last.y))last={...cursor};
    return cursor;
  }
  drawColumn(recipe.ingredients.map(i=>scaleIngredientLine(i,factor).scaled),LEFT,RIGHT-LEFT-8,"Ingredientes",false);
  doc.setPage(1);
  drawColumn(recipe.steps,RIGHT,R-RIGHT,"Modo de preparo",true);
  makePage(last.page);
  let y=last.page===1?Math.max(196.5,last.y+7):last.y+9;
  function nextNotesPage(){last.page++; makePage(last.page); y=44;}
  if(recipe.notes?.trim()){
    let noteLines=split(recipe.notes.trim(), WIDTH-11.2,"Playfair",10.2,"italic");
    // Keep the notes card together when short, split safely when long.
    while(noteLines.length){
      const needed=Math.max(24.7,15+noteLines.length*5.1);
      if(y+Math.min(needed,35)>BOTTOM)nextNotesPage();
      const count=Math.max(1,Math.floor((BOTTOM-y-15)/5.1));
      const chunk=noteLines.splice(0,count);
      const h=Math.max(24.7,15+chunk.length*5.1);
      doc.setFillColor(COLORS.cream);doc.roundedRect(M,y,WIDTH,h,1.5,1.5,"F");
      text("DICA DA FAMÍLIA",M+5.6,y+8.5,"Raleway",7,COLORS.terra,"bold");
      chunk.forEach((l,i)=>text(l,M+5.6,y+16+i*5.1,"Playfair",10.2,COLORS.ink,"italic"));
      y+=h+12.5;
      if(noteLines.length)nextNotesPage();
    }
  } else {y=Math.max(y,227);}
  if(y+37>BOTTOM)nextNotesPage();
  text("Anotações",M,y,"Playfair",14);
  [8,17.5,27,36.5].forEach(delta=>line(y+delta));
  const total=doc.getNumberOfPages();
  for(let p=1;p<=total;p++){
    doc.setPage(p);line(284.6);
    text("LIVRO DE RECEITAS DA FAMÍLIA",M,290.3,"Raleway",6.6,COLORS.muted,"bold");
    text(`${p} / ${total}`,R,290.3,"Raleway",6.5,COLORS.muted,"normal","right");
  }
  return doc;
}

export async function exportRecipeToPdf(recipe:Recipe,ownerName:string,scaleFactor=1):Promise<{photoIncluded:boolean}> {
  const [fonts,photo]=await Promise.all([loadFonts(),squarePhoto(recipe.photoUrl)]);
  const doc=buildRecipePdf(recipe,ownerName,scaleFactor,fonts,photo);
  const slug=recipe.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  doc.save(`${slug||"receita"}.pdf`);
  return {photoIncluded:Boolean(photo)};
}
