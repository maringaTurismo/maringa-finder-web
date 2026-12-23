// Executar após npm ci. Copia distribuições oficiais, sem modificar seus bytes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),dest=path.join(root,'docs/vendor/ocr');
function copiar(pacote,arquivo,saida){
  const origem=path.join(root,'node_modules',pacote,arquivo),alvo=path.join(dest,saida);
  fs.mkdirSync(path.dirname(alvo),{recursive:true});fs.copyFileSync(origem,alvo);
}
for(const nome of ['tesseract.min.js','worker.min.js','tesseract.min.js.LICENSE.txt','worker.min.js.LICENSE.txt'])copiar('tesseract.js','dist/'+nome,nome);
for(const tipo of ['lstm','simd-lstm','relaxedsimd-lstm']){
  const nome=`tesseract-core-${tipo}.wasm.js`;copiar('tesseract.js-core',nome,'core/'+nome);
}
copiar('@tesseract.js-data/eng','4.0.0_best_int/eng.traineddata.gz','lang/eng.traineddata.gz');
copiar('tesseract.js','LICENSE.md','LICENSE-TESSERACT-JS.txt');copiar('tesseract.js-core','LICENSE','LICENSE-CORE.txt');
copiar('tesseract.js-core','LICENSE','core/LICENSE.txt');
fs.copyFileSync(path.join(dest,'LICENSE-TESSDATA.txt'),path.join(dest,'lang/LICENSE.txt'));
for(const nome of ['regenerator-runtime','wasm-feature-detect','zlibjs'])copiar(nome,'LICENSE',`LICENSE-${nome}.txt`);
// LICENSE-TESSDATA.txt e README.md são mantidos no repositório, com a origem do modelo.
const manifesto={};
function visitar(pasta){for(const nome of fs.readdirSync(pasta).sort()){
  const p=path.join(pasta,nome);if(fs.statSync(p).isDirectory())visitar(p);
  else if(nome!=='manifest.json'){const dados=fs.readFileSync(p);manifesto[path.relative(dest,p).split(path.sep).join('/')]={bytes:dados.length,sha256:crypto.createHash('sha256').update(dados).digest('hex')};}
}}
visitar(dest);fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifesto,null,2)+'\n');
console.log('OCR local preparado: '+Object.keys(manifesto).length+' arquivos.');
