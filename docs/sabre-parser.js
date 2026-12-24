/* Interpretação estrita da tabela do decoder: campos ausentes ficam para revisão. */
window.SabreParser = (() => {
  const limpar = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  const chave = s => limpar(s).replace(/[^A-Z0-9]/g, '');
  const meses = {JAN:1,FEB:2,FEV:2,MAR:3,APR:4,ABR:4,MAY:5,MAI:5,JUN:6,JUL:7,AUG:8,AGO:8,SEP:9,SET:9,OCT:10,OUT:10,NOV:11,DEC:12,DEZ:12};
  const aliasesAeroporto = {
    SAOPAULOGUARULHOS:'GRU',GUARULHOS:'GRU',SAOPAULOCONGONHAS:'CGH',CONGONHAS:'CGH',
    RIODEJANEIROGALEAO:'GIG',RIODEJANEIROGIG:'GIG',SANTOSDUMONT:'SDU',
    MIAMIINTERNACIONAL:'MIA',MIAMIINTERNATIONAL:'MIA',MIAMIINTL:'MIA',
    NEWYORKJFKENNEDY:'JFK',NEWYORKJFKENNEDYINTL:'JFK',NEWYORKJOHNFKENNEDY:'JFK',
    NEWYORKKENNEDY:'JFK',JOHNFKENNEDY:'JFK',NEWYORKLAGUARDIA:'LGA',LAGUARDIA:'LGA',
    RALEIGHDURHAM:'RDU',NEWARKLIBERTY:'EWR',NEWYORKNEWARK:'EWR',
    LONDONHEATHROW:'LHR',LONDRESHEATHROW:'LHR',PARISCHARLESDEGAULLE:'CDG'
  };
  const aliasesCia = {AMERICANAIRLINES:'AA',DELTAAIRLINES:'DL',DELTAAIRLINESINC:'DL',DELTA:'DL',
    LATAM:'LA',LATAMAIRLINES:'LA',GOL:'G3',GOLLINHASAEREAS:'G3',AZUL:'AD',AZULLINHASAEREAS:'AD',
    UNITED:'UA',UNITEDAIRLINES:'UA',AIRFRANCE:'AF',TAP:'TP',TAPAIRPORTUGAL:'TP',TAPPORTUGAL:'TP',
    LUFTHANSA:'LH',EMIRATES:'EK',QATARAIRWAYS:'QR',COPAAIRLINES:'CM',AVIANCA:'AV',BRITISHAIRWAYS:'BA'};
  function aeroporto(texto, catalogo) {
    const c = chave(texto), codigo = /^[A-Z]{3}$/.test(c) ? c : (aliasesAeroporto[c] || aliasesAeroporto[c.replace(/0/g,'O')]);
    if (codigo && catalogo.aeroporto(codigo) !== codigo) return catalogo.aeroporto(codigo);
    // Corrige apenas nomes completos conhecidos, com correspondência única.
    // Siglas isoladas e nomes de cidades sem aeroporto não são corrigidos.
    if(c.length>=8){
      const normalizarOcr=valor=>valor.replace(/[Q0]/g,'O');
      const destinos=[...new Set(Object.entries(aliasesAeroporto).filter(([nome])=>normalizarOcr(nome)===normalizarOcr(c)).map(([,iata])=>iata))];
      if(destinos.length===1)return catalogo.aeroporto(destinos[0]);
    }
    const termos = limpar(texto).split(/[^A-Z0-9]+/).filter(t => t.length >= 4 && !['INTERNACIONAL','INTERNATIONAL','AIRPORT','AEROPORTO','INTL'].includes(t));
    const candidatos = new Map();
    for (const termo of termos) for (const item of catalogo.sugerir('aeroporto', termo)) candidatos.set(item.valor, item);
    const compat = [...candidatos.values()].filter(item => termos.length && termos.every(t => chave(item.valor + item.nome).includes(t)));
    return compat.length === 1 ? compat[0].valor : '';
  }
  function companhia(texto, catalogo) {
    const c = chave(texto), codigo = aliasesCia[c] || (/^[A-Z0-9]{2}$/.test(c) ? c : '');
    if (codigo && catalogo.companhia(codigo) !== codigo) return catalogo.companhia(codigo);
    const candidatos = catalogo.sugerir('companhia', texto).filter(i => chave(i.nome) === c);
    return candidatos.length === 1 ? candidatos[0].valor : '';
  }
  function diaMes(texto) {
    const s = limpar(texto).replace(/\s/g, ''), m = s.match(/^(\d{1,2})(JAN|FEB|FEV|MAR|APR|ABR|MAY|MAI|JUN|JUL|AUG|AGO|SEP|SET|OCT|OUT|NOV|DEC|DEZ)(\d{4})?$/);
    if (m) return {dia:Number(m[1]),mes:meses[m[2]],ano:m[3]?Number(m[3]):null};
    const n = s.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?$/);
    return n ? {dia:Number(n[1]),mes:Number(n[2]),ano:n[3]?Number(n[3]):null} : null;
  }
  function data(d, ano) {
    if (!d || !Number.isInteger(ano) || ano < 2000 || ano > 2100) return '';
    const s = `${ano}-${String(d.mes).padStart(2,'0')}-${String(d.dia).padStart(2,'0')}`;
    const instante = new Date(s+'T12:00:00Z');
    return Number.isFinite(instante.getTime()) && instante.toISOString().slice(0,10) === s ? s : '';
  }
  function hora(texto) {
    const m = String(texto).match(/\b([0-2]?\d)\s*[:h]\s*([0-5]\d)\b/i);
    return m && Number(m[1]) < 24 ? m[1].padStart(2,'0')+':'+m[2] : '';
  }
  function duracao(texto) {
    const m = limpar(texto).match(/^(\d{1,2})\s*[.:H]\s*([0-5]\d)\s*M?$/);
    return m && Number(m[1]) < 73 && Number(m[1])*60+Number(m[2])>0 ? Number(m[1])+'h '+m[2]+'m' : '';
  }
  function classe(texto) {
    const s = limpar(texto).replace(/^[^A-Z]+/,''), c = s.match(/^([A-Z])\s*[-–]/)?.[1];
    const cabine = /FIRST|PRIMEIRA/.test(s) ? 'Primeira Classe' : /BUSINESS|EXECUTIVA/.test(s) ? 'Executiva'
      : /PREMIUM/.test(s) ? 'Econômica Premium' : /ECONOM|COACH/.test(s) ? 'Econômica' : '';
    return {classe:cabine,classeDetalhe:c?'Classe '+c:''};
  }
  function dinheiro(texto) {
    const s = String(texto || '').replace(/\s/g,'');
    if (!/^(?:\d+(?:[.,]\d{2})?|\d{1,3}(?:\.\d{3})+,\d{2}|\d{1,3}(?:,\d{3})+\.\d{2})$/.test(s)) return null;
    const i = Math.max(s.lastIndexOf('.'),s.lastIndexOf(','));
    const n = i >= 0 ? Number(s.slice(0,i).replace(/[.,]/g,'')+'.'+s.slice(i+1)) : Number(s);
    return Number.isSafeInteger(Math.round(n*100)) && n >= 0 ? n : null;
  }
  function valores(texto) {
    const s = limpar(texto), ler = (rotulo,moeda='BRL') => {
      const m = s.match(new RegExp(rotulo+'\\s*[:;.]?\\s*'+moeda+'\\s*([0-9][0-9., ]*)'));
      return m ? dinheiro(m[1]) : null;
    };
    const tarifa = ler('TARIFA\\s*EQUIVALENTE'), taxas = ler('TAXAS'), total = ler('VALOR\\s*TOTAL');
    const m = s.match(/CAMBIO\s*[:;.]?\s*BRL\s*(\d+(?:[.,]\d{1,7})?)/);
    const cambio = m ? Number(m[1].replace(',','.')) : null;
    return {tarifa,taxas,total,cambio:Number.isFinite(cambio)&&cambio>0?cambio:null,tarifaUSD:ler('VALOR\\s*DA\\s*TARIFA','USD')};
  }
  const cabecalho = ['DATA','SEMANA','CIAAEREA','VOO','CLASSE','ORIGEM','DESTINO','SAIDA','CHEGADA','DURACAO','AERONAVE','ESCALAS','STATUS'];
  function interpretar(bruto, referencia, catalogo) {
    if (!catalogo || !Array.isArray(bruto?.tabela) || bruto.tabela.length < 2 || bruto.tabela.length > 21 || bruto.tabela.some(l => !Array.isArray(l) || l.length !== 13))
      throw Error('Não foi possível identificar os trechos do decoder Sabre.');
    const header = bruto.tabela[0].map(chave);
    if (header.filter((s,i)=>s===cabecalho[i]||s.includes(cabecalho[i])).length < 8 || !header[5].includes('ORIGEM') || !header[6].includes('DESTINO'))
      throw Error('O cabeçalho não foi reconhecido com segurança. Use um print mais nítido da tabela completa.');
    const hoje = referencia || new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hoje) || data(diaMes(hoje.slice(8,10)+'/'+hoje.slice(5,7)),Number(hoje.slice(0,4))) !== hoje) throw Error('Data atual inválida. Confira o relógio do computador.');
    const avisos = [], anoBase = Number(hoje.slice(0,4));
    let anterior = hoje;
    const trechos = bruto.tabela.slice(1).filter(l=>l.some(Boolean)).map((row,i) => {
      const [dia,semana,cia,voo,cabine,origem,destino,saida,chegada,tempo,aviao,escalas] = row.map(t=>String(t||'').trim().slice(0,180));
      const d = diaMes(dia);
      let dataFormatada = '';
      for (const ano of [anoBase,anoBase+1]) {
        if(d?.ano && d.ano!==ano)continue;
        const candidata=data(d,ano);
        if(candidata && candidata>=anterior){dataFormatada=candidata;break;}
      }
      const anoAtual=dataFormatada?Number(dataFormatada.slice(0,4)):null;
      const t = {origemNome:aeroporto(origem,catalogo),destinoNome:aeroporto(destino,catalogo),
        companhia:companhia(cia,catalogo),companhiaOperadora:'',voo:/^\d{1,5}[A-Z]?$/.test(voo.replace(/\s/g,''))?voo.replace(/\s/g,''):'',
        ...classe(cabine),dataFormatada,saida:hora(saida),chegada:hora(chegada),
        aeronave:/^[A-Z0-9][A-Z0-9 /.-]{0,60}$/i.test(aviao)?aviao:'',escalas:/^\d{1,2}$/.test(escalas)?escalas:'',duracao:duracao(tempo)};
      const marca = limpar(chegada).replace(/\s/g,'').match(/(\d{1,2}(?:JAN|FEB|FEV|MAR|APR|ABR|MAY|MAI|JUN|JUL|AUG|AGO|SEP|SET|OCT|OUT|NOV|DEC|DEZ)(?:\d{4})?)/)?.[1];
      const marcaIlegivel = !marca && /[(){}]/.test(chegada);
      const dc = marca ? diaMes(marca) : marcaIlegivel ? null : d;
      const anoChegada = dc?.ano || (anoAtual && d?.mes===12 && dc?.mes===1 ? anoAtual+1 : anoAtual);
      t.dataChegada = data(dc,anoChegada); t.dataChegadaManual = Boolean(t.dataChegada); t.duracaoManual = Boolean(t.duracao);
      if(marcaIlegivel)avisos.push(`Trecho ${i+1}: a indicação de chegada em outra data não ficou legível. Confira no formulário.`);
      if (dataFormatada && t.dataChegada && t.dataChegada < dataFormatada) {t.dataChegada='';avisos.push(`Trecho ${i+1}: confira a data de chegada.`);}
      for (const [campo,nome] of [['origemNome','aeroporto de origem'],['destinoNome','aeroporto de destino'],['companhia','companhia aérea'],['voo','número do voo'],['classe','classe'],['saida','saída'],['chegada','chegada'],['escalas','escalas']])
        if (!t[campo]) avisos.push(`Trecho ${i+1}: revise ${nome}; o campo não foi identificado.`);
      if (!dataFormatada) avisos.push(`Trecho ${i+1}: a data não pôde ser validada.`);
      if (dataFormatada) {
        const dias=['DOMINGO','SEGUNDA','TERCA','QUARTA','QUINTA','SEXTA','SABADO'];
        const diaLido=dias.findIndex(diaSemana=>chave(semana).includes(diaSemana));
        if(diaLido>=0 && diaLido!==new Date(dataFormatada+'T12:00:00Z').getUTCDay()) avisos.push(`Trecho ${i+1}: a data calculada não corresponde ao dia da semana do print. Confira.`);
      }
      if(dataFormatada)anterior=dataFormatada;
      return {...t,lido:{data:dia,origem,destino,companhia:cia,classe:cabine}};
    });
    if (!trechos.length || !trechos.some(t=>t.voo&&t.saida)) throw Error('Nenhum voo foi identificado com segurança. Use um print mais nítido.');
    const v=valores(bruto.textoValores), soma=v.tarifa!==null&&v.taxas!==null?Math.round(v.tarifa*100)+Math.round(v.taxas*100):null;
    const valoresValidos = v.tarifa>0 && v.taxas!==null && (v.total===null || Math.abs(soma-Math.round(v.total*100))<=1);
    if (!valoresValidos) avisos.push('Tarifa e taxas não foram reconhecidas ou não conferem com o total. Os valores ficarão em branco para preenchimento manual.');
    if (!v.cambio) avisos.push('O câmbio não foi identificado. Informe-o no comparativo antes de gerar a cotação internacional.');
    avisos.push('Companhia operadora, família tarifária, reembolso e bagagens não constam neste modelo. Confirme essas informações no formulário.');
    return {trechos,valores:v,valoresValidos,avisos:[...new Set(avisos)],titulo:'Voos do Sabre'};
  }
  return {interpretar,dinheiro,valores,diaMes};
})();
