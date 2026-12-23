# Validação da versão web 0.1.0

Referência funcional: Comparativo Manual da extensão 2.0.16, commit `b1753317a8cd46a8adee3aa47efc914bd87ab444`.

## Testes automatizados

19 testes aprovados com Node.js e linkedom, cobrindo:

- Sugestões de aeroportos e companhias, classes e detalhe editável.
- Duração, datas de chegada, fusos, horário de verão, linha internacional de data e edição manual.
- Tarifas, taxas, soma em centavos, BRL/USD e câmbio individual/herdado.
- Validação visual de obrigatórios, reembolso e valores inválidos.
- Opções independentes, limpeza, recuperação, salvar, visualização direta e limite de três opções.
- Logos, proporções, observações e bloco final obrigatório.
- Inicialização web sem APIs Chrome, sem consulta no carregamento e sem consulta automática ao BCB.
- Falha de consulta AVP, importação de HTML, identificação do país, preservação de edições e concorrência entre consulta e importação.
- Países agrupados, trânsito, exclusão e observações em viagens nacionais.
- Mensagem para navegador sem suporte à cópia de imagem.

Verificação adicional de sintaxe e caminhos dos arquivos com `npm run check`.

## Navegador real

Verificação em Chromium headless, idioma pt-BR e fuso America/Sao_Paulo, com data fixa e dados fictícios:

- Entrada direta por HTTP local, sem parâmetro de modo e sem extensão instalada.
- Formulário completo, sinais de obrigatoriedade, adicionar/limpar/editar/salvar e visualização direta.
- Totais e câmbios de três fontes, duas opções, viagem internacional e nacional.
- Colunas de fontes conferidas em larguras 1280, 900, 520 e 390 px.
- Logos Maringá e Safra, detalhe Classe W e indicação +1 dia.
- Consulta AVP simulada com sucesso e com falha; importação pelo seletor real de arquivos.
- PDF gerado e cópia real de PNG para a área de transferência, com leitura de confirmação.
- Recarregamento inicia uma cotação vazia, sem recuperar dados de armazenamento.

No mesmo cenário de preenchimento, a tela inicial e o PNG exportado foram idênticos aos da extensão 2.0.16, byte a byte. As opções salvas também foram comparadas e coincidiram. As duas páginas do PDF coincidiram em texto e pixels renderizados.

## Publicação em 23/12/2026

Repositório tornado público e GitHub Pages habilitado com autorização do responsável. Deployment [51399579378](https://github.com/reLeonardi/maringa-finder-web/actions/runs/51399579378) concluído com sucesso, servindo `main` → `/docs`, com HTTPS obrigatório.

No endereço https://releonardi.github.io/maringa-finder-web/ foi conferido:

- Carregamento direto do formulário e dos logos Maringá e Banco Safra.
- Preenchimento fictício GRU–MIA, normalização de aeroportos e companhia, duração de 8h 30m com fusos e indicação de chegada +1 dia.
- Tarifa de R$ 1.000,00 + R$ 100,00 em taxas = R$ 1.100,00; câmbio manual 5,78; total de US$ 190,31.
- Visualização direta, regras da opção e avisos finais.
- Cópia de imagem concluída com a confirmação “Imagem copiada. Cole com Ctrl+V.”.
- Recarregar limpou o teste e restaurou o formulário vazio.

A impressão/PDF mantém a validação local descrita acima. A consulta AVP real não foi validada na origem publicada nesta etapa.

## Limites da validação

A consulta AVP foi simulada nos testes reprodutíveis. Disponibilidade e permissão CORS devem ser conferidas na origem de hospedagem definitiva. O teste local não comprova acesso corporativo, autenticação ou compatibilidade com todos os navegadores. A publicação no Pages foi verificada separadamente, como descrito acima.

Nenhuma sessão real do Lemontech nem cotação de cliente foi usada. A extensão de referência não foi alterada. PDFs, imagens e páginas de teste com dados fictícios ficam fora dos arquivos publicados.
