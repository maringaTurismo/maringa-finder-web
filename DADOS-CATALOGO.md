# Catálogo local de nomes

`catalogo.js` fornece sugestões e expande siglas digitadas, sem consultas externas durante o uso da extensão.

## Aeroportos

- Fonte: [OurAirports — dados abertos](https://ourairports.com/data/).
- Arquivo: <https://davidmegginson.github.io/ourairports-data/airports.csv>, obtido em 22/12/2026.
- SHA-256 do CSV utilizado: `8de02b2b84e2188775173fc6b12e6efcc0a9f0266101df4171c5a2078d452f96`.
- Licença da fonte: domínio público, conforme os termos publicados pelo OurAirports.
- Recorte: 8.951 códigos IATA de três letras, em aeroportos grandes, médios, pequenos ou bases de hidroaviões. Registros de instalações fechadas, heliportos e códigos ambíguos entre instalações diferentes não são usados para expansão automática.
- Guarda município e nome completo. O comparativo usa `SIGLA - cidade`, mantendo o padrão visual existente; o nome completo aparece nas sugestões. Algumas cidades internacionais recebem a forma usual em português, como Nova Iorque e Londres.

## Companhias

Catálogo inicial de 35 códigos e nomes comerciais, incluindo LA/LATAM, G3/GOL, AD/Azul, AA/American Airlines e DL/DELTA. Referência para conferência dos códigos: [diretório de membros da IATA](https://www.iata.org/en/about/members/airline-list/), incluindo as páginas de [LATAM](https://www.iata.org/en/about/members/airline-list/latam-airlines-group/98/), [GOL](https://www.iata.org/en/about/members/airline-list/gol-linhas-aereas/406/), [Azul](https://www.iata.org/en/about/members/airline-list/azul-brazilian-airlines/440/), [American Airlines](https://www.iata.org/en/about/members/airline-list/american-airlines/22/) e [Delta](https://www.iata.org/en/about/members/airline-list/delta-air-lines/72/).

## Comportamento e manutenção

A expansão acontece ao sair do campo ou salvar. Durante a digitação, são oferecidas até vinte sugestões por código, cidade ou nome, para permitir pesquisar nomes sem completar equivocadamente uma sigla parcial.

Textos completos já recebidos do Lemontech ou informados pelo consultor são preservados. Siglas fora do catálogo continuam editáveis; o sistema não inventa um nome para elas. Não é um catálogo completo de companhias ou garantia de vigência operacional dos códigos. Atualizações do catálogo são distribuídas junto com a extensão.

O cálculo de duração permanece no módulo `duracao.js`, com sua base de fusos OpenFlights e as regras atuais de horário de verão do navegador. A existência de um nome neste catálogo não garante que exista fuso na base de duração. Sem datas/horários/fuso seguros, o campo fica para conferência manual.
