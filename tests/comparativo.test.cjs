const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dom=require('linkedom');
const root=path.join(__dirname,'..','docs'),code=name=>fs.readFileSync(path.join(root,name),'utf8');
function ambiente(markup) {
  const {document,window}=dom.parseHTML(markup);
  const create=document.createElement.bind(document),canvases=[];
  const medir=text=>String(text).length*8;
  document.createElement=tag=>{
    const el=create(tag);
    if(tag==='canvas'){
      const desenhos=[];const ctx={font:'15px Arial',measureText:t=>({width:medir(t)}),scale(){},fillRect(){},drawImage(imagem,x,y,largura,altura){desenhos.push({tipo:'logo',t:'',x,y,width:largura,altura});},fillText(t,x,y){desenhos.push({t,x,y,width:medir(t)});},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
      el.getContext=()=>ctx;el.toBlob=fn=>fn({width:el.width,height:el.height,desenhos});canvases.push(el);
    }return el;
  };
  for(const proto of [Object.getPrototypeOf(create('tr'))])Object.defineProperty(proto,'cells',{get(){return [...this.children].filter(c=>c.tagName==='TD'||c.tagName==='TH');},configurable:true});
  Object.getPrototypeOf(create('div')).getClientRects=()=>[{}];
  Object.getPrototypeOf(create('div')).scrollIntoView=()=>{};
  // linkedom não implementa a propriedade value de select como os navegadores.
  const sp=Object.getPrototypeOf(create('select'));
  Object.defineProperty(sp,'value',{get(){return this._valor??this.querySelector('option')?.value??''},set(v){this._valor=String(v)},configurable:true});
  const sandbox={document,window:{addEventListener(){}},console,DOMParser:dom.DOMParser,URL,URLSearchParams,TextEncoder,Intl,AbortSignal,
    getComputedStyle:()=>({visibility:'visible'}),btoa:s=>Buffer.from(s,'binary').toString('base64'),setTimeout,clearTimeout,
    navigator:{clipboard:{write:async()=>{}}},ClipboardItem:class{},fetch:async()=>{throw Error('unexpected fetch')}};
  sandbox.Image=function(){
    const el=create('img');
    Object.defineProperties(el,{naturalWidth:{get(){return (this.getAttribute('src')||'').length>10000?1106:177}},naturalHeight:{get(){return (this.getAttribute('src')||'').length>10000?407:66}},src:{get(){return this.getAttribute('src')},set(v){this.setAttribute('src',v);Promise.resolve().then(()=>this.onload?.());}}});
    return el;
  };
  vm.createContext(sandbox);
  return {document,window,sandbox,run:s=>vm.runInContext(s,sandbox),load:n=>vm.runInContext(code(n),sandbox),canvases};
}
const esperar=()=>new Promise(r=>setTimeout(r,10));
async function comparativoManual() {
  const a=ambiente(code('index.html')),acessos={leitura:0,escrita:0,cambio:0,avp:[]};
  // Ausência de APIs de extensão: qualquer referência a chrome gera ReferenceError.
  a.sandbox.fetch=async url=>{
    acessos.avp.push(String(url));assert(String(url).startsWith('https://maringa-finder-avp.leonardi-maringa.workers.dev/avp?pais='));
    return {ok:true,text:async()=>'<div id="negocios"><div class="answer"><p>Passaporte válido para embarque. Regra de teste.</p></div></div>'};
  };
  for(const [arquivo,api]of [['documentacao.js','DocumentacaoFinder'],['cambio.js','CambioFinder'],['duracao.js','DuracaoFinder'],['catalogo.js','CatalogoFinder'],['marcas.js','MarcasFinder']]){
    a.load(arquivo);a.sandbox[api]=a.sandbox.window[api];
  }
  a.load('comparativo.js');await esperar();return {...a,acessos};
}
function preencherTrecho(a,dados,indice=0){
  const row=a.document.querySelectorAll('#itinerario tr')[indice];
  for(const [campo,valor]of Object.entries(dados))row.querySelector(`[data-campo="${campo}"]`).value=valor;
  if(dados.dataChegada&&row._trecho)row._trecho.dataChegadaManual=true;
}
test('catálogo local completa siglas e sugere aeroportos/companhias sem substituir nomes já informados',()=>{
  const a=ambiente('');a.load('catalogo.js');const api=a.sandbox.window.CatalogoFinder;
  assert.equal(api.aeroporto('gru'),'GRU - São Paulo');assert.equal(api.aeroporto('MIA'),'MIA - Miami');assert.equal(api.aeroporto('JFK'),'JFK - Nova Iorque');assert.equal(api.aeroporto('BER'),'BER - Berlin');
  assert.equal(api.companhia('la'),'LA - LATAM');assert.equal(api.companhia('g3'),'G3 - GOL');assert.equal(api.companhia('AA'),'AA - American Airlines');
  assert.equal(api.aeroporto('GRU - Nome recebido do Lemontech'),'GRU - Nome recebido do Lemontech');assert.equal(api.companhia('LATAM'),'LATAM');
  assert.equal(api.companhia('ZZ'),'ZZ');assert.equal(api.aeroporto('ZZZ'),'ZZZ');
  assert(api.sugerir('aeroporto','gru').some(x=>x.nome.includes('Guarulhos')));assert(api.sugerir('aeroporto','são paulo').some(x=>x.valor==='GRU - São Paulo'));
  assert(api.sugerir('companhia','latam').some(x=>x.valor==='LA - LATAM'));assert(api.sugerir('aeroporto','a').length===0);assert(api.sugerir('aeroporto','sa').length<=20);
});

test('manual: chegada e duração automáticas com fusos, edição preservada e retorno ao cálculo',async()=>{
  const a=await comparativoManual();
  const editar=(campo,valor)=>{const input=a.document.querySelector(`[data-campo="${campo}"]`);input.value=valor;input.dispatchEvent(new a.window.Event(input.tagName==='SELECT'?'change':'input',{bubbles:true}));if(input.hasAttribute('list'))input.dispatchEvent(new a.window.Event('blur'));return input;};
  assert.equal(editar('origemNome','gru').value,'GRU - São Paulo');assert.equal(editar('destinoNome','mia').value,'MIA - Miami');
  assert.equal(editar('companhia','G3').value,'G3 - GOL');assert.equal(editar('companhiaOperadora','AA').value,'AA - American Airlines');
  editar('dataFormatada','2027-01-11');editar('saida','22:35');editar('chegada','05:05');
  const duracao=a.document.querySelector('[data-campo="duracao"]');assert(!duracao.readOnly);assert.equal(duracao.value,'8h 30m');
  assert.equal(a.document.querySelector('.adicionar-dia-chegada'),null);assert.equal(a.document.querySelector('[data-campo="dataChegada"]').value,'2027-01-12');assert.equal(a.document.querySelector('.dias-chegada').textContent,'+1 dia');
  const classe=a.document.querySelector('[data-campo="classe"]');assert.deepEqual([...classe.querySelectorAll('option')].map(x=>x.value),['','Econômica','Econômica Premium','Executiva','Primeira Classe']);
  editar('classe','Econômica Premium');editar('duracao','12h 30m');editar('chegada','05:35');assert.equal(duracao.value,'12h 30m');
  editar('duracao','');assert.equal(duracao.value,'9h 00m');editar('duracao','9h 10m');
  editar('escalas','0');a.document.querySelector('[aria-label="Reembolso"]').value='false';a.document.querySelector('[name="fonte"]').value='Agência';a.document.querySelector('[name="valor"]').value='1000,00';a.document.querySelector('[name="cambio"]').value='5,50';
  a.run('salvarOpcao();carregarRascunho(opcoes[0],0)');assert.equal(a.document.querySelector('[data-campo="duracao"]').value,'9h 10m');assert.equal(a.document.querySelector('.dias-chegada').textContent,'+1 dia');
  editar('duracao','');editar('dataChegada','2027-01-13');assert.equal(a.document.querySelector('[data-campo="duracao"]').value,'33h 00m');assert.equal(a.document.querySelector('.dias-chegada').textContent,'+2 dias');
  editar('dataChegada','');assert.equal(a.document.querySelector('[data-campo="duracao"]').value,'9h 00m');assert.equal(a.document.querySelector('.dias-chegada').textContent,'+1 dia');
});

test('obrigatórios vazios são destacados juntos e perdem a borda de erro após correção',async()=>{
  const a=await comparativoManual();a.document.querySelector('#adicionar-opcao').click();
  for(const seletor of ['[aria-label="Reembolso"]','[data-campo="origemNome"]','[data-campo="destinoNome"]','[data-campo="dataFormatada"]','[data-campo="escalas"]','[name="fonte"]','[name="valor"]'])assert.equal(a.document.querySelector(seletor).getAttribute('aria-invalid'),'true',seletor);
  assert(a.document.querySelector('#erro').textContent.includes('selecione Reembolsável'));
  const origem=a.document.querySelector('[data-campo="origemNome"]');origem.value='GR';origem.dispatchEvent(new a.window.Event('input',{bubbles:true}));assert.equal(origem.getAttribute('aria-invalid'),'true');
  origem.value='GRU';origem.dispatchEvent(new a.window.Event('input',{bubbles:true}));assert.equal(origem.getAttribute('aria-invalid'),null);
  const valor=a.document.querySelector('[name="valor"]');valor.value='0';valor.dispatchEvent(new a.window.Event('input',{bubbles:true}));assert.equal(valor.getAttribute('aria-invalid'),'true');
  valor.value='1000,00';valor.dispatchEvent(new a.window.Event('input',{bubbles:true}));assert.equal(valor.getAttribute('aria-invalid'),null);
  const reembolso=a.document.querySelector('[aria-label="Reembolso"]');reembolso.value='false';reembolso.dispatchEvent(new a.window.Event('change',{bubbles:true}));assert.equal(reembolso.getAttribute('aria-invalid'),null);
});

test('manual: adicionar limpa a opção, editar recupera todos os dados e mostra Salvar alterações',async()=>{
  const a=await comparativoManual();
  assert.equal(a.document.querySelector('#erro').textContent,'');assert([...a.document.querySelectorAll('#itinerario input')].every(input=>input.value===''));
  preencherTrecho(a,{origemNome:'GRU - Guarulhos SP',destinoNome:'SDU - Santos Dumont RJ',dataFormatada:'2027-01-11',companhia:'GOL',companhiaOperadora:'GOL',voo:'1234',aeronave:'738',classe:'Econômica',saida:'10:00',chegada:'11:00',escalas:'0'});
  a.document.querySelector('#familia-manual').value='LIGHT';a.document.querySelector('#titulo-opcao').value='Voo direto manual';a.document.querySelector('#observacoes-opcao').value='Regra informada pelo consultor.';
  a.document.querySelector('[name="fonte"]').value='Agência';a.document.querySelector('[name="valor"]').value='1.500,00';a.document.querySelector('[aria-label="Reembolso"]').value='false';
  a.document.querySelector('#adicionar-opcao').click();assert.equal(a.run('opcoes.length'),1);
  for(const selector of ['#familia-manual','#titulo-opcao','#observacoes-opcao','[name="fonte"]','[name="valor"]','[aria-label="Reembolso"]'])assert.equal(a.document.querySelector(selector).value,'',selector);
  assert([...a.document.querySelectorAll('#itinerario input')].every(input=>input.value===''));assert.equal(a.run('rascunhoManualTemDados()'),false);
  a.document.querySelector('#opcoes-salvas button').click();assert.equal(a.document.querySelector('#salvar-edicao').hidden,false);assert.equal(a.document.querySelector('#adicionar-opcao').hidden,true);
  assert.equal(a.document.querySelector('#familia-manual').value,'LIGHT');assert.equal(a.document.querySelector('[name="fonte"]').value,'Agência');assert.equal(a.document.querySelector('[name="valor"]').value,'1500,00');assert.equal(a.document.querySelector('[data-campo="voo"]').value,'1234');assert.equal(a.document.querySelector('#observacoes-opcao').value,'Regra informada pelo consultor.');
  a.document.querySelector('#familia-manual').value='STANDARD';a.document.querySelector('#salvar-edicao').click();assert.equal(a.run('opcoes.length'),1);assert.equal(a.run('opcoes[0].familia'),'STANDARD');assert.equal(a.document.querySelector('#familia-manual').value,'');
  a.document.querySelector('#cliente').value='safra';await a.sandbox.MarcasFinder.selecionar();a.document.querySelector('#editor').dispatchEvent(new a.window.Event('submit',{cancelable:true}));
  assert.equal(a.run('opcoes.length'),1);assert.equal(a.document.querySelector('.tabela-valores thead tr').cells.length,4);assert(a.document.querySelector('#nota-cambio').hidden);
  assert.equal(a.document.querySelectorAll('#marcas-previa img').length,2);const png=await a.run('imagemComparativo()');assert.equal(png.desenhos.filter(d=>d.tipo==='logo').length,2);assert(png.desenhos.some(d=>d.t==='Regra informada pelo consultor.'));
  a.document.querySelector('#editar').click();assert.equal(a.document.querySelector('#salvar-edicao').hidden,false);assert.equal(a.document.querySelector('[data-campo="voo"]').value,'1234');
  assert.equal(a.document.querySelectorAll('#bloco-padrao p').length,2);assert.deepEqual(a.acessos,{leitura:0,escrita:0,cambio:0,avp:[]});
});

test('manual internacional: AVP por clique e Visualizar salva diretamente com câmbio por fonte e data da cotação',async()=>{
  const a=await comparativoManual();
  a.document.querySelector('#pesquisar-documentacao').click();await esperar();assert(a.document.querySelector('#erro').textContent.includes('Informe a sigla'));
  preencherTrecho(a,{origemNome:'GRU - Guarulhos SP',destinoNome:'JFK - Nova Iorque',dataFormatada:'2027-01-11',escalas:'0'});
  a.document.querySelector('#pesquisar-documentacao').click();await esperar();assert.equal(a.acessos.avp.length,1);assert(a.document.querySelector('#paises-editor textarea[aria-label^="🛂"]').value.includes('Regra de teste'));
  a.document.querySelector('[aria-label="Reembolso"]').value='false';a.document.querySelector('[name="fonte"]').value='Fornecedor manual';a.document.querySelector('[name="valor"]').value='5.500,00';
  const submit=()=>a.document.querySelector('#editor').dispatchEvent(new a.window.Event('submit',{cancelable:true}));
  submit();assert.equal(a.run('opcoes.length'),0);assert.equal(a.document.querySelector('[name="cambio"]').getAttribute('aria-invalid'),'true');
  assert(a.document.querySelector('#erro').textContent.includes('câmbio em BRL por USD'));
  a.document.querySelector('[name="cambio"]').value='5,50';a.document.querySelector('[name="cambio"]').dispatchEvent(new a.window.Event('input',{bubbles:true}));submit();
  assert.equal(a.run('opcoes.length'),1);assert.equal(a.document.querySelector('#previa').hidden,false);assert.equal(a.document.querySelector('.tabela-valores thead tr').cells.length,6);
  assert(a.document.querySelector('.tabela-valores').textContent.includes('US$ 1.000,00'));assert(a.document.querySelector('#nota-cambio').textContent.includes('informado pelo consultor'));
  assert.equal(a.run('opcoes[0].valores[0].cambio.data'),a.run('dataCotacaoManual()'));assert.equal(a.document.querySelector('#controles-cambio'),null);assert(a.document.querySelector('#documentacao-previa').textContent.includes('Regra de teste'));
  const png=await a.run('imagemComparativo()');assert(png.desenhos.some(d=>d.t==='Câmbio'));assert(png.desenhos.some(d=>d.t.includes('US$ 1.000,00')));assert(png.desenhos.some(d=>d.t.includes('Regra de teste')));
  submit();assert.equal(a.run('opcoes.length'),1);a.document.querySelector('#editar').click();a.document.querySelector('[name="valor"]').value='11000,00';submit();assert.equal(a.run('opcoes.length'),1);assert.equal(a.run('opcoes[0].valores[0].valor'),11000);
  a.document.querySelector('#editar').click();a.document.querySelector('#cancelar-edicao').click();a.document.querySelector('#pesquisar-documentacao').click();await esperar();assert.equal(a.acessos.avp.length,1);assert.equal(a.document.querySelector('[data-campo="origemNome"]').getAttribute('aria-invalid'),null);
  assert.equal(a.acessos.cambio,0);assert.equal(a.acessos.leitura,0);assert.equal(a.acessos.escrita,0);
});

test('manual: segundo trecho inverte a rota; os seguintes ficam sem aeroportos e copiam as cias anteriores',async()=>{
  const a=await comparativoManual();preencherTrecho(a,{origemNome:'GRU - São Paulo',destinoNome:'MIA - Miami',companhia:'LA - LATAM',companhiaOperadora:'AA - American Airlines'});
  a.document.querySelector('#adicionar-trecho').click();
  const linhas=a.document.querySelectorAll('#itinerario tr');assert.equal(linhas[1].querySelector('[data-campo="origemNome"]').value,'MIA - Miami');assert.equal(linhas[1].querySelector('[data-campo="destinoNome"]').value,'GRU - São Paulo');assert.equal(linhas[1].querySelector('[data-campo="companhiaOperadora"]').value,'AA - American Airlines');
  linhas[1].querySelector('[data-campo="companhia"]').value='G3 - GOL';a.document.querySelector('#adicionar-trecho').click();
  const terceira=a.document.querySelectorAll('#itinerario tr')[2];assert.equal(terceira.querySelector('[data-campo="origemNome"]').value,'');assert.equal(terceira.querySelector('[data-campo="destinoNome"]').value,'');assert.equal(terceira.querySelector('[data-campo="companhia"]').value,'G3 - GOL');
  // Viradas de ano e mês são sugeridas sem botão nem edição da data.
  preencherTrecho(a,{dataFormatada:'2027-12-31',saida:'22:35',chegada:'05:05'});a.run('atualizarDuracao(document.querySelector("#itinerario tr"))');
  assert.equal(a.document.querySelector('[data-campo="dataChegada"]').value,'2028-01-01');
  const data=a.document.querySelector('[data-campo="dataFormatada"]');data.value='2028-02-28';data.dispatchEvent(new a.window.Event('input',{bubbles:true}));assert.equal(a.document.querySelector('[data-campo="dataChegada"]').value,'2028-02-29');
  assert.equal(a.document.querySelector('.adicionar-dia-chegada'),null);
});

test('manual: câmbio da primeira fonte é herdado, ajustes individuais são preservados e os snapshots permanecem independentes',async()=>{
  const a=await comparativoManual();preencherTrecho(a,{origemNome:'GRU',destinoNome:'JFK',dataFormatada:'2027-01-11',escalas:'0'});a.document.querySelector('[aria-label="Reembolso"]').value='false';
  const primeira=a.document.querySelector('[name="cambio"]');const editar=(input,v)=>{input.value=v;input.dispatchEvent(new a.window.Event('input',{bubbles:true}));};editar(primeira,'5,50');
  a.run("adicionarFonte('B','6000,00')");const segunda=a.document.querySelectorAll('[name="cambio"]')[1];assert.equal(segunda.value,'5,50');editar(segunda,'6,00');
  a.run("adicionarFonte('C','3300,00')");const terceira=a.document.querySelectorAll('[name="cambio"]')[2];assert.equal(terceira.value,'5,50');editar(primeira,'5,80');assert.equal(segunda.value,'6,00');assert.equal(terceira.value,'5,80');
  editar(primeira,'5,50');a.document.querySelector('[name="fonte"]').value='A';a.document.querySelector('[name="valor"]').value='5500,00';a.run('salvarOpcao();montarPrevia()');
  assert.equal(a.run('opcoes[0].valores[0].cambio.valor'),5.5);assert.equal(a.run('opcoes[0].valores[1].cambio.valor'),6);assert.equal(a.run('opcoes[0].valores[2].cambio.valor'),5.5);
  assert(a.run('opcoes[0].valores.every(v=>v.cambio.data===dataCotacaoManual())'));assert(a.document.querySelector('#nota-cambio').textContent.includes('em cada fonte'));
  assert.equal(a.document.querySelectorAll('.tabela-valores tbody tr').length,3);assert(a.document.querySelector('.tabela-valores').textContent.includes('US$ 600,00'));
  assert.equal(a.document.querySelector('[name="cambio"]').value,'5,50');assert.equal(a.document.querySelector('[name="valor"]').value,'');editar(a.document.querySelector('[name="cambio"]'),'4,70');
  assert.equal(a.run('opcoes[0].valores[0].cambio.valor'),5.5);const png=await a.run('imagemComparativo()');assert(png.desenhos.some(d=>d.t==='R$ 6,0000'));assert(png.desenhos.some(d=>d.t.includes('US$ 600,00')));
  a.run('carregarRascunho(opcoes[0],0)');assert.equal(a.document.querySelectorAll('[name="cambio"]')[1].value,'6');editar(a.document.querySelector('[name="cambio"]'),'5,90');assert.equal(a.document.querySelectorAll('[name="cambio"]')[1].value,'6');
});

test('manual: visualizar adiciona rascunho preenchido sem duplicar, salva edição e mantém o limite de três opções',async()=>{
  const a=await comparativoManual();
  const preencher=valor=>{preencherTrecho(a,{origemNome:'GRU',destinoNome:'SDU',dataFormatada:'2027-01-11',escalas:'0'});a.document.querySelector('[aria-label="Reembolso"]').value='false';a.document.querySelector('[name="fonte"]').value='Agência';a.document.querySelector('[name="valor"]').value=valor;};
  const visualizar=()=>a.document.querySelector('#editor').dispatchEvent(new a.window.Event('submit',{cancelable:true}));
  preencher('1000,00');visualizar();assert.equal(a.run('opcoes.length'),1);visualizar();assert.equal(a.run('opcoes.length'),1);
  a.document.querySelector('#editar').click();a.document.querySelector('[name="valor"]').value='2000,00';visualizar();assert.equal(a.run('opcoes.length'),1);assert.equal(a.run('opcoes[0].valores[0].valor'),2000);
  a.document.querySelector('#editar').click();a.document.querySelector('#cancelar-edicao').click();preencher('3000,00');visualizar();assert.equal(a.run('opcoes.length'),2);
  a.document.querySelector('#editar').click();a.document.querySelector('#cancelar-edicao').click();preencher('4000,00');visualizar();assert.equal(a.run('opcoes.length'),3);
  a.document.querySelector('#editar').click();a.document.querySelector('#cancelar-edicao').click();preencher('5000,00');visualizar();assert.equal(a.run('opcoes.length'),3);assert(a.document.querySelector('#erro').textContent.includes('três opções'));
  assert.equal(a.document.querySelector('[name="valor"]').value,'5000,00');assert.equal(a.run('opcoes[0].valores[0].valor'),2000);
});

test('manual: tarifa e taxas somam em centavos; BRL/USD, edição e exportação preservam cada componente',async()=>{
  const a=await comparativoManual();preencherTrecho(a,{origemNome:'GRU',destinoNome:'MIA',dataFormatada:'2027-01-11',saida:'22:35',chegada:'05:05',escalas:'0'});
  const editar=(nome,valor,indice=0)=>{const input=a.document.querySelectorAll(`[name="${nome}"]`)[indice];input.value=valor;input.dispatchEvent(new a.window.Event('input',{bubbles:true}));};
  a.document.querySelector('[aria-label="Reembolso"]').value='false';editar('fonte','Lemontech');editar('valor','4.800,00');editar('taxas','700,00');editar('cambio','5,50');
  assert(a.document.querySelector('[name="total"]').textContent.includes('5.500,00'));assert(a.document.querySelector('[name="usd"]').textContent.includes('1.000,00'));
  a.run('salvarOpcao();montarPrevia()');assert.equal(a.run('opcoes[0].valores[0].tarifa'),4800);assert.equal(a.run('opcoes[0].valores[0].taxas'),700);assert.equal(a.run('opcoes[0].valores[0].valor'),5500);
  assert.deepEqual([...a.document.querySelectorAll('.tabela-valores th')].map(th=>th.textContent),['Fonte','Tarifa (BRL)','Taxas (BRL)','Total + Taxas (BRL)','Câmbio','Total + Taxas (USD)']);
  const png=await a.run('imagemComparativo()');for(const esperado of ['Tarifa (BRL)','Taxas (BRL)','R$ 4.800,00','R$ 700,00','R$ 5.500,00','US$ 1.000,00'])assert(png.desenhos.some(d=>d.t===esperado),esperado);
  a.run('carregarRascunho(opcoes[0],0)');assert.equal(a.document.querySelector('[name="valor"]').value,'4800,00');assert.equal(a.document.querySelector('[name="taxas"]').value,'700,00');
  editar('taxas','1.250,00');a.run('salvarOpcao()');assert.equal(a.run('opcoes[0].valores[0].valor'),6050);assert.equal(a.run('documentoExportado.opcoes[0].valores[0].valor'),5500);
  a.run('carregarRascunho(opcoes[0],0)');editar('valor','0,10');editar('taxas','0,20');assert.equal(a.run('totalDaFonte(fontes.firstElementChild)'),0.3);assert(a.document.querySelector('[name="total"]').textContent.includes('0,30'));
  editar('taxas','-1');assert.throws(()=>a.run('salvarOpcao()'),/taxas devem/);assert.equal(a.document.querySelector('[name="taxas"]').getAttribute('aria-invalid'),'true');assert.equal(a.document.querySelector('[name="total"]').textContent,'—');assert.equal(a.document.querySelector('[name="usd"]').textContent,'—');
  editar('taxas','0,001');assert.throws(()=>a.run('salvarOpcao()'),/taxas devem/);editar('taxas','');assert.equal(a.document.querySelector('[name="taxas"]').getAttribute('aria-invalid'),null);a.run('salvarOpcao()');assert.equal(a.run('opcoes[0].valores[0].taxas'),0);
  a.document.querySelector('[name="taxas"]').value='100,00';assert(a.run('rascunhoManualTemDados()'));assert.throws(()=>a.run('salvarOpcao()'));assert.equal(a.document.querySelector('[name="valor"]').getAttribute('aria-invalid'),'true');
});

test('manual: lápis abre detalhe da classe, mantém a cabine e recupera o detalhe em edição/PDF/PNG',async()=>{
  const a=await comparativoManual();preencherTrecho(a,{origemNome:'GRU',destinoNome:'SDU',dataFormatada:'2027-01-11',saida:'10:00',chegada:'11:00',classe:'Econômica',escalas:'0'});
  const detalhe=a.document.querySelector('[data-campo="classeDetalhe"]'),lapis=a.document.querySelector('.editar-classe');
  assert(detalhe.hidden);assert.equal(lapis.getAttribute('aria-expanded'),'false');detalhe.focus=()=>{};lapis.click();assert(!detalhe.hidden);assert.equal(lapis.getAttribute('aria-expanded'),'true');
  detalhe.value='Classe W';detalhe.dispatchEvent(new a.window.Event('input',{bubbles:true}));lapis.click();assert(detalhe.hidden);assert.equal(detalhe.value,'Classe W');
  a.document.querySelector('[aria-label="Reembolso"]').value='true';a.document.querySelector('[name="fonte"]').value='Agência';a.document.querySelector('[name="valor"]').value='1000,00';a.run('salvarOpcao();montarPrevia()');
  assert.equal(a.run('opcoes[0].trechos[0].classe'),'Econômica');assert.equal(a.run('opcoes[0].trechos[0].classeDetalhe'),'Classe W');assert(a.document.querySelector('.tabela-itinerario').textContent.includes('Econômica · Classe W'));
  assert.equal(a.document.querySelectorAll('.tabela-valores th').length,4);assert(!a.document.querySelector('.tabela-valores').textContent.includes('USD'));
  const png=await a.run('imagemComparativo()');assert(png.desenhos.some(d=>d.t==='Econômica · Classe W'));assert(!png.desenhos.some(d=>d.t==='Câmbio'));
  a.run('carregarRascunho(opcoes[0],0)');assert.equal(a.document.querySelector('[data-campo="classeDetalhe"]').value,'Classe W');assert(a.document.querySelector('[data-campo="classeDetalhe"]').hidden);
  a.document.querySelector('[data-campo="classeDetalhe"]').value='<img src=x onerror=alert(1)>';a.document.querySelector('[name="fonte"]').value='Fornecedor de nome extenso '.repeat(16);a.run('salvarOpcao();montarPrevia()');assert.equal(a.document.querySelector('.tabela-itinerario img'),null);
  const grande=await a.run('imagemComparativo()');assert(grande.desenhos.every(d=>d.x+d.width<=grande.width/2));
});

test('sugestão manual de chegada considera fusos, horário de verão e cruzamento da linha de data',()=>{
  const a=ambiente('');a.load('duracao.js');const api=a.sandbox.window.DuracaoFinder;
  const casos=[
    [{origem:'GRU',destino:'JFK',dataFormatada:'2027-01-11',saida:'23:00',chegada:'07:00'},'2027-01-12','10h 00m'],
    [{origem:'GRU',destino:'JFK',dataFormatada:'2027-07-11',saida:'23:00',chegada:'07:00'},'2027-07-12','9h 00m'],
    [{origem:'GRU',destino:'JFK',dataFormatada:'2027-01-11',saida:'10:00',chegada:'09:00'},'2027-01-11','1h 00m'],
    [{origem:'LAX',destino:'HND',dataFormatada:'2027-01-11',saida:'23:00',chegada:'05:00'},'2027-01-13','13h 00m'],
    [{origem:'HND',destino:'LAX',dataFormatada:'2027-01-11',saida:'00:30',chegada:'16:00'},'2027-01-10','8h 30m']
  ];
  for(const [t,data,duracao]of casos){assert.equal(api.sugerirChegada(t),data);assert.equal(api.calcular({...t,dataChegada:data}),duracao);}
  for(const t of [
    {origem:'ZZZ',destino:'JFK',dataFormatada:'2027-01-11',saida:'23:00',chegada:'07:00'},
    {origem:'JFK',destino:'GRU',dataFormatada:'2027-11-07',saida:'01:30',chegada:'13:00'},
    {origem:'GRU',destino:'JFK',dataFormatada:'2027-11-07',saida:'00:30',chegada:'01:30'},
    {origem:'JFK',destino:'GRU',dataFormatada:'2027-03-14',saida:'02:30',chegada:'14:00'}
  ])assert.equal(api.sugerirChegada(t),'');
});

test('documentação exclui foto e formulário de solicitação, preservando formulário de entrada',()=>{
  const a=ambiente(code('index.html'));a.load('documentacao.js');
  const html='<section><div id="negocios"><div class="answer"><p>Brasileiros precisam de visto.</p><ul><li>Passaporte válido por seis meses.</li><li>01 foto 5x5 recente.</li><li>Formulário rascunho preenchido.</li><li>Formulário DS-160.</li><li>Certificado de vacina contra febre amarela.</li></ul><p>Formulário obrigatório de entrada enviado 24 horas antes do embarque.</p><p>Link: https://example.com/entrada</p></div></div></section>';
  const r=a.sandbox.window.DocumentacaoFinder.extrair(html);assert(!r.documentos.includes('foto'));assert(!r.documentos.includes('rascunho'));assert(!r.documentos.includes('DS-160'));
  assert(r.documentos.includes('Passaporte'));assert(r.documentos.includes('24 horas'));assert(r.saude.includes('febre amarela'));
});

test('lista de clientes opcional, Banco Safra e proporções originais',async()=>{
  const a=ambiente(code('index.html'));a.load('marcas.js');const api=a.sandbox.window.MarcasFinder;
  await esperar();
  assert.equal(a.document.querySelector('#cliente').tagName,'SELECT');
  assert(a.document.querySelector('#cliente').textContent.includes('Banco Safra'));
  assert.equal(a.document.querySelector('#cliente').value,'');assert.equal(api.obter().id,'');
  assert.equal(api.obter().logoCliente,null);api.mostrar(api.obter());assert.equal(a.document.querySelectorAll('#marcas-previa img').length,1);
  a.document.querySelector('#cliente').value='Inexistente';await api.selecionar();assert.throws(()=>api.obter(),/cliente válido/);
  a.document.querySelector('#cliente').value='safra';const carregamento=api.selecionar();assert.throws(()=>api.obter(),/Aguarde/);await carregamento;
  const marca=api.obter();assert.equal(marca.id,'safra');assert.equal(marca.nome,'Banco Safra');assert(marca.maringa.src.startsWith('data:image/webp;base64,'));
  const pos=api.layout(marca,28,48,904);assert.equal(pos.length,2);assert(Math.abs(pos[0].largura/pos[0].altura-177/66)<1e-10);
  assert(Math.abs(pos[1].largura/pos[1].altura-1106/407)<1e-10);
  assert(pos[1].x>pos[0].x+pos[0].largura);assert(pos.every(p=>p.altura<=64&&p.largura<=180));
  assert(Math.abs(pos[0].altura-pos[1].altura)<1e-10);
  api.mostrar(marca);assert.equal(a.document.querySelector('#marcas-previa').hidden,false);
  a.document.querySelector('#cliente').value='';await api.selecionar();
  assert.equal(api.obter().id,'');assert.equal(api.layout(api.obter(),28,48,904).length,1);
});


test('logo com erro bloqueia o comparativo em vez de exportar sem marca',async()=>{
  const a=ambiente(code('index.html'));
  a.sandbox.Image=function(){return {set src(v){Promise.resolve().then(()=>this.onerror?.());}};};
  a.load('marcas.js');const api=a.sandbox.window.MarcasFinder;
  a.document.querySelector('#cliente').value='safra';await api.selecionar();
  assert.throws(()=>api.obter(),/logos não estão prontos/);
  assert(a.document.querySelector('#status-cliente').textContent.includes('Não foi possível carregar'));
});

test('web inicia diretamente, sem APIs da extensão nem consultas no carregamento',async()=>{
  const a=await comparativoManual();assert.equal(a.document.querySelector('#erro').textContent,'');assert.equal(a.document.querySelector('#editor').hidden,false);
  assert.equal(a.run('typeof chrome'),'undefined');assert.equal(a.sandbox.CambioFinder.consultar,undefined);
  assert.equal(a.document.querySelector('#controles-cambio'),null);assert.equal(a.document.querySelector('#selecao'),null);
  assert.deepEqual(a.acessos.avp,[]);assert.equal(a.run('opcoes.length'),0);
  const csp=a.document.querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  assert(csp.includes("connect-src 'self' https://maringa-finder-avp.leonardi-maringa.workers.dev"));
  assert(csp.includes("worker-src 'self'"));assert(!csp.includes("'unsafe-eval'"));
  assert(a.document.querySelector('#copiar-imagem'));assert(a.document.querySelector('#imprimir'));
});
test('AVP indisponível: preserva campos, permite HTML local e valida o país antes de substituir',async()=>{
  const a=await comparativoManual();a.sandbox.fetch=async()=>{throw Error('Consulta não permitida neste cenário');};
  const api=a.sandbox.DocumentacaoFinder;
  await api.preparar([{origem:'GRU',destino:'JFK'}],true);await esperar();
  const card=a.document.querySelector('.pais-editor');assert(card.querySelector('.status-documentacao').textContent.includes('importe o HTML'));assert(!api.carregando());
  assert.equal(card.querySelector('a').href,'https://www.avpdocumentacao.com.br/destinos/pais/estados-unidos/#negocios');
  const arquivo=(html,name='estados-unidos.html',size=html.length)=>({name,size,text:async()=>html});
  const html='<link rel="canonical" href="https://www.avpdocumentacao.com.br/destinos/pais/estados-unidos/"><div id="negocios"><div class="answer"><p>Conteúdo fictício de teste para conferência.</p><script>window.atacado=true</script></div></div>';
  await api.importarPagina('estados-unidos',arquivo(html));const campo=card.querySelector('textarea[aria-label^="🛂"]');assert.equal(campo.value,'Conteúdo fictício de teste para conferência.');assert.equal(a.sandbox.window.atacado,undefined);
  await api.importarPagina('estados-unidos',arquivo(html.replace('https://www.avpdocumentacao.com.br','https://avpdocumentacao.com.br')));assert.equal(campo.value,'Conteúdo fictício de teste para conferência.');
  assert(card.querySelector('.status-documentacao').textContent.includes('Página importada localmente'));
  await assert.rejects(api.importarPagina('estados-unidos',arquivo(html.replace('/estados-unidos/','/africa-do-sul/'))),/não corresponde/);assert.equal(campo.value,'Conteúdo fictício de teste para conferência.');
  await assert.rejects(api.importarPagina('estados-unidos',arquivo(html,'pagina.pdf')),/arquivo HTML/);
  await assert.rejects(api.importarPagina('estados-unidos',arquivo(html,'pagina.html',6*1024*1024)),/até 5 MB/);
  await assert.rejects(api.importarPagina('estados-unidos',arquivo('<p>sem a seção esperada</p>')),/Negócios não foi encontrada/);
  api.visualizar();assert(a.document.querySelector('#documentacao-previa').textContent.includes('Conteúdo fictício de teste'));assert(!a.document.querySelector('#documentacao-previa script'));assert.equal(a.document.querySelectorAll('#bloco-padrao p').length,2);
});
test('HTML local vence uma consulta antiga; edição durante importação é preservada e o estado ocupado é correto',async()=>{
  const a=await comparativoManual();let responder;const pendente=new Promise(resolve=>responder=resolve);
  a.sandbox.fetch=()=>pendente;const api=a.sandbox.DocumentacaoFinder;
  await api.preparar([{origem:'GRU',destino:'JFK'}],true);assert(api.carregando());
  const html=texto=>'<link rel="canonical" href="https://www.avpdocumentacao.com.br/destinos/pais/estados-unidos/"><div id="negocios"><div class="answer"><p>'+texto+'</p></div></div>';
  let ler;const leitura=new Promise(resolve=>ler=resolve);
  const importar=api.importarPagina('estados-unidos',{name:'pagina.html',size:100,text:()=>leitura});
  responder({ok:true,text:async()=>html('Consulta antiga de teste')});await esperar();assert(api.carregando(),'Uma consulta antiga não encerra a importação atual');
  ler(html('Importação de teste'));await importar;assert(!api.carregando());
  const campo=a.document.querySelector('textarea[aria-label^="🛂"]');assert.equal(campo.value,'Importação de teste');
  let terminar;const novaLeitura=new Promise(resolve=>terminar=resolve);
  const nova=api.importarPagina('estados-unidos',{name:'pagina.html',size:100,text:()=>novaLeitura});campo.value='Edição do consultor durante a leitura';
  terminar(html('Conteúdo que não deve substituir a edição'));await nova;assert.equal(campo.value,'Edição do consultor durante a leitura');assert(!api.carregando());
});
test('países agrupados por itinerário, trânsito editável, exclusão e observações nacionais preservados',async()=>{
  const a=await comparativoManual(),api=a.sandbox.DocumentacaoFinder;
  await api.preparar([{origem:'GRU',destino:'JFK'},{origem:'JFK',destino:'LIM'},{origem:'LIM',destino:'GRU'}],true);await esperar();
  assert.equal(a.document.querySelectorAll('.pais-editor').length,2);
  const peru=[...a.document.querySelectorAll('.pais-editor')].find(c=>c.querySelector('legend').textContent==='Peru');peru.querySelector('select').value='transito';
  api.visualizar();assert(a.document.querySelector('#documentacao-previa').textContent.includes('Peru · Conexão / trânsito'));
  peru.querySelector('input[type="checkbox"]').checked=false;api.visualizar();assert(!a.document.querySelector('#documentacao-previa').textContent.includes('Peru'));
  await api.preparar([{origem:'GRU',destino:'SDU'}],false);a.document.querySelector('#observacoes').value='Observação nacional digitada pelo consultor';api.visualizar();
  assert.equal(a.document.querySelectorAll('.pais-editor').length,0);assert(a.document.querySelector('#documentacao-previa').textContent.includes('Observação nacional digitada'));assert.equal(a.document.querySelectorAll('#bloco-padrao p').length,2);
});
test('cópia indisponível informa requisito de navegador seguro sem afetar PDF',async()=>{
  const a=await comparativoManual();a.sandbox.window.isSecureContext=false;a.sandbox.navigator.clipboard=undefined;
  a.document.querySelector('#copiar-imagem').click();await esperar();assert(a.document.querySelector('#status-imagem').textContent.includes('HTTPS'));assert.equal(a.document.querySelector('#copiar-imagem').disabled,false);
  let imprimiu=false;a.sandbox.window.print=()=>{imprimiu=true;};a.document.querySelector('#imprimir').click();assert(imprimiu);
});

test('importação Sabre preenche somente o rascunho, preserva cliente/opções e exige reembolso',async()=>{
 const a=await comparativoManual();
 preencherTrecho(a,{origemNome:'GRU',destinoNome:'SDU',dataFormatada:'2027-02-01',escalas:'0'});
 a.document.querySelector('[aria-label="Reembolso"]').value='false';a.document.querySelector('[name="fonte"]').value='Fonte anterior';a.document.querySelector('[name="valor"]').value='900,00';
 a.run('salvarOpcao()');const antes=a.run('JSON.stringify(opcoes)');a.document.querySelector('#cliente').value='safra';a.document.querySelector('#observacoes').value='Observação preservada';
 a.sandbox.imagem={anoConfirmado:true,titulo:'Voos do Sabre',trechos:[{origemNome:'GRU - São Paulo',destinoNome:'MIA - Miami',dataFormatada:'2027-02-22',dataChegada:'2027-02-23',dataChegadaManual:true,companhia:'AA - American Airlines',companhiaOperadora:'',voo:'123',aeronave:'77W',classe:'Executiva',classeDetalhe:'Classe I',saida:'23:15',chegada:'05:50',duracao:'8h 35m',escalas:'0'}],valoresValidos:true,valores:{tarifa:1000,taxas:100,total:1100,cambio:5}};
 a.run('window.ComparativoSabre.preencher(imagem,"Sabre")');
 assert.equal(a.run('JSON.stringify(opcoes)'),antes);assert.equal(a.document.querySelector('#cliente').value,'safra');assert.equal(a.document.querySelector('#observacoes').value,'Observação preservada');
 assert.equal(a.document.querySelector('[name="valor"]').value,'1000,00');assert.equal(a.document.querySelector('[name="taxas"]').value,'100,00');assert.equal(a.document.querySelector('[name="cambio"]').value,'5');
 assert.equal(a.document.querySelector('[data-campo="companhiaOperadora"]').value,'');assert.equal(a.document.querySelector('[data-campo="classeDetalhe"]').value,'Classe I');assert.equal(a.document.querySelector('[data-campo="duracao"]').value,'8h 35m');
 assert.equal(a.document.querySelector('[aria-label="Reembolso"]').value,'');assert.throws(()=>a.run('salvarOpcao()'),/Reembolsável/);
 a.document.querySelector('[aria-label="Reembolso"]').value='false';a.run('salvarOpcao()');assert.equal(a.run('opcoes.length'),2);assert.equal(a.run('opcoes[1].valores[0].valor'),1100);assert.equal(a.run('opcoes[1].beneficios[0].incluida'),false);
 a.run('carregarRascunho(opcoes[1],1);window.ComparativoSabre.preencher(imagem,"Outra fonte")');assert.equal(a.run('emEdicao'),1);assert.equal(a.document.querySelector('#salvar-edicao').hidden,false);assert.equal(a.run('opcoes[1].valores[0].fonte'),'Sabre');
 a.document.querySelector('[aria-label="Reembolso"]').value='true';a.run('salvarOpcao()');assert.equal(a.run('opcoes.length'),2);assert.equal(a.run('opcoes[1].valores[0].fonte'),'Outra fonte');
});
test('importação incompleta não herda câmbio antigo nem trata taxas não lidas como zero',async()=>{
 const a=await comparativoManual();a.run('cambioManualPadrao="9,99"');
 a.sandbox.imagem={anoConfirmado:true,titulo:'Revisar',trechos:[{origemNome:'GRU',destinoNome:'JFK',dataFormatada:'2027-02-22',escalas:'0'}],valoresValidos:false,valores:{tarifa:1000,taxas:null,total:1100,cambio:null}};
 a.run('window.ComparativoSabre.preencher(imagem,"Sabre")');assert.equal(a.document.querySelector('[name="valor"]').value,'');assert.equal(a.document.querySelector('[name="cambio"]').value,'');assert.equal(a.document.querySelector('[name="valor"]').getAttribute('aria-invalid'),'true');
 a.document.querySelector('[aria-label="Reembolso"]').value='false';assert.throws(()=>a.run('salvarOpcao()'),/tarifa/);
});

test('busca externa usa o itinerário atual e preserva fontes/valores',async()=>{
 const a=await comparativoManual();a.load('fontes-externas.js');a.sandbox.FontesExternas=a.sandbox.window.FontesExternas;
 const abertas=[];a.sandbox.window.open=()=>({opener:{},location:{replace:url=>abertas.push(url)}});
 preencherTrecho(a,{origemNome:'GRU',destinoNome:'JFK',dataFormatada:'2027-02-22'});
 const antes=a.document.querySelector('#fontes').innerHTML;
 a.document.querySelector('#pesquisar-fontes').click();
 assert.equal(abertas.length,4);assert(abertas.some(u=>u.includes('oneway/GRU/JFK/2027-02-22')));assert(abertas.some(u=>u.includes('rtn=0')));
 assert.equal(a.document.querySelector('#fontes').innerHTML,antes);
 const urls=a.sandbox.FontesExternas.urls([{origem:'GRU',destino:'JFK',dataFormatada:'2027-02-22'},{origem:'JFK',destino:'GRU',dataFormatada:'2027-02-28'}]);
 assert(urls.some(f=>f.url.includes('roundtrip/GRU/JFK/2027-02-22/2027-02-28')));assert(urls.some(f=>f.url.includes('rtn=1')));
});
