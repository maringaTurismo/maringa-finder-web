// Conversão local com câmbio informado pelo consultor. Sem consultas ou armazenamento.
window.CambioFinder = (() => {
  function dataBrasil(agora = new Date()) {
    const partes = new Intl.DateTimeFormat('en-US', {timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(agora);
    const valor = tipo => partes.find(p => p.type === tipo).value;
    return `${valor('year')}-${valor('month')}-${valor('day')}`;
  }
  function validar(valor,data,origem) {
    const hoje=dataBrasil();
    const d=new Date(data+'T12:00:00Z');
    const idade=(new Date(hoje+'T12:00:00Z')-d)/86400000;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data||'') || !Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==data || idade<0 || idade>30 || !Number.isFinite(valor) || valor<=0 || valor>1000000) throw new Error('Confira o valor e a data do câmbio (até 30 dias anteriores).');
    return {valor,data,origem,consultadoEm:new Date().toISOString(),fonte:origem==='manual'?'':'https://www.bcb.gov.br/conversao'};
  }
  function converter(brl,cambio) { return cambio && Number.isFinite(cambio.valor) && cambio.valor>0 ? brl/cambio.valor : null; }
  function nota(cambio) {
    if (!cambio) return 'Conversão para USD indisponível. Valores apresentados em BRL.';
    const hora=cambio.dataHoraCotacao?.slice(11,16);
    let texto='Valores em USD calculados a partir dos valores em BRL, considerando o câmbio de R$ '+
      cambio.valor.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:7})+
      ' por US$ 1,00, referente a '+cambio.data.split('-').reverse().join('/')+(hora?' às '+hora+' (horário de Brasília)':'')+'. Fonte: '+
      (cambio.origem==='manual'?'câmbio informado pelo consultor.':'Banco Central do Brasil — '+(cambio.origem||'dólar compra')+' (USD → BRL).');
    if(cambio.origem!=='manual')texto+=' Referência automática: fechamento da última data com cotação anterior à consulta; sem boletins do dia atual.';
    if(cambio.consultadoEm)texto+=' Verificado em '+new Date(cambio.consultadoEm).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+' (Brasília).';
    return texto;
  }
  return {converter,nota,dataBrasil,validar};
})();
