# Reconhecimento local de imagens

Distribuições oficiais copiadas sem alteração de bytes:

| Componente | Versão | Origem | Licença |
| --- | --- | --- | --- |
| Tesseract.js | 7.0.0 | https://github.com/naptha/tesseract.js / pacote npm `tesseract.js` | Apache-2.0 |
| Tesseract.js-core | 7.0.0 | https://github.com/naptha/tesseract.js-core / pacote npm `tesseract.js-core` | Apache-2.0 |
| Modelo inglês inteiro | 1.0.0 do pacote de dados | https://github.com/naptha/tessdata / `@tesseract.js-data/eng`, `4.0.0_best_int/eng.traineddata.gz` | Apache-2.0 do modelo e repositório de dados |

A metadata do pacote de empacotamento `@tesseract.js-data/eng` declara MIT; somente o modelo treinado é distribuído aqui, com a licença Apache-2.0 do repositório de origem em `LICENSE-TESSDATA.txt`. Os avisos distribuídos com os bundles foram preservados, assim como licenças das dependências indicadas nos arquivos `LICENSE-*`.

Usamos exclusivamente OEM 1 (LSTM), com as três variantes oficiais disponíveis: sem SIMD, SIMD e relaxed SIMD. Os arquivos `*.wasm.js` já contêm o binário WebAssembly incorporado; não exigem baixar um `.wasm` separado. A variante compatível é escolhida pela biblioteca.

`npm ci` e `npm run vendor:ocr` reproduzem as cópias a partir das versões fixadas no lockfile. `npm run check` confere os tamanhos e SHA-256 em `manifest.json`. Os arquivos de licença e este texto são versionados com o projeto.

Os arquivos são servidos pelo próprio site. Não há CDN externa, API de OCR, chave, telemetria ou envio de imagens. O modelo é carregado sob demanda; o cache persistente da biblioteca está desativado. A imagem, o texto reconhecido e o formulário ficam na memória da aba. O cache HTTP dos arquivos estáticos é administrado pelo navegador.
