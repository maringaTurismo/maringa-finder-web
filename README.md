# Maringá Finder Web

Versão web do Maringá Finder, desenvolvida em paralelo à extensão Chrome.

## Estado atual

Repositório privado criado com a proposta e o plano inicial. A aplicação web ainda não foi implementada nem publicada.

A extensão existente permanece independente, no repositório [maringa-finder-agente](https://github.com/reLeonardi/maringa-finder-agente). Este projeto não modifica nem publica alterações nela.

## Objetivo

Permitir que consultores montem comparativos de cotações pelo navegador, sem instalar a extensão para o preenchimento manual. Preservar os campos, cálculos, identidade visual e exportações já validados.

Referência funcional inicial: extensão 2.0.16, commit [b175331](https://github.com/reLeonardi/maringa-finder-agente/commit/b1753317a8cd46a8adee3aa47efc914bd87ab444). O reaproveitamento do código será feito por adaptação, sem sincronização automática entre os projetos.

## Primeiro escopo: Comparativo Manual

- Até três opções independentes, com edição, exclusão e visualização direta.
- Origem/destino padronizados por sigla; companhias comercial e operadora.
- Datas, horários, aeronave, voo, classe e detalhe opcional da classe.
- Duração calculada com fusos, permitindo edição e indicação de mudança de dia.
- Fontes editáveis, tarifa, taxas, Total + Taxas (BRL), câmbio manual e Total + Taxas (USD).
- Totais e conversão automáticos; alternativas nacionais sem USD.
- Benefícios e regras tarifárias, confirmação obrigatória do reembolso e observações por opção.
- Logos da Maringá e seleção opcional de cliente, inicialmente Banco Safra.
- Prévia, salvar como PDF e copiar imagem.
- Avisos finais obrigatórios, definidos no código e sem edição pelo consultor.
- Informações de viagem editáveis; viabilidade da consulta AVP diretamente no navegador a validar.

## Dados e arquitetura proposta

Interface em HTML, CSS e JavaScript, com processamento das cotações no navegador. Sem banco de cotações no escopo inicial. Não registrar os dados dos voos ou valores em logs de aplicação.

A ausência de banco não torna o acesso privado. Controle de acesso corporativo, eventual autenticação e requisitos de segurança serão definidos antes da distribuição ampla. Senhas ou chaves secretas não devem ficar no código entregue ao navegador.

## Leitura do Lemontech

O objetivo futuro inclui manter as entradas manual e automática no mesmo sistema web. Um site independente não consegue ler o DOM de outra aba do Lemontech.

A captura poderá ser estudada com extensão auxiliar autorizada ou integração com o fornecedor. Essa etapa será planejada separadamente, sem alterar a extensão atual. Leitura de imagens/OCR permanece fora do primeiro escopo.

## Próximos passos

1. Adaptar o Comparativo Manual para execução web, removendo dependências de APIs Chrome desse fluxo.
2. Validar formulário, cálculos, responsividade, logos, impressão e área de transferência em HTTPS.
3. Avaliar restrições de acesso à AVP e outras consultas externas; manter alternativa editável quando necessário.
4. Definir hospedagem e acesso com o TI. GitHub Pages é uma possibilidade técnica para a interface estática, condicionada ao plano, visibilidade, termos de uso e requisitos corporativos; não está habilitado.
5. Realizar piloto com consultores.
6. Planejar o recebimento dos dados do Lemontech.

## Regras de evolução

- Alterações deste repositório não devem ser aplicadas à extensão sem solicitação específica.
- Funcionalidades existentes devem ser reaproveitadas com validação, mantendo a experiência visual.
- Dados incompletos ou ambíguos devem ser apresentados para conferência, sem preenchimento por suposição.
- O site não deve ser apresentado como publicado ou pronto enquanto a implementação e a validação estiverem pendentes.
