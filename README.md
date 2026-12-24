# Maringá Finder Web

Comparativo manual de cotações aéreas para consultores da Maringá Turismo. Versão **0.2.1**, adaptada do Comparativo Manual da extensão **2.0.16**, com preenchimento opcional por imagem do decoder Sabre.

A aplicação está publicada no GitHub Pages: **[Abrir Maringá Finder Web](https://maringaturismo.github.io/maringa-finder-web/)**.

O repositório e o site são públicos, conforme autorização do responsável em 23/12/2026. O site não possui login nesta etapa e pode ser usado pelo navegador, sem instalação. Os arquivos servidos estão em `docs/`.

Esta é a publicação na conta **maringaTurismo**, copiada com seu histórico de `reLeonardi/maringa-finder-web`. As próximas alterações desta versão devem ser feitas neste repositório da Maringá.

## O que foi preservado

- Identidade visual, logos da Maringá e seleção opcional de Banco Safra.
- Até três opções independentes, com edição, exclusão e visualização direta.
- Aeroportos e companhias por sigla; companhia comercial e operadora, voo, aeronave, classe e detalhe pelo lápis.
- Datas, horários, duração com fusos e edição manual, indicação de chegada em outro dia e escalas.
- Tarifa e taxas por fonte, Total + Taxas (BRL), câmbio manual por fonte e Total + Taxas (USD). Alternativas nacionais sem USD.
- Herança do câmbio da primeira fonte e data automática da cotação.
- Reembolso obrigatório, bagagens, assento, item pessoal, detalhes e Regra Tarifária - Observações por opção.
- Adicionar limpa o formulário; Editar recupera os campos; Visualizar salva o preenchimento atual, sem exigir adicionar antes.
- Informações de viagem por país, campos editáveis e avisos finais obrigatórios definidos somente no código.
- Visualização, Salvar como PDF e Copiar imagem.

O projeto é independente de [maringa-finder-agente](https://github.com/reLeonardi/maringa-finder-agente). Nenhum arquivo da extensão foi modificado. A referência utilizada é o commit [b175331](https://github.com/reLeonardi/maringa-finder-agente/commit/b1753317a8cd46a8adee3aa47efc914bd87ab444).

## Executar localmente

Com Node.js 22 ou superior, na pasta do projeto:

```sh
npm start
```

Abra `http://127.0.0.1:4173/`. Não é necessário instalar dependências para servir o site. Para outro número de porta, defina a variável `PORT` antes de executar.

Para desenvolver e verificar:

```sh
npm ci
npm run check
npm test
```

Não há build de produção: basta servir o conteúdo de `docs/`, mantendo os nomes e caminhos relativos dos arquivos. O site funciona também sob um subdiretório, como o endereço de projeto do GitHub Pages.

## Uso e consultas externas

### Preencher com print do decoder Sabre

Abra **Preencher por imagem do Sabre**, selecione um PNG/JPEG/WebP ou clique na área indicada e cole com Ctrl+V. Confira a tabela reconhecida e clique em **Preencher campos desta opção**. A imagem preenche somente o formulário atual; use as opções normais de adicionar, editar ou visualizar para continuar. A substituição de um rascunho existente exige confirmação.

São lidos os trechos, datas e horários locais, companhia comercial, voo, cabine/letra da classe, aeronave, duração, escalas, tarifa equivalente em BRL, taxas e câmbio. O USD total continua calculado sobre tarifa mais taxas. O prazo da tarifa não é interpretado como data do voo. Companhia operadora, família tarifária, reembolso e bagagens ficam para confirmação do consultor quando ausentes. Reembolso continua obrigatório e sem valor padrão.

O reconhecimento roda no navegador, sem API paga, upload de imagem ou banco. O motor e o modelo são carregados do próprio site apenas ao selecionar/colar uma imagem. Os modelos deste piloto são os prints tabulares do decoder Sabre, com treze colunas, conforme os exemplos validados. OCR pode errar caracteres: o consultor deve revisar os dados antes de enviar a cotação. Se a tabela estiver cortada ou ilegível, o preenchimento manual continua disponível.

Arquitetura e dependências em [OCR-SABRE.md](OCR-SABRE.md).

Consulte [MANUAL.md](MANUAL.md) para o preenchimento e a exportação.

A consulta AVP ocorre somente após Pesquisar documentação ou Adicionar país. A leitura automática depende da disponibilidade da fonte e da permissão CORS que ela conceder ao site. A extensão possui permissões diferentes de uma página web; a hospedagem estática não elimina essa restrição.

Quando a consulta não puder ser concluída, os campos continuam editáveis e o botão Abrir fonte AVP permanece disponível. Há também Importar página da AVP: o consultor salva a página do país como HTML e escolhe esse arquivo. A leitura e a extração ocorrem localmente, sem upload. O país identificado pela página é conferido quando há metadados canônicos. Conteúdo importado deve ser revisado pelo consultor.

O câmbio é manual nesta versão, como no manual da extensão; a conversão de tarifa mais taxas é local. Não há consulta automática ao BCB.

## Dados e acesso

- Cotações e alterações permanecem na memória da aba. Recarregar ou fechar a página inicia um novo preenchimento.
- Não há banco, gravação em armazenamento do navegador, analytics ou envio de cotações para o GitHub.
- PDFs e imagens são gerados no navegador. A cópia de imagem exige contexto seguro (HTTPS ou servidor local) e permissão do navegador.
- A consulta AVP envia apenas a solicitação da página do país, sem cookies de autenticação. Como em qualquer acesso à internet, o fornecedor recebe os dados técnicos da requisição.
- Login e controle corporativo de acesso são etapas futuras. O site e seus arquivos são públicos; as cotações preenchidas não são publicadas nem gravadas pelo aplicativo.

Configuração de publicação e limites da hospedagem em [PUBLICACAO.md](PUBLICACAO.md).

## Estrutura

| Arquivo/pasta | Objetivo |
| --- | --- |
| `docs/index.html` | Entrada do comparativo manual |
| `docs/comparativo.js` | Formulário, opções, validações, totais, prévia e imagem |
| `docs/comparativo.css` | Identidade visual, layout responsivo e impressão |
| `docs/catalogo.js` | Sugestões locais de aeroportos, cidades e companhias |
| `docs/duracao.js` | Datas e duração com fusos dos aeroportos |
| `docs/cambio.js` | Validação e conversão do câmbio manual |
| `docs/documentacao.js` | Países, AVP, importação local de HTML e avisos finais |
| `docs/marcas.js` | Clientes, logos e suas proporções |
| `scripts/` | Servidor local e verificação de arquivos |
| `tests/` | Testes automatizados do manual e adaptações web |

Catálogos e atribuições em [DADOS-CATALOGO.md](DADOS-CATALOGO.md). Validações realizadas em [VALIDACAO.md](VALIDACAO.md).

## Próximas etapas

1. Validar o piloto com os consultores.
2. Definir acesso corporativo e autenticação com o TI.
3. Planejar separadamente a entrada dos dados do Lemontech, por extensão auxiliar ou integração autorizada. O site não lê outras abas.

A leitura de outros layouts e documentos pode ser adicionada posteriormente; este piloto atende à tabela do decoder Sabre.


Atualização 0.2.1: removido o campo de ano. Datas sem ano usam a próxima ocorrência a partir da data atual em Brasília (ano atual ou seguinte), mantendo a sequência dos trechos e a virada de ano na chegada. Datas continuam editáveis no formulário.
