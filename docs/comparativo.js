const $ = seletor => document.querySelector(seletor);
const editor = $('#editor'), previa = $('#previa'), fontes = $('#fontes'), erro = $('#erro');
const opcoes = [];
let pesquisa, emEdicao = null, alterado = false;
let documentoExportado = null;
let cambioManualPadrao='',cambioPadraoBase='';
let proximoDetalheClasse=0;
const moeda = (valor, currency) => valor === null ? '—' : valor.toLocaleString('pt-BR',{style:'currency',currency});
const clonar = dado => JSON.parse(JSON.stringify(dado));
const campos = [
  ['origemNome','Origem','text'],['destinoNome','Destino','text'],['dataFormatada','Data','date'],
  ['companhia','Cia. aérea','text'],['companhiaOperadora','Operado por','text'],['voo','Voo','text'],['aeronave','Aeronave','text'],
  ['classe','Classe','text'],['saida','Saída','time'],['chegada','Chegada','time'],['duracao','Duração','text'],['escalas','Escalas','number']
];
const cabecalho = ['Origem','Destino','Data','Cia. aérea','Operado por','Voo','Aeronave','Classe','Saída','Chegada','Duração','Escalas'];
const classesCabine=['Econômica','Econômica Premium','Executiva','Primeira Classe'];
const camposDuracao=['origemNome','destinoNome','dataFormatada','saida','chegada','dataChegada'];
function elemento(tag,texto='',classe='') {
  const el=document.createElement(tag);el.textContent=texto;if(classe)el.className=classe;return el;
}
function botao(texto,acao,classe='') {
  const el=elemento('button',texto,classe);el.type='button';el.addEventListener('click',acao);return el;
}
function valorBRL(texto) {
  const s=texto.trim();
  if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(s))return NaN;
  return Number(s.replaceAll('.','').replace(',','.'));
}
function taxasDaFonte(row){const texto=row.querySelector('[name="taxas"]').value.trim();return texto?valorBRL(texto):0;}
function totalDaFonte(row){
  const tarifa=valorBRL(row.querySelector('[name="valor"]').value),taxas=taxasDaFonte(row);
  const a=Math.round(tarifa*100),b=Math.round(taxas*100);
  return tarifa>0&&taxas>=0&&Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&Number.isSafeInteger(a+b)?(a+b)/100:NaN;
}
function dataValida(data) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(data))return false;
  const d=new Date(data+'T12:00:00Z');return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===data;
}
function dataBR(data) {return data ? data.split('-').reverse().join('/') : '';}
function dimensionar(input) {
  const ctx=document.createElement('canvas').getContext('2d');ctx.font='15px Arial';
  const min=input.tagName==='SELECT'?190:input.type==='date'?145:input.type==='time'?100:input.type==='number'?65:80;
  input.style.width=Math.ceil(Math.max(min,ctx.measureText(input.value||input.placeholder||input.getAttribute('aria-label')||'').width+26))+'px';
}
function normalizarCampo(input){
  const campo=input.dataset.campo;
  if(['origemNome','destinoNome'].includes(campo))input.value=CatalogoFinder.aeroporto(input.value);
  else if(['companhia','companhiaOperadora'].includes(campo))input.value=CatalogoFinder.companhia(input.value);
}
function sugerirCampo(input){
  const aeroporto=['origemNome','destinoNome'].includes(input.dataset.campo);
  const lista=$('#'+(aeroporto?'aeroportos-lista':'companhias-lista'));
  lista.replaceChildren(...CatalogoFinder.sugerir(aeroporto?'aeroporto':'companhia',input.value).map(item=>{
    const option=elemento('option',item.nome);option.value=item.valor;return option;
  }));
}
function marcarInvalido(input){if(input)input.setAttribute('aria-invalid','true');}
function limparValidacao(raiz){for(const input of raiz.querySelectorAll('[aria-invalid]'))input.removeAttribute('aria-invalid');}
function dataCambioValida(data){try{CambioFinder.validar(1,data,'manual');return true;}catch(_){return false;}}
function campoValido(input){
  const valor=input.value.trim(),campo=input.dataset.campo;
  if(['origemNome','destinoNome'].includes(campo))return Boolean(CatalogoFinder.codigoAeroporto(valor));
  if(campo==='dataFormatada')return dataValida(valor);
  if(campo==='dataChegada')return !valor||dataValida(valor);
  if(campo==='escalas')return /^\d+$/.test(valor);
  if(input.name==='valor')return Number.isFinite(valorBRL(valor))&&valorBRL(valor)>0;
  if(input.name==='taxas')return !valor||(Number.isFinite(valorBRL(valor))&&valorBRL(valor)>=0&&Number.isSafeInteger(Math.round(valorBRL(valor)*100)));
  if(input.name==='cambio')return Boolean(cambioDaEntrada(input));
  if(input.getAttribute('aria-label')==='Reembolso')return ['true','false'].includes(valor);
  return Boolean(valor);
}
function corrigirMarcacao(input){if(input.hasAttribute('aria-invalid')&&campoValido(input))input.removeAttribute('aria-invalid');}
function dataCotacaoManual(){return CambioFinder.dataBrasil(new Date(pesquisa.consultadoEm));}
function cambioDaEntrada(input){
  const texto=input.value.trim();if(!/^\d+(?:[,.]\d{1,7})?$/.test(texto))return null;
  try{return CambioFinder.validar(Number(texto.replace(',','.')),dataCotacaoManual(),'manual');}catch(_){return null;}
}
function validarCambiosManuais(lista){
  for(const [i,opcao]of lista.entries())if(!nacional(opcao.trechos))for(const v of opcao.valores){
    if(!v.cambio||!Number.isFinite(v.cambio.valor)||v.cambio.valor<=0||!dataCambioValida(v.cambio.data))
      throw Error(`Informe o câmbio da fonte ${v.fonte} na opção ${i+1}.`);
  }
}
function notaDoCambio(documento){
  const referencias=documento.opcoes.filter(o=>!nacional(o.trechos)).flatMap(o=>o.valores.map(v=>v.cambio));
  const distintas=[...new Set(referencias.map(c=>c.valor))];
  if(distintas.length===1)return CambioFinder.nota(referencias[0]);
  return 'Valores em USD calculados a partir dos valores em BRL, com o câmbio informado pelo consultor em cada fonte (BRL por US$ 1,00). Data da cotação: '+dataBR(dataCotacaoManual())+'.';
}
function valoresParaTabela(opcao){
  const usd=!nacional(opcao.trechos);
  return {
    cabecalho:['Fonte','Tarifa (BRL)','Taxas (BRL)','Total + Taxas (BRL)',...(usd?['Câmbio','Total + Taxas (USD)']:[])],
    linhas:opcao.valores.map(v=>[v.fonte,moeda(v.tarifa??v.valor,'BRL'),moeda(v.taxas??0,'BRL'),moeda(v.valor,'BRL'),...(usd?[
      'R$ '+v.cambio.valor.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:7}),moeda(CambioFinder.converter(v.valor,v.cambio),'USD')]:[])])
  };
}
function diferencaDias(partida,chegada){return dataValida(partida)&&dataValida(chegada)?Math.round((new Date(chegada+'T12:00:00Z')-new Date(partida+'T12:00:00Z'))/86400000):null;}
function rotuloDias(dias){return dias?(dias>0?'+':'')+dias+(Math.abs(dias)===1?' dia':' dias'):'';}
function dadosLinha(linha){
  const dados={};for(const input of linha.querySelectorAll('[data-campo]'))dados[input.dataset.campo]=input.value;
  for(const lado of ['origem','destino'])dados[lado]=CatalogoFinder.codigoAeroporto(dados[lado+'Nome']);
  return dados;
}
function atualizarChegadaManual(linha){
  const input=linha.querySelector('[data-campo="dataChegada"]'),dados=dadosLinha(linha);
  if(!linha._trecho.dataChegadaManual)input.value=DuracaoFinder.sugerirChegada(dados);
  const dias=diferencaDias(dados.dataFormatada,input.value),aviso=linha.querySelector('.dias-chegada');
  aviso.textContent=rotuloDias(dias);aviso.hidden=!dias;
  input.title=linha._trecho.dataChegadaManual?'Data de chegada informada. Apague para retomar a sugestão automática.':'Data de chegada sugerida pelos horários e fusos. Confira ou ajuste se necessário.';
  corrigirMarcacao(input);
}
function adicionarDetalheClasse(td,select,trecho){
  const controle=elemento('div','','classe-controle'),detalhe=elemento('input');
  detalhe.id='detalhe-classe-'+(++proximoDetalheClasse);detalhe.dataset.campo='classeDetalhe';detalhe.value=trecho.classeDetalhe||'';
  detalhe.hidden=true;detalhe.placeholder='Ex. Classe W';detalhe.maxLength=100;detalhe.setAttribute('aria-label','Informações adicionais da classe');
  const editar=botao('✎',()=>{detalhe.hidden=!detalhe.hidden;editar.setAttribute('aria-expanded',String(!detalhe.hidden));if(!detalhe.hidden)detalhe.focus();},'editar-classe');
  editar.setAttribute('aria-label','Editar informações da classe');editar.setAttribute('aria-controls',detalhe.id);editar.setAttribute('aria-expanded','false');
  function atualizar(){editar.title=detalhe.value?'Editar detalhe: '+detalhe.value:'Adicionar informações da classe';editar.dataset.preenchido=String(Boolean(detalhe.value.trim()));dimensionar(detalhe);}
  detalhe.addEventListener('input',()=>{alterado=true;atualizar();});atualizar();controle.append(select,editar);td.replaceChildren(controle,detalhe);
}
function novoTrechoManual(){
  const linhas=[...$('#itinerario').children],anterior=linhas.at(-1),dados={};
  if(anterior)for(const c of ['companhia','companhiaOperadora'])dados[c]=anterior.querySelector(`[data-campo="${c}"]`).value;
  if(linhas.length===1){dados.origemNome=anterior.querySelector('[data-campo="destinoNome"]').value;dados.destinoNome=anterior.querySelector('[data-campo="origemNome"]').value;}
  adicionarTrecho(dados);
}
function adicionarTrecho(trecho={}) {
  trecho={...trecho,duracao:trecho.duracao||DuracaoFinder.calcular(trecho)};
  const linha=elemento('tr');linha._trecho=clonar(trecho);
  linha._trecho.dataChegadaManual=trecho.dataChegadaManual??Boolean(trecho.dataChegada);
  for(const [campo,rotulo,tipo]of campos) {
    const td=elemento('td'),input=elemento(campo==='classe'?'select':'input');if(campo!=='classe')input.type=tipo;input.dataset.campo=campo;
    const valor=trecho[campo] ?? (campo==='origemNome'?trecho.origem:campo==='destinoNome'?trecho.destino:'') ?? '';
    if(campo==='classe'){
      const lista=['',...classesCabine];if(valor&&!lista.includes(valor))lista.push(valor);
      for(const classe of lista){const option=elemento('option',classe||'Selecione a classe');option.value=classe;input.append(option);}
    }
    input.value=valor;normalizarCampo(input);
    if(campo==='duracao'){input.title='Calculada com datas, horários e fusos, sem espera de conexão. Apague para recalcular automaticamente.';input.placeholder='Automática';if(trecho.duracaoManual)input.dataset.manual='true';}
    if(['origemNome','destinoNome','dataFormatada','escalas'].includes(campo))input.required=true;
    if(['origemNome','destinoNome','companhia','companhiaOperadora'].includes(campo)){
      input.setAttribute('list',['origemNome','destinoNome'].includes(campo)?'aeroportos-lista':'companhias-lista');
      input.addEventListener('focus',()=>sugerirCampo(input));
      input.addEventListener('blur',()=>{normalizarCampo(input);dimensionar(input);if(camposDuracao.includes(campo))atualizarDuracao(linha);corrigirMarcacao(input);});
    }
    input.setAttribute('aria-label',rotulo);if(tipo==='number'){input.min='0';input.step='1';}
    input.addEventListener(campo==='classe'?'change':'input',()=>{
      if(input.hasAttribute('list'))sugerirCampo(input);dimensionar(input);alterado=true;atualizarUSD();
      if(campo==='duracao'){const manual=Boolean(input.value.trim());input.dataset.manual=String(manual);linha._trecho.duracaoManual=manual;if(!manual)atualizarDuracao(linha);}
      else if(camposDuracao.includes(campo))atualizarDuracao(linha);
    });dimensionar(input);td.append(input);
    if(campo==='classe')adicionarDetalheClasse(td,input,trecho);
    if(campo==='chegada') {
      const chegada=elemento('input');chegada.type='date';chegada.value=trecho.dataChegada||'';
      chegada.dataset.campo='dataChegada';chegada.setAttribute('aria-label','Data de chegada');
      chegada.title='Data de chegada, opcional';chegada.addEventListener('input',()=>{linha._trecho.dataChegadaManual=Boolean(chegada.value);alterado=true;atualizarDuracao(linha);});dimensionar(chegada);td.append(chegada);
        const controles=elemento('span','','controle-chegada'),aviso=elemento('span','','dias-chegada');aviso.setAttribute('role','status');
        controles.append(chegada,aviso);td.append(controles);
    }
    linha.append(td);
  }
  const td=elemento('td');const remover=botao('🗑',()=>{linha.remove();alterado=true;atualizarUSD();},'remover-fonte');remover.title='Remover trecho';remover.setAttribute('aria-label','Remover trecho');td.append(remover);linha.append(td);
  $('#itinerario').append(linha);atualizarUSD();
  atualizarDuracao(linha);
}
function atualizarDuracao(linha) {
  const duracao=linha.querySelector('[data-campo="duracao"]');
  if(!duracao)return;
  atualizarChegadaManual(linha);
  if(duracao.dataset.manual==='true')return;
  const dados={};
  for(const input of linha.querySelectorAll('[data-campo]'))dados[input.dataset.campo]=input.value;
  for(const lado of ['origem','destino'])dados[lado]=CatalogoFinder.codigoAeroporto(dados[lado+'Nome']);
  duracao.value=DuracaoFinder.calcular(dados);
  const completo=['origem','destino','dataFormatada','dataChegada','saida','chegada'].every(campo=>dados[campo]);
  duracao.placeholder=!duracao.value&&completo?'Conferir duração':'—';
  duracao.title=!duracao.value&&completo?'Não foi possível calcular com segurança. Confira aeroportos, datas e horários ou informe a duração manualmente.':'Calculada com datas, horários e fusos. Apague um valor manual para retomar o cálculo automático.';
  dimensionar(duracao);
}
function nacional(trechos) { return DocumentacaoFinder.viagemNacional(trechos); }
function trechosRascunho() {
  return [...$('#itinerario').children].map(row=>Object.fromEntries(['origem','destino'].map(lado=>
    [lado,CatalogoFinder.codigoAeroporto(row.querySelector(`[data-campo="${lado}Nome"]`)?.value)])));
}
function precisaCambio() {return opcoes.some(o=>!nacional(o.trechos));}
function atualizarUSD() {
  const nacionalAtual=nacional(trechosRascunho());
  for(const row of fontes.children) {
    row.classList.toggle('sem-usd',nacionalAtual);
    row.querySelector('[name="usd"]').closest('label').hidden=nacionalAtual;
    row.querySelector('[data-coluna-cambio]').hidden=nacionalAtual;
    const n=totalDaFonte(row);
    row.querySelector('[name="total"]').textContent=Number.isFinite(n)?moeda(n,'BRL'):'—';
    row.querySelector('[name="usd"]').textContent=Number.isFinite(n)&&n>0?moeda(CambioFinder.converter(n,cambioDaEntrada(row.querySelector('[name="cambio"]'))),'USD'):'—';
  }
}
function adicionarFonte(nome='',valor='',referencia=null,personalizado=false,taxas='') {
  const row=$('#modelo-fonte').content.firstElementChild.cloneNode(true);
  row.querySelector('[name="fonte"]').value=nome;row.querySelector('[name="valor"]').value=valor;
    row.querySelector('[data-rotulo-valor]').textContent='Tarifa (BRL)';
    row.querySelector('[data-coluna-taxas]').hidden=false;row.querySelector('[data-coluna-total]').hidden=false;
    row.querySelector('[name="taxas"]').value=taxas;
    row.querySelector('[name="usd"]').previousSibling.textContent='Total + Taxas (USD)';
    const taxa=row.querySelector('[name="cambio"]');taxa.previousSibling.textContent='Câmbio';taxa.title='Valor em BRL por US$ 1,00';taxa.value=referencia?String(referencia.valor).replace('.',','):fontes.firstElementChild?.querySelector('[name="cambio"]').value??cambioManualPadrao;
    row.dataset.cambioProprio=String(personalizado);
    taxa.addEventListener('input',()=>{
      if(row===fontes.firstElementChild){cambioManualPadrao=taxa.value;for(const outra of fontes.children)if(outra!==row&&outra.dataset.cambioProprio!=='true'){const entrada=outra.querySelector('[name="cambio"]');entrada.value=taxa.value;corrigirMarcacao(entrada);}}
      else row.dataset.cambioProprio='true';
    });
  row.querySelector('button').addEventListener('click',()=>{row.remove();alterado=true;if(fontes.firstElementChild)cambioManualPadrao=fontes.firstElementChild.querySelector('[name="cambio"]').value;});
  row.addEventListener('input',()=>{alterado=true;atualizarUSD();});fontes.append(row);atualizarUSD();return row;
}
function nomesFontes() {return [''];}
const itensBeneficio=['Reembolso','Bagagem de mão','Bagagem despachada','Escolha de assento','Item pessoal'];
const tituloRegraTarifaria='Regra Tarifária - Observações';
function normalizarBeneficios(lista=[]) {
  return itensBeneficio.map(item=>{
    const b=lista.find(x=>x.item===item);
    return {item,incluida:typeof b?.incluida==='boolean'?b.incluida:null,detalhe:b?.detalhe||''};
  });
}
function editarBeneficios(lista) {
  $('#beneficios-editor').replaceChildren();
  for(const b of normalizarBeneficios(lista)) {
    const div=elemento('div','','beneficio-editor');div.dataset.item=b.item;
    const select=elemento('select');select.setAttribute('aria-label',b.item);
    const reembolso=b.item==='Reembolso';
    const label=elemento('label',reembolso?'Reembolso (obrigatório)':b.item);label.append(select);
    if(reembolso){
      select.required=true;
      const vazio=elemento('option','Selecione o reembolso');vazio.value='';select.append(vazio);
    }
    for(const [valor,icone]of [['true','✓'],['false','✕'],['','?']]){
      if(reembolso&&valor==='')continue;
      const option=elemento('option',icone+' '+rotuloBeneficio({item:b.item,incluida:valor===''?null:valor==='true'}));option.value=valor;select.append(option);
    }
    select.value=b.incluida===null?'':String(b.incluida);
    function cor(){select.dataset.estado=select.value;}
    cor();select.addEventListener('change',()=>{cor();alterado=true;});
    const details=elemento('details'),summary=elemento('summary','✎ Detalhe');const input=elemento('input');
    summary.title='Editar detalhe — '+b.item;
    input.value=b.detalhe;input.setAttribute('aria-label','Detalhe — '+b.item);input.placeholder='Quantidade, peso ou regra';
    input.addEventListener('input',()=>alterado=true);details.append(summary,input);div.append(label,details);$('#beneficios-editor').append(div);
  }
}
function lerBeneficios(){return [...$('#beneficios-editor').children].map(div=>({item:div.dataset.item,incluida:div.querySelector('select').value==='true'?true:div.querySelector('select').value==='false'?false:null,detalhe:div.querySelector('input').value.trim()}));}
function validarReembolso(beneficios=[],indice=null){
  if(typeof beneficios.find(b=>b.item==='Reembolso')?.incluida!=='boolean'){
    if(indice===null)marcarInvalido($('#beneficios-editor [aria-label="Reembolso"]'));
    throw Error((indice===null?'Nesta opção':`Na opção ${indice+1}`)+', selecione Reembolsável ou Não reembolsável antes de continuar.');
  }
}
function rotuloBeneficio(b){
  const nome=b.item==='Reembolso'&&b.incluida!==null?(b.incluida?'Reembolsável':'Não reembolsável'):b.item;
  return nome+(b.incluida===null?' — A confirmar':'')+(b.detalhe?' — '+b.detalhe:'');
}
function mostrarBeneficios(lista){
  const div=elemento('div','','beneficios');
  for(const b of normalizarBeneficios(lista)){
    const span=elemento('span','','beneficio');const icone=elemento('span',b.incluida===null?'?':b.incluida?'✓':'✕');icone.className=b.incluida===null?'a-confirmar':b.incluida?'incluido':'nao-incluido';
    span.append(icone,document.createTextNode(' '+rotuloBeneficio(b)));div.append(span);
  }return div;
}
function carregarRascunho(dados,indice=null) {
  limparValidacao($('#rascunho'));
  cambioPadraoBase=cambioManualPadrao;
  const beneficios=normalizarBeneficios(dados.beneficios||dados.bagagem||[]);
  // Cada nova alternativa exige confirmação do consultor sobre reembolso.
  if(indice===null){const reembolso=beneficios.find(b=>b.item==='Reembolso');reembolso.incluida=null;reembolso.detalhe='';}
  editarBeneficios(beneficios);
  emEdicao=indice;$('#itinerario').replaceChildren();fontes.replaceChildren();
  $('#titulo-opcao').value=dados.titulo||dados.tituloSugerido||'';
  $('#observacoes-opcao').value=dados.observacoesOpcao||'';
  $('#familia-manual').value=dados.familia||'';
  for(const trecho of dados.trechos)adicionarTrecho(trecho);
  if(dados.valores)for(const v of dados.valores)adicionarFonte(v.fonte,(v.tarifa??v.valor).toFixed(2).replace('.',','),v.cambio,v.cambioPersonalizado,(v.taxas??0).toFixed(2).replace('.',','));
  else for(const nome of dados.fontes||nomesFontes())adicionarFonte(nome,nome==='Lemontech'&&Number.isFinite(dados.total)?dados.total.toFixed(2).replace('.',','):'');
  $('#titulo-rascunho').textContent=indice===null?'Nova opção':'Editando opção '+(indice+1);
  $('#adicionar-opcao').textContent=indice===null?'Adicionar opção':'Salvar alterações da opção';
  $('#adicionar-opcao').disabled=indice===null&&opcoes.length>=3;
  $('#adicionar-opcao').hidden=indice!==null;
  $('#salvar-edicao').hidden=indice===null;
  $('#cancelar-edicao').hidden=false;
  $('#cancelar-edicao').textContent=indice===null?'Descartar alterações':'Cancelar edição';alterado=false;atualizarUSD();
}
function lerRascunho() {
  limparValidacao($('#rascunho'));
  const beneficios=lerBeneficios(),problemas=[];
  try{validarReembolso(beneficios);}catch(e){problemas.push(e.message);}
  const trechos=[...$('#itinerario').children].map(row=>{
    for(const input of row.querySelectorAll('[data-campo]'))normalizarCampo(input);
    atualizarDuracao(row);
    const t=clonar(row._trecho);
    for(const input of row.querySelectorAll('[data-campo]')){
      t[input.dataset.campo]=input.value.trim();
      if(['origemNome','destinoNome','dataFormatada','dataChegada','escalas'].includes(input.dataset.campo)&&!campoValido(input))marcarInvalido(input);
    }
    for(const lado of ['origem','destino'])t[lado]=CatalogoFinder.codigoAeroporto(t[lado+'Nome']);
    return t;
  });
  if(!trechos.length || trechos.some(t=>!t.origem||!t.destino||!dataValida(t.dataFormatada)||
    (t.dataChegada&&!dataValida(t.dataChegada))||!/^\d+$/.test(t.escalas)))problemas.push('Confira os trechos: informe a sigla do aeroporto no início da origem e destino, a data e o número de escalas.');
  const valores=[...fontes.children].filter(r=>r.querySelector('[name="valor"]').value.trim()||r.querySelector('[name="taxas"]').value.trim()).map(r=>{
    const v={fonte:r.querySelector('[name="fonte"]').value.trim(),valor:valorBRL(r.querySelector('[name="valor"]').value)};
    {v.tarifa=v.valor;v.taxas=taxasDaFonte(r);v.valor=totalDaFonte(r);v.cambio=cambioDaEntrada(r.querySelector('[name="cambio"]'));v.cambioPersonalizado=r.dataset.cambioProprio==='true';}return v;
  });
  for(const row of fontes.children){
    const valor=row.querySelector('[name="valor"]'),fonte=row.querySelector('[name="fonte"]');
    const preenchida=valor.value.trim()||row.querySelector('[name="taxas"]').value.trim();
    if(preenchida||(!valores.length&&row===fontes.firstElementChild)){if(!campoValido(valor))marcarInvalido(valor);if(!campoValido(fonte))marcarInvalido(fonte);}
    if(preenchida){
      const taxas=row.querySelector('[name="taxas"]');if(!campoValido(taxas))marcarInvalido(taxas);
      if(!Number.isFinite(totalDaFonte(row))&&campoValido(valor)&&campoValido(taxas))marcarInvalido(valor);
      if(!nacional(trechos)&&!campoValido(row.querySelector('[name="cambio"]')))marcarInvalido(row.querySelector('[name="cambio"]'));
    }
  }
  if(!valores.length||valores.some(v=>!v.fonte||!Number.isFinite(v.valor)||v.valor<=0))problemas.push('Informe a fonte e a tarifa em BRL. As taxas devem ser zero ou um valor positivo. Exemplo: 1.250,00.');
  if(!nacional(trechos)&&valores.some(v=>!v.cambio))problemas.push('Informe o câmbio em BRL por USD de cada fonte com valor preenchido.');
  if(problemas.length)throw Error(problemas[0]);
  return {titulo:$('#titulo-opcao').value.trim()||'Opção de voos',familia:$('#familia-manual').value.trim(),beneficios,observacoesOpcao:$('#observacoes-opcao').value.trim(),trechos,valores};
}
function rascunhoManualTemDados(){
  return ['#titulo-opcao','#familia-manual','#observacoes-opcao'].some(s=>$(s).value.trim())||
    [...$('#itinerario').querySelectorAll('[data-campo]')].some(el=>el.dataset.campo!=='duracao'&&el.value.trim())||
    [...fontes.querySelectorAll('[name="fonte"],[name="valor"],[name="taxas"]')].some(el=>el.value.trim())||
    lerBeneficios().some(b=>b.incluida!==null||b.detalhe);
}
function limparRascunhoManual(){carregarRascunho({trechos:[{}]});}
function listarOpcoes() {
  const lista=$('#opcoes-salvas');lista.replaceChildren();
  if(!opcoes.length)lista.append(elemento('p','Nenhuma opção adicionada. Confira o formulário abaixo.'));
  opcoes.forEach((opcao,i)=>{
    const card=elemento('div','','opcao-salva');card.append(elemento('strong',`Opção ${i+1} — ${opcao.titulo}`));
    const actions=elemento('div','','actions');
    actions.append(botao('Editar',()=>{
      if(alterado&&rascunhoManualTemDados()){erro.textContent='Salve ou descarte o formulário atual antes de editar outra opção.';return;}
      carregarRascunho(opcao,i);$('#rascunho').scrollIntoView({behavior:'smooth',block:'start'});
    }),botao('Excluir',()=>{
      if(emEdicao!==null||(alterado&&rascunhoManualTemDados())){erro.textContent='Finalize ou cancele a edição atual antes de excluir uma opção.';return;}
      opcoes.splice(i,1);listarOpcoes();$('#adicionar-opcao').disabled=false;
    }));card.append(actions);lista.append(card);
  });
}
function salvarOpcao() {
  if(emEdicao===null&&opcoes.length>=3)throw Error('O comparativo já possui três opções. Edite ou exclua uma delas.');
  const opcao=lerRascunho(),editando=emEdicao!==null;
  if(emEdicao===null)opcoes.push(clonar(opcao));else opcoes[emEdicao]=clonar(opcao);
  listarOpcoes();
  cambioManualPadrao=fontes.firstElementChild?.querySelector('[name="cambio"]').value||(opcao.valores[0]?.cambio?String(opcao.valores[0].cambio.valor).replace('.',','):cambioManualPadrao);
  limparRascunhoManual();
  $('#status-opcao').textContent=(editando?'Alterações salvas. ':'Opção adicionada. ')+'O formulário foi limpo. Use Editar para recuperar os dados ou preencha outra opção.';
  return opcao;
}
function tabela(headers,linhas,classe) {
  const table=elemento('table','',classe),thead=elemento('thead'),head=elemento('tr');
  for(const h of headers)head.append(elemento('th',h));thead.append(head);table.append(thead);
  const body=elemento('tbody');for(const valores of linhas){const tr=elemento('tr');for(const valor of valores)tr.append(elemento('td',String(valor)));body.append(tr);}table.append(body);return table;
}
function linhaTrecho(t) {
  const dias=rotuloDias(diferencaDias(t.dataFormatada,t.dataChegada));
  return [t.origemNome,t.destinoNome,dataBR(t.dataFormatada),t.companhia||'—',
    t.companhiaOperadora||'—',t.voo||'—',t.aeronave||'—',[t.classe,t.classeDetalhe].filter(Boolean).join(' · ')||'—',t.saida||'—',
    (t.chegada||'—')+(dias?' ('+dias+')':''),t.duracao||'—',t.escalas];
}
function montarPrevia() {
  opcoes.forEach((opcao,i)=>validarReembolso(opcao.beneficios,i));
  const marcas=MarcasFinder.obter();
  validarCambiosManuais(opcoes);
  documentoExportado={opcoes:clonar(opcoes),marcas};
  MarcasFinder.mostrar(marcas);
  const area=$('#opcoes-previa');area.replaceChildren();
  documentoExportado.opcoes.forEach((opcao,i)=>{
    const sec=elemento('section','','opcao-previa');sec.append(elemento('h2',`Opção ${i+1} — ${opcao.titulo}`));
    const familiaBeneficios=elemento('div','','familia-beneficios');
    if(opcao.familia)familiaBeneficios.append(elemento('p','Família tarifária: '+opcao.familia));
    familiaBeneficios.append(mostrarBeneficios(opcao.beneficios));
    sec.append(tabela(cabecalho,opcao.trechos.map(linhaTrecho),'tabela-itinerario'));
    const usd=!nacional(opcao.trechos);
    const valores=valoresParaTabela(opcao);
    sec.append(tabela(valores.cabecalho,valores.linhas,'tabela-valores'+(usd?'':' sem-usd')+' tarifas-manuais'));
    sec.append(familiaBeneficios);
    if(opcao.observacoesOpcao){
      const regra=elemento('div','','regra-tarifaria');
      regra.append(elemento('h3',tituloRegraTarifaria),elemento('p',opcao.observacoesOpcao,'observacoes-opcao'));sec.append(regra);
    }
    area.append(sec);
  });
  $('#nota-cambio').hidden=!precisaCambio();
  $('#nota-cambio').textContent=precisaCambio()?notaDoCambio(documentoExportado):'';
  DocumentacaoFinder.visualizar();editor.hidden=true;previa.hidden=false;
  previa.scrollIntoView({behavior:'smooth',block:'start'});
}
$('#pesquisar-fontes').addEventListener('click',()=>{
 erro.textContent='';
 try{
  const trechos=trechosRascunho().map((t,i)=>({...t,dataFormatada:$('#itinerario').children[i].querySelector('[data-campo="dataFormatada"]').value}));
  let invalido=false;
  for(const input of $('#itinerario').querySelectorAll('[data-campo="origemNome"],[data-campo="destinoNome"],[data-campo="dataFormatada"]')){
   if(campoValido(input))input.removeAttribute('aria-invalid');else{marcarInvalido(input);invalido=true;}
  }
  if(invalido||!trechos.length)throw Error('Preencha origem, destino e data de todos os trechos para pesquisar outras fontes.');
  const urls=FontesExternas.urls(trechos);
  let aviso=$('#links-fontes-externas');
  if(!aviso){aviso=document.createElement('div');aviso.id='links-fontes-externas';aviso.setAttribute('role','status');$('#pesquisar-fontes').closest('.actions').after(aviso);}
  aviso.replaceChildren();let bloqueadas=0;
  for(const fonte of urls){
   const aba=window.open('about:blank','_blank');
   if(aba){aba.opener=null;aba.location.replace(fonte.url);}else bloqueadas++;
   const link=document.createElement('a');link.href=fonte.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=fonte.nome;link.style.marginRight='16px';aviso.append(link);
  }
  if(bloqueadas)aviso.prepend(document.createTextNode('O navegador bloqueou algumas abas. Permita pop-ups para este site ou use os links: '));
 }catch(e){erro.textContent=e.message;}
});
$('#adicionar-fonte').addEventListener('click',()=>{adicionarFonte().querySelector('input').focus();alterado=true;});
$('#adicionar-trecho').addEventListener('click',()=>{novoTrechoManual();alterado=true;});
$('#titulo-opcao').addEventListener('input',()=>alterado=true);
$('#familia-manual').addEventListener('input',()=>alterado=true);
for(const evento of ['input','change'])editor.addEventListener(evento,e=>{
  if(e.target.matches('input,select,textarea'))corrigirMarcacao(e.target);
});
$('#pesquisar-documentacao').addEventListener('click',async()=>{
  erro.textContent='';
  try{
    const atuais=trechosRascunho().filter(t=>t.origem||t.destino);
    for(const input of $('#itinerario').querySelectorAll('[data-campo="origemNome"],[data-campo="destinoNome"]')){
      if(campoValido(input)||(!atuais.length&&opcoes.length))input.removeAttribute('aria-invalid');else marcarInvalido(input);
    }
    if((!atuais.length&&!opcoes.length)||atuais.every(t=>!t.origem&&!t.destino))
      throw Error('Informe a sigla do aeroporto no início da origem e do destino antes de pesquisar a documentação.');
    await DocumentacaoFinder.preparar([...opcoes.flatMap(o=>o.trechos),...atuais],true);
  }catch(e){erro.textContent=e.message;}
});
$('#observacoes-opcao').addEventListener('input',()=>alterado=true);
$('#adicionar-opcao').addEventListener('click',()=>{erro.textContent='';try{salvarOpcao();}catch(e){erro.textContent=e.message;}});
$('#salvar-edicao').addEventListener('click',()=>{if(emEdicao===null)return;erro.textContent='';try{salvarOpcao();}catch(e){erro.textContent=e.message;}});
$('#cancelar-edicao').addEventListener('click',()=>{
  cambioManualPadrao=cambioPadraoBase;limparRascunhoManual();
  erro.textContent='';
});
editor.addEventListener('submit',evento=>{
  evento.preventDefault();erro.textContent='';
  try{
    MarcasFinder.obter();
    if(!opcoes.length||emEdicao!==null||rascunhoManualTemDados())salvarOpcao();
    if(DocumentacaoFinder.carregando())throw Error('Aguarde a consulta de documentação terminar.');
    montarPrevia();
  }catch(e){erro.textContent=e.message;}
});
$('#editar').addEventListener('click',()=>{previa.hidden=true;editor.hidden=false;$('#marcas-previa').hidden=true;if(opcoes.length)carregarRascunho(opcoes[0],0);});
$('#imprimir').addEventListener('click',()=>window.print());
function iniciar() {
  try {
    pesquisa={trechos:[{}],fontes:[],consultadoEm:new Date().toISOString()};
    $('#consulta').textContent='Comparativo manual de '+new Date(pesquisa.consultadoEm).toLocaleString('pt-BR');
    document.body.classList.add('modo-manual');
    $('#ajuda-opcoes').textContent='Adicione até três alternativas ou preencha o formulário e clique diretamente em Visualizar Comparativo. Ao adicionar, os campos são limpos; use Editar para recuperar uma opção.';
    $('#ajuda-duracao').textContent='A duração considera datas, horários locais e fusos. A chegada sugere a primeira data compatível; confira ou ajuste a data para viagens longas. Apague uma duração editada para retomar o cálculo. Use o lápis para incluir detalhes da classe.';
    $('#ajuda-valores').textContent='Valores por passageiro. Total em BRL = tarifa + taxas; USD é calculado pelo câmbio informado. Taxas em branco são consideradas zero.';
    $('#status-paises').textContent='Preencha origem e destino e clique em Pesquisar documentação para consultar a AVP.';
    editor.hidden=false;listarOpcoes();carregarRascunho({trechos:pesquisa.trechos});
  }catch(e){erro.textContent=e.message;}
}
iniciar();
// Entrada opcional do OCR: altera somente o formulário, sem salvar opções ou gerar PDF.
window.ComparativoSabre = {
  temDados: rascunhoManualTemDados,
  preencher(dados, fonte) {
    if (!dados?.trechos?.length || dados.trechos.length > 20)
      throw Error('Confira os trechos reconhecidos antes de preencher.');
    if (emEdicao===null && opcoes.length>=3) throw Error('Já existem três opções. Abra uma delas em Editar ou exclua uma opção antes de importar.');
    const trechos=dados.trechos.map(t=>{
      const copia={};for(const k of [...campos.map(c=>c[0]),'dataChegada','dataChegadaManual','classeDetalhe'])copia[k]=t[k]??'';
      const calculada=DuracaoFinder.calcular({...copia,origem:CatalogoFinder.codigoAeroporto(copia.origemNome),destino:CatalogoFinder.codigoAeroporto(copia.destinoNome)});
      copia.duracaoManual=Boolean(copia.duracao&&calculada!==copia.duracao);return copia;
    });
    carregarRascunho({trechos,titulo:dados.titulo,fontes:[String(fonte||'Sabre').trim().slice(0,80)]},emEdicao);
    const row=fontes.firstElementChild,v=dados.valores;
    if(dados.valoresValidos){row.querySelector('[name="valor"]').value=v.tarifa.toFixed(2).replace('.',',');row.querySelector('[name="taxas"]').value=v.taxas.toFixed(2).replace('.',',');}
    row.querySelector('[name="cambio"]').value=v.cambio?String(v.cambio).replace('.',','):'';
    cambioManualPadrao=row.querySelector('[name="cambio"]').value;
    alterado=true;documentoExportado=null;erro.textContent='';atualizarUSD();
    marcarInvalido($('#beneficios-editor [aria-label="Reembolso"]'));
    for(const input of $('#itinerario').querySelectorAll('input[required]'))if(!campoValido(input))marcarInvalido(input);
    if(!dados.valoresValidos)marcarInvalido(row.querySelector('[name="valor"]'));
    if(!nacional(trechos)&&!v.cambio)marcarInvalido(row.querySelector('[name="cambio"]'));
    $('#status-opcao').textContent='Dados da imagem preenchidos. Revise todos os campos e confirme reembolso, bagagens e companhia operadora antes de gerar o comparativo.';
    $('#rascunho').scrollIntoView({behavior:'smooth',block:'start'});
  }
};

// Renderização em canvas: conserva tabelas com colunas medidas pelo conteúdo,
// acrescentando cada alternativa e os blocos comuns em uma única imagem.
function imagemComparativo() {
  if(!documentoExportado)throw Error('Visualize o comparativo antes de copiar.');
  documentoExportado.opcoes.forEach((opcao,i)=>validarReembolso(opcao.beneficios,i));
  validarCambiosManuais(documentoExportado.opcoes);
  const medidor=document.createElement('canvas').getContext('2d');
  function medidas(rows) {
    return rows[0].map((_,i)=>Math.ceil(Math.max(...rows.map((r,j)=>{
      medidor.font=j===0?'bold 15px Arial':'15px Arial';return medidor.measureText(String(r[i]??'')).width;
    }))+28));
  }
  const tabelas=documentoExportado.opcoes.map(o=>{
    const voo=[cabecalho,...o.trechos.map(linhaTrecho)];return {voo,larguras:medidas(voo)};
  });
  const margem=28;
  const largurasValores=documentoExportado.opcoes.map(o=>{const v=valoresParaTabela(o);return medidas([v.cabecalho,...v.linhas]).reduce((a,b)=>a+b,0)+margem*2;});
  const largura=Math.ceil(Math.max(960,...tabelas.map(t=>t.larguras.reduce((a,b)=>a+b,0)+margem*2),...largurasValores));
  const util=largura-margem*2;const desenhos=[];
  const logos=MarcasFinder.layout(documentoExportado.marcas,margem,48,util);
  let y=144;
  function texto(conteudo,fonte='15px Arial',cor='#143823',espaco=22,inset=0) {
    medidor.font=fonte;
    for(const paragrafo of String(conteudo).split('\n')) {
      let linha='';
      function emitir(){if(linha){desenhos.push({tipo:'texto',texto:linha,fonte,cor,x:margem+inset,y});y+=espaco;linha='';}}
      for(const palavra of paragrafo.split(/\s+/).filter(Boolean)) {
        const limite=util-inset*2;
        if(medidor.measureText(palavra).width>limite) {
          emitir();for(const letra of palavra){if(medidor.measureText(linha+letra).width>limite)emitir();linha+=letra;}
        }else{
          const tentativa=linha?linha+' '+palavra:palavra;
          if(medidor.measureText(tentativa).width>limite)emitir();linha=linha?linha+' '+palavra:palavra;
        }
      }emitir();
    }
  }
  function tabelaCanvas(rows,widths) {
    for(let i=0;i<rows.length;i++) {desenhos.push({tipo:'tabela',linha:rows[i],widths,cabecalho:i===0,y});y+=40;}
  }
  texto('Maringá Finder · Comparativo de cotações','bold 23px Arial','#143823',32);
  texto($('#consulta').textContent,'14px Arial');y+=12;
  documentoExportado.opcoes.forEach((o,i)=>{
    texto(`Opção ${i+1} — ${o.titulo}`,'bold 20px Arial','#143823',28);
    y+=8;
    tabelaCanvas(tabelas[i].voo,tabelas[i].larguras);y+=28;
    const usd=!nacional(o.trechos);
    const valores=valoresParaTabela(o),rows=[valores.cabecalho,...valores.linhas];
    const widths=medidas(rows);const extra=util-widths.reduce((a,b)=>a+b,0);
    if(extra>0){widths[0]+=extra*.5;for(let j=1;j<widths.length;j++)widths[j]+=extra*.5/(widths.length-1);}
    tabelaCanvas(rows,widths);
    y+=28;
    let xBenef=margem;const linhaBenef=y;
    if(o.familia){texto('Família tarifária: '+o.familia,'14px Arial');medidor.font='14px Arial';xBenef+=medidor.measureText('Família tarifária: '+o.familia).width+24;}
    let yBenef=linhaBenef;
    for(const b of normalizarBeneficios(o.beneficios)){
      const rotulo=rotuloBeneficio(b);medidor.font='14px Arial';const w=medidor.measureText(rotulo).width+38;
      if(w>util){y=Math.max(y,yBenef+22);texto((b.incluida===null?'?':b.incluida?'✓':'✕')+' '+rotulo,'14px Arial');xBenef=margem;yBenef=y;continue;}
      if(xBenef+w>margem+util){xBenef=margem;yBenef+=22;}
      desenhos.push({tipo:'texto',texto:b.incluida===null?'?':b.incluida?'✓':'✕',fonte:'bold 14px Arial',cor:b.incluida===null?'#52695a':b.incluida?'#16803c':'#c33131',x:xBenef,y:yBenef});
      desenhos.push({tipo:'texto',texto:rotulo,fonte:'14px Arial',cor:'#143823',x:xBenef+17,y:yBenef});xBenef+=w;
    }
    y=Math.max(y,yBenef+22)+8;
    if(o.observacoesOpcao){
      y+=24;
      texto(tituloRegraTarifaria,'bold 15px Arial');
      for(const linha of o.observacoesOpcao.split('\n')){if(linha.trim())texto(linha);else y+=22;}
    }
    y+=34;
  });
  if(documentoExportado.opcoes.some(o=>!nacional(o.trechos))){texto(notaDoCambio(documentoExportado),'13px Arial','#52695a',20);y+=18;}
  const {blocos,observacoes}=DocumentacaoFinder.obterExportacao();
  if(blocos.length){texto('Informações para a viagem','bold 21px Arial');texto('Viajante brasileiro · Viagem a negócios','13px Arial','#52695a');y+=10;}
  for(const b of blocos){
    desenhos.push({tipo:'linha',y:y-8});y+=20;texto('🌎 '+b.nome,'bold 19px Arial');
    if(b.fatos)texto(b.fatos,'14px Arial');
    for(const [campo,titulo]of [['documentos','🛂 Documentação · Negócios'],['saude','🩺 Saúde'],['adicionais','ℹ Informações adicionais']])if(b[campo]){y+=10;texto(titulo,'bold 15px Arial');texto(b[campo]);}
    y+=8;texto('Fonte: AVP Documentação · '+b.fonte,'12px Arial','#52695a',18);
    texto(b.data?'Consulta: '+b.data:'Conteúdo preenchido manualmente','12px Arial','#52695a',18);y+=18;
  }
  if(observacoes){y+=12;texto('📝 Observações','bold 18px Arial');texto(observacoes);y+=12;}
  y+=24;const topoFixo=y-21;
  for(const frase of DocumentacaoFinder.blocoPadrao)texto(frase,'italic bold 15px Arial','#143823',22,10);
  const canvas=document.createElement('canvas');canvas.width=largura*2;canvas.height=Math.ceil((y+28)*2);
  const ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.fillStyle='#fff';ctx.fillRect(0,0,largura,y+28);
  ctx.fillStyle='#00a859';ctx.fillRect(margem,28,util,5);
  for(const logo of logos)ctx.drawImage(logo.imagem,logo.x,logo.y,logo.largura,logo.altura);ctx.fillStyle='#e9f1ed';ctx.fillRect(margem,topoFixo,util,y-topoFixo+6);
  for(const d of desenhos){
    if(d.tipo==='texto'){ctx.font=d.fonte;ctx.fillStyle=d.cor;ctx.fillText(d.texto,d.x,d.y);}
    else if(d.tipo==='linha'){ctx.fillStyle='#00a859';ctx.fillRect(margem,d.y,util,1);}
    else{
      let x=margem;ctx.fillStyle=d.cabecalho?'#e9f1ed':'#fff';ctx.fillRect(x,d.y,d.widths.reduce((a,b)=>a+b,0),40);
      ctx.font=d.cabecalho?'bold 15px Arial':'15px Arial';ctx.fillStyle='#143823';
      d.linha.forEach((t,i)=>{ctx.fillText(String(t),x+10,d.y+25);x+=d.widths[i];});
      ctx.strokeStyle='#cddbd4';ctx.beginPath();ctx.moveTo(margem,d.y+40);ctx.lineTo(x,d.y+40);ctx.stroke();
    }
  }
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Falha ao gerar imagem.')),'image/png'));
}
$('#copiar-imagem').addEventListener('click',async()=>{
  const button=$('#copiar-imagem'),status=$('#status-imagem');button.disabled=true;status.textContent='Copiando…';
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':imagemComparativo()})]);status.textContent='Imagem copiada. Cole com Ctrl+V.';}
  catch(e){status.textContent=window.isSecureContext===false||!navigator.clipboard?.write||typeof ClipboardItem==='undefined'
    ?'Abra o site em HTTPS e use um navegador com suporte à cópia de imagens. Salvar como PDF continua disponível.'
    :'Não foi possível copiar. Mantenha esta aba ativa e permita a cópia de imagens no navegador, depois tente novamente.';}
  finally{button.disabled=false;}
});
window.addEventListener('beforeprint',()=>{
  document.documentElement.style.removeProperty('--escala-pdf');
  const largura=Math.max(...[...document.querySelectorAll('#opcoes-previa table')].map(t=>t.scrollWidth),1);
  const util=277*96/25.4;document.documentElement.style.setProperty('--escala-pdf',String(Math.min(1,util/(largura+24))));
});
window.addEventListener('afterprint',()=>document.documentElement.style.removeProperty('--escala-pdf'));
