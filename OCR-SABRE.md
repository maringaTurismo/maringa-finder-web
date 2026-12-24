# Importação de imagens do decoder Sabre — 0.2.1

## Fluxo e responsabilidade

O consultor seleciona ou cola uma imagem por opção, revisa as datas calculadas e o resultado. Nenhum rascunho existente é substituído sem marcar a confirmação. A importação não adiciona uma opção automaticamente, não muda o cliente/logos, não pesquisa documentação e não gera o comparativo sem a revisão normal do formulário.

Os campos continuam editáveis. Reembolso é obrigatório e começa vazio, mesmo ao importar durante uma edição. Operadora, família tarifária e benefícios não são inferidos da companhia comercial, da letra de reserva ou da ausência de um ícone.

## Componentes

| Arquivo | Responsabilidade |
| --- | --- |
| `docs/sabre-ocr.js` | Valida imagem, encontra as linhas/colunas, prepara os recortes e coordena o worker local; trata seleção azul e relê células ambíguas |
| `docs/sabre-parser.js` | Interpreta dados tabulares, normaliza aeroportos/companhias, trata datas e virada de ano, separa tarifa/taxas/câmbio e sinaliza lacunas |
| `docs/sabre-importacao.js` | Arquivo/Ctrl+V, progresso, cancelamento, revisão e confirmação de substituição |
| `docs/comparativo.js` — `ComparativoSabre` | Aplica apenas campos conhecidos no rascunho e preserva as validações e exportações existentes |
| `docs/vendor/ocr/` | Motor/modelo oficiais locais, licenças, proveniência e manifesto |
| `scripts/vendor-ocr.cjs` | Reprodução dos arquivos locais a partir das versões fixadas no npm |

## Datas, valores e incertezas

- O ano usa a próxima ocorrência do dia/mês a partir de hoje em Brasília, limitado ao ano atual ou seguinte. Dia/mês são lidos da coluna DATA; o prazo da tarifa é ignorado como data do voo. Há aviso se o data calculada divergir do dia da semana do print.
- Chegada em outra data, incluindo mudança de mês/ano, mantém sua data explícita. Marca ilegível é sinalizada para conferência; o formulário conserva o cálculo habitual com fusos quando os dados forem suficientes.
- `8.35` na coluna de duração significa 8h 35m, não 8,35 horas. Duração consistente com o cálculo do formulário permanece automática; uma duração diferente lida no print fica editável para revisão.
- A letra de reserva vira detalhe, como Classe Z; BUSINESS vira Executiva, FIRST vira Primeira Classe. Não determina marca/família tarifária.
- Usa TARIFA EQUIVALENTE em BRL, TAXAS em BRL e CAMBIO em BRL por USD. VALOR DA TARIFA em USD não é tratado como total com taxas. A soma é conferida em centavos com VALOR TOTAL, quando legível.
- Tarifa/taxas ausentes ou divergentes deixam os valores em branco, exigindo preenchimento manual. Câmbio não identificado não herda silenciosamente o da opção anterior.
- Aeroporto ambíguo não recebe uma sigla arbitrária. Campos sem identificação ficam para revisão. O piloto não promete leitura de qualquer imagem/layout.

## Processamento, limites e publicação

PNG, JPEG e WebP de até 10 MB, largura mínima de 600 pixels e até 20 milhões de pixels. A leitura tem cancelamento e limite de dois minutos. Recursos da imagem são liberados ao remover/substituir o print e ao sair da página. As imagens e resultados não são enviados em requisições HTTP nem persistidos no aplicativo.

Tesseract.js 7.0.0, core 7.0.0 e modelo inglês `best_int` do pacote de dados 1.0.0 são servidos no mesmo domínio, sem CDN. A primeira leitura transfere o motor/modelo estáticos; o tempo depende da conexão e do computador. Não há cobrança por leitura de uma API.

A CSP autoriza worker somente da própria origem e compilação WebAssembly com `wasm-unsafe-eval`; não libera `unsafe-eval`, scripts externos, frames ou formulários de envio. `connect-src` inclui a própria origem para buscar o modelo e mantém os domínios AVP já usados. O cache persistente do motor está desativado com `cacheMethod: none`.

Publicar sempre `main` → `/docs`, com todos os arquivos de vendor e manifesto. Os exemplos enviados pelo usuário e os resultados de teste não fazem parte do repositório público. A extensão e o repositório pessoal não são alterados.


Atualização 0.2.1: removido o campo de ano. Datas sem ano usam a próxima ocorrência a partir da data atual em Brasília (ano atual ou seguinte), mantendo a sequência dos trechos e a virada de ano na chegada. Datas continuam editáveis no formulário.
