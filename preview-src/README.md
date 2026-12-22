# Livro de Receitas — preview V2
Nova interface React/Vite, integrada ao mesmo Google Apps Script da versão principal.
`npm ci`, `npm run lint`, `npm test`, `npm run build`, `npm run preview`.
Build relativo para publicação no subdiretório /preview/ do GitHub Pages.
As ações listar, salvar, editar, favoritar e lerReceitaIA seguem o contrato da versão principal. O preview usa a planilha real: edição, criação, favoritos e avaliações alteram o acervo original quando confirmados. Sem chave Gemini no navegador. Coleções, tema, perfil e marcações são locais ao preview. Exclusão/importação em lote não estão habilitadas pois o contrato atual não as documenta. Não há migração de dados.
