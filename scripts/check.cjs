const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
for (const filename of fs.readdirSync(path.join(root,'docs')).filter(n=>n.endsWith('.js'))) {
  const file = path.join(root,'docs',filename);
  execFileSync(process.execPath, ['--check',file]);
  const source = fs.readFileSync(file,'utf8');
  if (/\bchrome\s*\.|chrome-extension:|\b(?:localStorage|sessionStorage|indexedDB)\b/.test(source)) throw Error(`Dependência de extensão/armazenamento em ${filename}`);
}
const html = fs.readFileSync(path.join(root,'docs/index.html'),'utf8');
for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  if (/^(?:https?:|data:)/.test(match[1])) continue;
  if (!fs.existsSync(path.join(root,'docs',match[1].split(/[?#]/)[0]))) throw Error('Arquivo ausente: '+match[1]);
}
console.log('Scripts válidos, arquivos presentes e execução independente da extensão.');
const crypto=require('node:crypto'),vendor=path.join(root,'docs/vendor/ocr');
const manifest=JSON.parse(fs.readFileSync(path.join(vendor,'manifest.json'),'utf8'));
for(const [nome,esperado] of Object.entries(manifest)){
  const dados=fs.readFileSync(path.join(vendor,nome));
  if(dados.length!==esperado.bytes||crypto.createHash('sha256').update(dados).digest('hex')!==esperado.sha256)throw Error('Arquivo OCR divergente: '+nome);
}
for(const nome of ['tesseract.min.js','worker.min.js','lang/eng.traineddata.gz',...['lstm','simd-lstm','relaxedsimd-lstm'].map(t=>'core/tesseract-core-'+t+'.wasm.js')])
  if(!manifest[nome])throw Error('Distribuição OCR incompleta: '+nome);
console.log('Distribuições OCR conferidas com o manifesto de arquivos.');
