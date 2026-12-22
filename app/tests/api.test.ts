import test from "node:test";
import assert from "node:assert/strict";
import {mapRecipe, recipePayload, listRecipes, favoriteRecipe, transcribeRecipe} from "../src/utils/recipeApi.ts";
const row = {ID:7,"Título":"Bolo","Categorias":"Bolos, Festa","Tempo Medio":"1h 20min",Rendimento:"8 porções","Origem/Autor":"Família","Avaliação":4,Favorita:"Sim",Ingredientes:"2 ovos\n1 xícara","Modo de Preparo":"Misture\nAsse",Foto:"https://example.com/a.jpg","Tipo Forma":"redonda","Forma Diametro":20,"Forma Altura":5};
test("converte linha da planilha e preserva categorias, rendimento, foto e forma na edição",()=>{
 const r=mapRecipe(row), p=recipePayload({...r,rating:5},r);
 assert.equal(r.id,"7");assert.equal(r.prepMinutes,80);assert.equal(r.yieldCount,8);assert.deepEqual(r.ingredients,["2 ovos","1 xícara"]);assert.equal(r.pan?.diameterCm,20);
 assert.equal(p.categorias,"Bolos, Festa");assert.equal(p.diametro,20);assert.equal(p.alturaForma,5);assert.equal(p.foto,"");assert.equal(p.avaliacao,5);
});
test("listar: sucesso e erro de rede/contrato",async()=>{
 const orig=globalThis.fetch;
 try{
 globalThis.fetch=async()=>Response.json({status:"ok",receitas:[row]});
 assert.equal((await listRecipes())[0].title,"Bolo");
 globalThis.fetch=async()=>Response.json({status:"erro",mensagem:"Falha"});
 await assert.rejects(listRecipes(),/Falha/);
 globalThis.fetch=async()=>{throw new Error("offline")};
 await assert.rejects(listRecipes(),/offline/);
 }finally{globalThis.fetch=orig}
});
test("favoritar e transcrever usam o contrato existente sem chave Gemini",async()=>{
 const orig=globalThis.fetch;
 try{
 globalThis.fetch=async(_url,config)=>{
 const payload=JSON.parse(String(config?.body));
 if(payload.action==="favoritar") {assert.equal(payload.id,"7");assert.equal(payload.favorita,"Sim");return Response.json({status:"ok"});}
 assert.equal(payload.action,"lerReceitaIA");assert.deepEqual(payload.imagens,["data:image/jpeg;base64,AA"]);return Response.json({status:"ok",receita:{titulo:"Bolo",ingredientes:"Ovos\nFarinha",modoPreparo:"Misture"}});
 };
 await favoriteRecipe("7",true);assert.deepEqual((await transcribeRecipe({imageBase64:"AA",mimeType:"image/jpeg"})).ingredients,["Ovos","Farinha"]);
 }finally{globalThis.fetch=orig}
});
