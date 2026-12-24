const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','docs');
function ambiente(){
  const sandbox={window:{},console};vm.createContext(sandbox);
  for(const file of ['catalogo.js','sabre-parser.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),sandbox);
  return {parser:sandbox.window.SabreParser,catalogo:sandbox.window.CatalogoFinder};
}
const header=['DATA','SEMANA','CIA. AEREA','VOO','CLASSE','ORIGEM','DESTINO','SAIDA','CHEGADA','DURACAO','AERONAVE','ESCALAS','STATUS'];
const fixture=()=>({tabela:[header,
  ['22FEB','SEGUNDA-FEIRA','AMERICAN AIRLINES','123','I - BUSINESS','SAO PAULO - GUARULHOS','MIAMI INTERNACIONAL','23:15','05:50 (23FEB)','8.35','BOEING 77W','0','COTACAO'],
  ['28FEB','DOMINGO','AMERICAN AIRLINES','456','R - FIRST','MIAMI INTERNACIONAL','SAO PAULO - GUARULHOS','22:50','09:25 (01MAR)','8.35','BOEING 772','0','COTACAO']],
  textoValores:'PRAZO DA TARIFA: 24DEC/2359\nVALOR DA TARIFA: USD 200.00\nTARIFA EQUIVALENTE: BRL 1000.00\nCAMBIO: BRL 5.0000\nTAXAS: BRL 100.00\nVALOR TOTAL: BRL 1100.00'});
function interpretar(f=fixture(),ano='2027'){const {parser,catalogo}=ambiente();return parser.interpretar(f,ano.length===4?ano+'-01-01':ano,catalogo);}
test('Sabre: datas, rota e classe de reserva são extraídas sem confundir prazo da tarifa com ano',()=>{
  const r=interpretar(),[ida,volta]=r.trechos;
  assert.equal(ida.origemNome,'GRU - São Paulo');assert.equal(ida.destinoNome,'MIA - Miami');
  assert.equal(ida.companhia,'AA - American Airlines');assert.equal(ida.companhiaOperadora,'');
  assert.equal(ida.dataFormatada,'2027-02-22');assert.equal(ida.dataChegada,'2027-02-23');
  assert.equal(volta.dataChegada,'2027-03-01');assert.equal(ida.classe,'Executiva');assert.equal(ida.classeDetalhe,'Classe I');assert.equal(volta.classe,'Primeira Classe');
  assert.equal(ida.duracao,'8h 35m');assert.equal(ida.escalas,'0');
  assert(!r.beneficios);assert(!r.familia);
});
test('Sabre: usa este ano ou o próximo a partir do dia atual, sem usar prazo da tarifa',()=>{
  for(const [dia,esperado] of [['20FEB','2027-02-20'],['28DEC','2026-12-28'],['24DEC','2026-12-24'],['23DEC','2027-12-23']]){
    const f=fixture();f.tabela=f.tabela.slice(0,2);f.tabela[1][0]=dia;f.tabela[1][8]='05:50';
    assert.equal(interpretar(f,'2026-12-24').trechos[0].dataFormatada,esperado);
  }
  assert.throws(()=>interpretar(fixture(),'2026-02-30'),/Data atual inválida/);
  const f=fixture();f.tabela[1][0]='31DEC';f.tabela[1][8]='05:50 (01JAN)';f.tabela[2][0]='03JAN';
  const r=interpretar(f,'2026-12-24');assert.equal(r.trechos[0].dataChegada,'2027-01-01');assert.equal(r.trechos[1].dataFormatada,'2027-01-03');
  f.tabela[1][0]='20FEB2028';assert.equal(interpretar(f,'2026-12-24').trechos[0].dataFormatada,'');
});
test('Sabre: valor USD da tarifa não vira total; tarifa BRL e taxas são somadas e validadas',()=>{
  const r=interpretar();assert.equal(r.valores.tarifa,1000);assert.equal(r.valores.taxas,100);assert.equal(r.valores.total,1100);assert.equal(r.valores.cambio,5);assert.equal(r.valores.tarifaUSD,200);assert(r.valoresValidos);
  for(const v of [1001.11,1099.98]){const f=fixture();f.textoValores=f.textoValores.replace('1100.00',String(v));assert.equal(interpretar(f).valoresValidos,false);}
  const f=fixture();f.textoValores=f.textoValores.replace('TAXAS: BRL 100.00','');assert.equal(interpretar(f).valoresValidos,false);
});
test('Sabre: formatos BRL/USD, câmbio decimal e valores malformados',()=>{
  const {parser}=ambiente();for(const s of ['1.234,56','1,234.56','1234.56','1234,56'])assert.equal(parser.dinheiro(s),1234.56);
  for(const s of ['-1.00','1.2.3.45','1,234','1.2345','1e3','NaN'])assert.equal(parser.dinheiro(s),null);
  assert.equal(parser.valores('CAMBIO: BRL 5,6634').cambio,5.6634);assert.equal(parser.valores('CAMBIO: BRL 0').cambio,null);
});
test('Sabre: ano bissexto, data inexistente e virada de ano',()=>{
  const f=fixture();f.tabela[1][0]='29FEB';assert.equal(interpretar(f,'2026').trechos[0].dataFormatada,'');assert.equal(interpretar(f,'2028').trechos[0].dataFormatada,'2028-02-29');
  f.tabela[1][0]='31DEC';f.tabela[1][8]='05:50 (01JAN)';f.tabela[2][0]='03JAN';f.tabela[2][8]='09:25';const r=interpretar(f);
  assert.equal(r.trechos[0].dataChegada,'2028-01-01');assert.equal(r.trechos[1].dataFormatada,'2028-01-03');
});
test('Sabre: indicação ilegível de chegada, hora inválida e aeroporto ambíguo ficam para revisão',()=>{
  const f=fixture();f.tabela[1][8]='05:50 (0LMAR})';f.tabela[1][5]='SAO PAULO';f.tabela[1][7]='25:00';f.tabela[1][11]='?';const t=interpretar(f).trechos[0];
  assert.equal(t.dataChegada,'');assert.equal(t.origemNome,'');assert.equal(t.saida,'');assert.equal(t.escalas,'');
});
test('Sabre: cabine premium, Delta, JFK/RDU e letra de reserva são normalizados',()=>{
  const f=fixture();f.tabela[1][2]='DELTAAIR LINES INC';f.tabela[1][6]='NEW YORK - JF KENNEDY';f.tabela[1][4]='[I-BUSINESS';
  f.tabela[2][5]='RALEIGH DURHAM';f.tabela[2][4]='W - PREMIUM ECONOMY';const r=interpretar(f);
  assert.equal(r.trechos[0].destinoNome,'JFK - Nova Iorque');assert.equal(r.trechos[0].companhia,'DL - DELTA');assert.equal(r.trechos[0].classeDetalhe,'Classe I');
  assert.equal(r.trechos[1].origemNome,'RDU - Raleigh/Durham');assert.equal(r.trechos[1].classe,'Econômica Premium');
});
test('Sabre: somente ida, tabela incompleta e layout estranho',()=>{
  const f=fixture();f.tabela.pop();assert.equal(interpretar(f).trechos.length,1);
  f.tabela[0]=header.slice(0,6);assert.throws(()=>interpretar(f),/identificar/);
  const g=fixture();g.tabela[0]=Array(13).fill('X');assert.throws(()=>interpretar(g),/cabeçalho/);
  assert.throws(()=>interpretar({tabela:[],textoValores:''}),/identificar/);
});

test('Sabre: O/Q/0 em nome completo preservam aeroporto único, sem adivinhar sigla/cidade',()=>{
 for(const texto of ['SAQ PAULO - GUARULHOS','SA0 PAULO - GUARULHOS','SAO PAULQ - GUARULHQS']){
  const f=fixture();f.tabela[2][6]=texto;assert.equal(interpretar(f).trechos[1].destinoNome,'GRU - São Paulo');
 }
 const f=fixture();f.tabela[2][6]='SAQ';assert.notEqual(interpretar(f).trechos[1].destinoNome,'GRU - São Paulo');
 f.tabela[2][6]='SAQ PAULO';assert.equal(interpretar(f).trechos[1].destinoNome,'');
});
