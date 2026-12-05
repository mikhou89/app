// Copies Tesseract.js worker, WASM cores and French language data into public/ so OCR runs fully on-device (no CDN).
import fs from 'node:fs';
import zlib from 'node:zlib';
const out = 'public/tesseract';
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync('node_modules/tesseract.js/dist/worker.min.js', `${out}/worker.min.js`);
for (const f of ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'])
  fs.copyFileSync(`node_modules/tesseract.js-core/${f}`, `${out}/${f}`);
fs.writeFileSync(`${out}/fra.traineddata`, zlib.gunzipSync(fs.readFileSync('node_modules/@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz')));
if (fs.existsSync(`${out}/fra.traineddata.gz`)) fs.unlinkSync(`${out}/fra.traineddata.gz`);
console.log('ocr assets copied');
