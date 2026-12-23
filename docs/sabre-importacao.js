/* Interface opcional de importação. O formulário manual continua independente do OCR. */
(() => {
  const buscar = id => document.getElementById(id), painel = buscar('importacao-sabre');
  if (!painel || !window.ComparativoSabre) return;
  const arquivo=buscar('sabre-imagem'),ano=buscar('sabre-ano'),fonte=buscar('sabre-fonte'),status=buscar('sabre-status'),erro=buscar('sabre-erro');
  const cancelar=buscar('sabre-cancelar'),limpar=buscar('sabre-limpar'),progresso=buscar('sabre-progresso'),revisao=buscar('sabre-revisao');
  const substituir=buscar('sabre-substituir'),substituirLabel=buscar('sabre-substituir-label'),aplicar=buscar('sabre-aplicar');
  let bruto=null,interpretado=null,urlImagem='',leitura=0,ocupado=false;
  const el=(tag,texto='')=>{const e=document.createElement(tag);e.textContent=texto;return e;};
  const moeda=n=>n===null?'Não identificado':n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const dataBR=s=>s?s.split('-').reverse().join('/'):'Confirmar ano/data';
  function atualizarSubstituicao(){substituirLabel.hidden=!ComparativoSabre.temDados();}
  function emLeitura(valor){
    ocupado=valor;painel.setAttribute('aria-busy',String(valor));arquivo.disabled=valor;cancelar.hidden=!valor;progresso.hidden=!valor;aplicar.disabled=valor;
  }
  function resumo() {
    if(!bruto)return;
    erro.textContent='';
    try{
      interpretado=SabreParser.interpretar(bruto,ano.value,CatalogoFinder);
      const root=buscar('sabre-resumo');root.replaceChildren(el('h3','Dados reconhecidos — confira antes de preencher'));
      const rolagem=el('div');rolagem.className='rolagem-tabela';
      const tabela=el('table'),cab=el('thead'),tr=el('tr');tabela.setAttribute('aria-label','Revisão da imagem do Sabre');
      for(const s of ['Data','Origem','Destino','Cia. / Voo','Classe','Saída','Chegada','Duração','Aeronave','Escalas'])tr.append(el('th',s));cab.append(tr);tabela.append(cab);
      const body=el('tbody');for(const t of interpretado.trechos){
        const row=el('tr');for(const v of [dataBR(t.dataFormatada),t.origemNome||'Revisar: '+t.lido.origem,t.destinoNome||'Revisar: '+t.lido.destino,
          [t.companhia,t.voo].filter(Boolean).join(' · ')||'Revisar', [t.classe,t.classeDetalhe].filter(Boolean).join(' · ')||'Revisar',t.saida||'Revisar',
          (t.chegada||'Revisar')+(t.dataChegada&&t.dataChegada!==t.dataFormatada?' ('+dataBR(t.dataChegada)+')':''),t.duracao||'Revisar',t.aeronave||'Revisar',t.escalas||'Revisar'])row.append(el('td',String(v||'Revisar')));
        body.append(row);
      }tabela.append(body);rolagem.append(tabela);root.append(rolagem);
      const v=interpretado.valores,financeiro=el('p');financeiro.className='sabre-valores';
      financeiro.textContent='Tarifa em BRL: '+moeda(v.tarifa)+' · Taxas: '+moeda(v.taxas)+' · Total lido: '+moeda(v.total)+' · Câmbio: '+(v.cambio?String(v.cambio).replace('.',','):'Não identificado');root.append(financeiro);
      const aviso=buscar('sabre-avisos');aviso.replaceChildren(...interpretado.avisos.map(a=>el('li',a)));
      ano.removeAttribute('aria-invalid');revisao.hidden=false;aplicar.disabled=false;atualizarSubstituicao();
    }catch(e){interpretado=null;revisao.hidden=true;erro.textContent=e.message;}
  }
  async function ler(file) {
    if(ocupado)return;
    const id=++leitura;bruto=null;interpretado=null;revisao.hidden=true;erro.textContent='';substituir.checked=false;progresso.value=0;emLeitura(true);limpar.hidden=false;
    status.textContent='Preparando leitura local. Na primeira utilização, o navegador carrega os arquivos de reconhecimento.';
    if(urlImagem){URL.revokeObjectURL(urlImagem);urlImagem='';}
    try{
      const resultado=await SabreOCR.reconhecer(file,info=>{if(id!==leitura)return;status.textContent=info.etapa+'…';progresso.value=Math.round(info.progresso*100);});
      if(id!==leitura)return;
      bruto=resultado;
      urlImagem=URL.createObjectURL(file);buscar('sabre-previa-imagem').src=urlImagem;
      resumo();if(interpretado)status.textContent=`Leitura concluída: ${interpretado.trechos.length} trecho(s). Confira o ano e os dados abaixo.`;
    }catch(e){if(id===leitura){erro.textContent=e.message||'Não foi possível ler a imagem. Tente um print mais nítido ou preencha manualmente.';status.textContent='';}}
    finally{if(id===leitura)emLeitura(false);}
  }
  function remover() {
    leitura++;SabreOCR.cancelar();emLeitura(false);bruto=null;interpretado=null;arquivo.value='';revisao.hidden=true;limpar.hidden=true;substituir.checked=false;
    status.textContent='';erro.textContent='';ano.removeAttribute('aria-invalid');buscar('sabre-resumo').replaceChildren();buscar('sabre-avisos').replaceChildren();
    buscar('sabre-previa-imagem').removeAttribute('src');if(urlImagem){URL.revokeObjectURL(urlImagem);urlImagem='';}
  }
  arquivo.addEventListener('change',()=>{if(arquivo.files[0])ler(arquivo.files[0]);});
  buscar('sabre-colar').addEventListener('paste',e=>{
    if(ocupado)return;
    const imagens=[...e.clipboardData?.items||[]].filter(i=>i.kind==='file'&&i.type.startsWith('image/'));
    if(imagens.length){e.preventDefault();ler(imagens[0].getAsFile());}
  });
  cancelar.addEventListener('click',()=>{remover();status.textContent='Leitura cancelada. O formulário foi preservado.';});
  limpar.addEventListener('click',remover);ano.addEventListener('input',resumo);
  painel.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input'))e.preventDefault();});
  document.getElementById('editor').addEventListener('input',e=>{if(!painel.contains(e.target)){substituir.checked=false;atualizarSubstituicao();}});
  painel.addEventListener('toggle',()=>{if(painel.open)atualizarSubstituicao();});
  aplicar.addEventListener('click',()=>{
    erro.textContent='';
    if(!interpretado)return;
    if(!interpretado.anoConfirmado){ano.setAttribute('aria-invalid','true');erro.textContent='Informe o ano do primeiro trecho. O prazo da tarifa não é o ano da viagem.';ano.focus();return;}
    if(!fonte.value.trim()){fonte.setAttribute('aria-invalid','true');erro.textContent='Informe o nome da fonte da cotação.';fonte.focus();return;}
    fonte.removeAttribute('aria-invalid');atualizarSubstituicao();
    if(ComparativoSabre.temDados()&&!substituir.checked){erro.textContent='O formulário já contém dados. Confirme a substituição desta opção para continuar.';substituir.focus();return;}
    try{
      ComparativoSabre.preencher(interpretado,fonte.value);painel.open=false;
      status.textContent='Dados preenchidos no formulário. Revise e complete as informações antes de visualizar o comparativo.';substituir.checked=false;
    }catch(e){erro.textContent=e.message;}
  });
  window.addEventListener('pagehide',()=>{if(urlImagem)URL.revokeObjectURL(urlImagem);});
})();
