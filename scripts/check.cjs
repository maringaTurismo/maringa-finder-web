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
  if (!fs.existsSync(path.join(root,'docs',match[1]))) throw Error('Arquivo ausente: '+match[1]);
}
console.log('Scripts válidos, arquivos presentes e execução independente da extensão.');
