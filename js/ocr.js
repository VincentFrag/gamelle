// Lecture du texte d'une capture d'écran, entièrement sur l'appareil (Tesseract, fichiers dans vendor/ocr/).
// Rien n'est envoyé sur internet. Chargé seulement quand on importe une image.
const DIR = new URL('../vendor/ocr', import.meta.url).href;

// Niveaux de gris, texte sombre sur fond clair, et agrandissement des petites images
async function prepare(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(3, Math.max(1, 1600 / bmp.width), Math.sqrt(12e6 / (bmp.width * bmp.height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const img = g.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] = (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 10;
  const dark = sum / (d.length / 4) < 110; // capture en mode sombre
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = dark ? 255 - d[i] : d[i];
  g.putImageData(img, 0, 0);
  return canvas;
}

export async function readImages(files, onProgress = () => {}) {
  const { default: Tesseract } = await import(`${DIR}/tesseract.esm.min.js`);
  let n = 0;
  const worker = await Tesseract.createWorker('fra', 1, {
    workerPath: `${DIR}/worker.min.js`, corePath: DIR, langPath: DIR, workerBlobURL: false,
    logger: (m) => { if (m.status === 'recognizing text') onProgress((n + m.progress) / files.length); },
  });
  try {
    const texts = [];
    for (; n < files.length; n++) texts.push((await worker.recognize(await prepare(files[n]))).data.text);
    return tidy(texts.join('\n'));
  } finally {
    await worker.terminate();
  }
}

// Répare ce que la lecture abîme : puces lues comme des lettres, phrases coupées en fin de ligne.
export function tidy(text) {
  const out = [];
  for (const raw of text.split('\n')) {
    const l = raw.trim()
      .replace(/^(?:[«»°©®¢€*•·▪■□●○\-–—|]+|[eo](?=\s+\d))\s*/, '')
      .replace(/^[lI](?=\s?(?:g|kg|ml|cl|gousses?|oignons?|c\.))/, '1')
      .replace(/^[ÀA] (?=[a-zœéè]+s\b)/, '4 '); // « • 4 courgettes » lu « À courgettes »
    if (!l || !/[a-zà-ÿ0-9]/i.test(l)) continue;
    const prev = out[out.length - 1];
    if (prev && prev.length > 45 && !/[.!?:]$/.test(prev) && (/^([a-zà-ÿ(]|\d+ ?(min|sec))/.test(l) || /,$/.test(prev))) out[out.length - 1] = `${prev} ${l}`;
    else out.push(l);
  }
  return out.join('\n');
}
