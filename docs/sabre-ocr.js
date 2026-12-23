/* OCR local do decoder Sabre. Nenhuma imagem ou texto é enviado pela rede. */
window.SabreOCR = (() => {
  const base = new URL('vendor/ocr/', document.currentScript.src);
  let carregamento, worker, inicializando, geracao = 0, notificar = () => {}, interromper;
  const grupos = (indices, distancia = 4) => {
    const lista = [];
    for (const n of indices) {
      const g = lista.at(-1);
      if (g && n - g.at(-1) <= distancia) g.push(n); else lista.push([n]);
    }
    return lista;
  };
  function grade(pixels, largura, altura) {
    const escuro = (x, y) => {
      const i = (y * largura + x) * 4;
      return pixels[i] < 215 && pixels[i + 1] < 215 && pixels[i + 2] < 215;
    };
    const horizontais = [];
    for (let y = 0; y < altura; y++) {
      let n = 0; for (let x = 5; x < largura - 5; x += 2) if (escuro(x, y)) n++;
      if (n > (largura - 10) / 2 * .65) horizontais.push(y);
    }
    const linhas = grupos(horizontais).filter(g => g.at(-1) - g[0] <= 8).map(g => Math.round((g[0] + g.at(-1)) / 2));
    const sequencias = [];
    for (const y of linhas) {
      const ultima = sequencias.at(-1);
      if (ultima && y - ultima.at(-1) >= 10 && y - ultima.at(-1) < 100) ultima.push(y); else sequencias.push([y]);
    }
    const ys = sequencias.filter(g => g.length >= 3 && g.length <= 22).sort((a, b) => b.length - a.length)[0];
    if (!ys) throw Error('Não identifiquei a tabela. Use um print nítido com o cabeçalho e todos os trechos do decoder Sabre.');
    const verticais = [], inicio = ys[0] + 3, fim = ys.at(-1) - 3;
    for (let x = 5; x < largura - 5; x++) {
      let n = 0; for (let y = inicio; y < fim; y++) if (escuro(x, y)) n++;
      if (n > (fim - inicio) * .7) verticais.push(x);
    }
    const xs = grupos(verticais).map(g => Math.round((g[0] + g.at(-1)) / 2));
    // Descartar a borda externa do navegador, quando aparece junto à tabela.
    if (xs.length > 14 && xs[0] < largura * .01 && xs[1] - xs[0] < 25) xs.shift();
    if (xs.length > 14 && xs.at(-1) > largura * .99 && xs.at(-1) - xs.at(-2) < 25) xs.pop();
    if (xs.length !== 14 || xs.some((x, i) => i && x - xs[i - 1] < 25))
      throw Error('As colunas não ficaram legíveis. Inclua a tabela completa do decoder, sem cortar suas laterais.');
    return {xs, ys};
  }
  function recorte(imagem, x, y, largura, altura, linhas = null, ampliacao = 2.3) {
    const borda = 12, escala = Math.min(ampliacao, 4400 / largura);
    const pequeno = document.createElement('canvas'); pequeno.width = largura; pequeno.height = altura;
    const ctx = pequeno.getContext('2d', {willReadFrequently: true});
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, largura, altura); ctx.drawImage(imagem, x, y, largura, altura, 0, 0, largura, altura);
    const dados = ctx.getImageData(0, 0, largura, altura), p = dados.data;
    // Seleção azul do navegador: recuperar os caracteres brancos antes da binarização.
    let quantidadeAzul = 0, left = largura, right = 0, top = altura, bottom = 0;
    if (linhas) for (let cy = 0; cy < altura; cy++) for (let cx = 0; cx < largura; cx++) {
      const i = (cy * largura + cx) * 4;
      if (p[i + 2] > p[i] + 35 && p[i + 2] > p[i + 1] + 20 && p[i] < 170) {
        quantidadeAzul++; left=Math.min(left,cx);right=Math.max(right,cx);top=Math.min(top,cy);bottom=Math.max(bottom,cy);
      }
    }
    if (quantidadeAzul) {
      const proporcao=quantidadeAzul/((right-left+1)*(bottom-top+1));
      if (quantidadeAzul>100 && proporcao>.35 && right - left < Math.min(largura * .95, 220) && bottom - top < 70) for (let cy = top; cy <= bottom; cy++) for (let cx = left; cx <= right; cx++) {
        const i = (cy * largura + cx) * 4, branco = Math.min(p[i], p[i + 1], p[i + 2]) > 200;
        p[i] = p[i + 1] = p[i + 2] = branco ? 0 : 255;
      }
    }
    for (let cy = 0; cy < altura; cy++) for (let cx = 0; cx < largura; cx++) {
      const i = (cy * largura + cx) * 4;
      const linha = linhas && (linhas.xs.some(v => Math.abs(cx + x - v) <= 2) || linhas.ys.some(v => Math.abs(cy + y - v) <= 2));
      const cor = linha || .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2] > 210 ? 255 : 0;
      p[i] = p[i + 1] = p[i + 2] = cor; p[i + 3] = 255;
    }
    ctx.putImageData(dados, 0, 0);
    const canvas = document.createElement('canvas'); canvas.width = Math.ceil((largura + borda * 2) * escala); canvas.height = Math.ceil((altura + borda * 2) * escala);
    const grande = canvas.getContext('2d'); grande.fillStyle = '#fff'; grande.fillRect(0, 0, canvas.width, canvas.height);
    grande.drawImage(pequeno, borda * escala, borda * escala, largura * escala, altura * escala);
    return {canvas, escala, x, y, borda};
  }
  function biblioteca() {
    if (window.Tesseract) return Promise.resolve();
    if (!carregamento) carregamento = new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = new URL('tesseract.min.js', base).href;
      script.onload = resolve; script.onerror = () => {script.remove(); carregamento = null; reject(Error('Não foi possível carregar a leitura de imagem. Confira a conexão e tente novamente.'));};
      document.head.append(script);
    });
    return carregamento;
  }
  async function obterWorker(progresso, id) {
    notificar = progresso;
    await biblioteca();
    if (id !== geracao) throw Error('Leitura cancelada.');
    if (!worker && !inicializando) {
      let criacao;
      criacao = window.Tesseract.createWorker('eng', 1, {
      workerPath: new URL('worker.min.js', base).href, corePath: new URL('core/', base).href,
      langPath: new URL('lang/', base).href, workerBlobURL: false, cacheMethod: 'none',
      logger: mensagem => notificar({etapa: mensagem.status === 'recognizing text' ? 'Lendo imagem' : 'Preparando leitura', progresso: mensagem.progress || 0})
      }).then(async w => {
        if(id!==geracao){await w.terminate();throw Error('Leitura cancelada.');}
        worker=w;if(inicializando===criacao)inicializando=null;return w;
      },e=>{if(inicializando===criacao)inicializando=null;throw e;});
      inicializando=criacao;
    }
    const w = worker || await inicializando;
    if (id !== geracao) {await w.terminate(); if (worker === w) worker = null; throw Error('Leitura cancelada.');}
    await w.setParameters({tessedit_pageseg_mode: '6', preserve_interword_spaces: '1'});
    return w;
  }
  function palavras(dados) {
    return (dados.blocks || []).flatMap(b => (b.paragraphs || []).flatMap(p => (p.lines || []).flatMap(l => l.words || [])));
  }
  function celulas(dados, corte, linhas) {
    const matriz = linhas.ys.slice(1).map(() => linhas.xs.slice(1).map(() => []));
    for (const word of palavras(dados)) {
      const b = word.bbox, x = (b.x0 + b.x1) / 2 / corte.escala - corte.borda + corte.x;
      const y = (b.y0 + b.y1) / 2 / corte.escala - corte.borda + corte.y;
      const r = linhas.ys.findIndex((v, i) => y >= v && y < linhas.ys[i + 1]);
      const c = linhas.xs.findIndex((v, i) => x >= v && x < linhas.xs[i + 1]);
      if (r >= 0 && c >= 0) matriz[r][c].push({x, y, texto: word.text});
    }
    return matriz.map(row => row.map(cell => cell.sort((a, b) => Math.abs(a.y - b.y) > 8 ? a.y - b.y : a.x - b.x).map(w => w.texto).join(' ').trim()));
  }
  async function reconhecer(arquivo, progresso = () => {}) {
    if (!arquivo || !['image/png', 'image/jpeg', 'image/webp'].includes(arquivo.type) || arquivo.size > 10 * 1024 * 1024)
      throw Error('Selecione uma imagem PNG, JPEG ou WebP de até 10 MB.');
    const id = ++geracao;
    const imagem = await createImageBitmap(arquivo);
    let timer;
    try {
      if(id!==geracao)throw Error('Leitura cancelada.');
      if (imagem.width < 600 || imagem.height < 100 || imagem.width > 10000 || imagem.height > 10000 || imagem.width * imagem.height > 20000000)
        throw Error('Use um print legível da tabela, com largura entre 600 e 10.000 pixels e até 20 milhões de pixels no total.');
      const canvas = document.createElement('canvas'); canvas.width = imagem.width; canvas.height = imagem.height;
      const ctx = canvas.getContext('2d', {willReadFrequently: true}); ctx.drawImage(imagem, 0, 0);
      const linhas = grade(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
      progresso({etapa: 'Preparando leitura', progresso: 0});
      const abortado = new Promise((_, reject) => {interromper = reject;});
      const limite = new Promise((_, reject) => {timer = setTimeout(() => {reject(Error('A leitura demorou mais que o esperado. Tente um print menor ou preencha manualmente.')); cancelar();}, 120000);});
      const trabalho = (async () => {
        const w = await obterWorker(progresso, id);
        const corte = recorte(imagem, linhas.xs[0], linhas.ys[0], linhas.xs.at(-1) - linhas.xs[0], linhas.ys.at(-1) - linhas.ys[0], linhas);
        const tabela = await w.recognize(corte.canvas, {}, {text: true, blocks: true});
        if (id !== geracao) throw Error('Leitura cancelada.');
        const matriz = celulas(tabela.data, corte, linhas);
        // Uma segunda leitura por célula evita a fusão de letras e números entre colunas.
        const campos = [0,2,3,4,5,6,7,8,9,10,11];
        for (const [passo,c] of campos.entries()) {
          await w.setParameters({tessedit_pageseg_mode:c===11?'8':'7',tessedit_char_whitelist:[3,11].includes(c)?'0123456789':c===7?'0123456789:':''});
          for (let r=1;r<matriz.length;r++) {
            if (id !== geracao) throw Error('Leitura cancelada.');
            const original=matriz[r][c];
            const horaValida=s=>/^(?:[01]?\d|2[0-3]):[0-5]\d/.test(s);
            const dataMarcada=s=>s.replace(/\s/g,'').match(/\d{1,2}(?:JAN|FEB|FEV|MAR|APR|ABR|MAY|MAI|JUN|JUL|AUG|AGO|SEP|SET|OCT|OUT|NOV|DEC|DEZ)/)?.[0];
            const chegadaValida=s=>horaValida(s)&&(!/[(){}]/.test(s)||Boolean(dataMarcada(s)));
            const precisa=!original || (c===7&&!horaValida(original)) || (c===8&&!chegadaValida(original)) || (c===10&&/^BOEING\s+\S{4,}$/.test(original));
            if(!precisa)continue;
            const x=linhas.xs[c]+3,y=linhas.ys[r]+3,largura=linhas.xs[c+1]-x-3,altura=linhas.ys[r+1]-y-3;
            const leitura = await w.recognize(recorte(imagem,x,y,largura,altura,linhas,4).canvas);
            let nova=leitura.data.text.trim().replace(/\s+/g,' ');
            if(c===8&&horaValida(original)&&dataMarcada(nova))nova=original.match(/\d{1,2}:[0-5]\d/)[0]+' ('+dataMarcada(nova)+')';
            if(nova&&(c!==7||horaValida(nova))&&(c!==8||chegadaValida(nova))&&(c!==10||!/^BOEING/.test(original)||/^BOEING\s+[A-Z0-9 -]+$/.test(nova)))matriz[r][c]=nova;
            progresso({etapa:'Conferindo colunas',progresso:(passo+(r/matriz.length))/campos.length});
          }
        }
        await w.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
        progresso({etapa: 'Lendo valores', progresso: .7});
        const topo = linhas.ys.at(-1) + 3;
        const valores = topo < imagem.height - 20 ? await w.recognize(recorte(imagem, 0, topo, Math.min(imagem.width, 1100), Math.min(imagem.height - topo, 600)).canvas) : null;
        if (id !== geracao) throw Error('Leitura cancelada.');
        return {tabela: matriz, textoValores: valores?.data.text || '', confianca: tabela.data.confidence};
      })();
      return await Promise.race([trabalho, limite, abortado]);
    } catch(e) {if(id===geracao)cancelar();throw e;
    } finally {clearTimeout(timer); if(id===geracao)interromper=null; imagem.close();}
  }
  function cancelar() {
    geracao++;
    if(interromper){interromper(Error('Leitura cancelada.'));interromper=null;}
    const antigo = worker; worker = null; inicializando=null;
    if (antigo) antigo.terminate().catch(() => {});
  }
  window.addEventListener('pagehide', cancelar);
  return {reconhecer, cancelar};
})();
