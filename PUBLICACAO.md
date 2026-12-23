# Publicação no GitHub Pages

O conteúdo de `docs/` está pronto para hospedagem estática. A aplicação não precisa de servidor de aplicação, variáveis secretas ou banco.

## Situação da publicação

Publicado em 23/12/2026, após autorização do responsável para tornar o repositório público e habilitar o Pages.

- Site: https://releonardi.github.io/maringa-finder-web/
- Repositório público: https://github.com/reLeonardi/maringa-finder-web
- Fonte: branch `main`, pasta `/docs`, com HTTPS obrigatório.
- Aplicação estática, sem login nesta etapa. O código e os logos são públicos. Cotações preenchidas permanecem na memória da aba e não são enviadas ao GitHub pelo aplicativo.
- A extensão continua independente e não foi alterada para esta publicação.

## Acesso e decisões futuras

O acesso público foi autorizado para este piloto. Para restringir o uso futuramente, definir autenticação e hospedagem compatível com o TI; não basta ocultar a URL.

O GitHub Free disponibiliza Pages em repositórios públicos; publicação a partir de um repositório privado exige plano compatível. Não mudar a visibilidade do repositório para contornar essa condição sem autorização do responsável.

Conferir também os termos e limites do Pages para a finalidade corporativa escolhida. Referências oficiais:

- https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

## Configuração aplicada

1. Abrir Settings → Pages no repositório `reLeonardi/maringa-finder-web`.
2. Em Build and deployment, escolher Deploy from a branch.
3. Selecionar `main` e a pasta `/docs`.
4. Salvar e aguardar o deployment do Pages terminar com sucesso.
5. Usar o endereço informado pelo próprio GitHub. Conferir HTTPS, logos, preenchimento, impressão, cópia de imagem e comportamento da consulta AVP na origem publicada.

O arquivo `docs/.nojekyll` permite servir os arquivos diretamente. As referências relativas suportam o subdiretório do projeto.

Uma atualização em `docs/` passa a fazer parte do site após o deployment correspondente. O repositório da extensão não participa dessa publicação.

## Limites funcionais da hospedagem estática

- Não executa uma API própria nem autenticação de servidor.
- A pesquisa AVP depende de permissão de leitura entre origens; há edição manual e importação local quando a consulta não funcionar.
- Copiar imagem requer HTTPS e suporte/permissão do navegador.
- A leitura de outra aba do Lemontech não faz parte desta publicação.
