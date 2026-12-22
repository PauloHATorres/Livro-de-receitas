# Livro de Receitas — V2
Nova interface React/Vite, integrada ao mesmo Google Apps Script da versão principal.
`npm ci`, `npm run lint`, `npm test`, `npm run build`, `npm run preview`.
Build relativo para publicação na raiz do GitHub Pages. O código-fonte fica em app/; o conteúdo de app/dist/ corresponde aos arquivos publicados na raiz. A versão anterior está preservada na branch backup/app-v1-2026-12-22.
As ações listar, salvar, editar, favoritar e lerReceitaIA seguem o contrato da versão principal. O aplicativo usa a planilha real: edição, criação, favoritos e avaliações alteram o acervo original quando confirmados. Sem chave Gemini no navegador. Coleções, tema, perfil e marcações são locais ao navegador. Exclusão/importação em lote não estão habilitadas pois o contrato atual não as documenta. Não há migração de dados.
