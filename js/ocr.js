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
    let title = '';
    for (; n < files.length; n++) {
      const { data } = await worker.recognize(await prepare(files[n]));
      const page = layout(data.lines || []);
      title ||= page.title;
      texts.push(page.text || data.text);
    }
    const text = tidy(texts.join('\n'));
    return title ? `Titre : ${title}\n${text}` : text;
  } finally {
    await worker.terminate();
  }
}

// ---------- Mise en page ----------
// La lecture donne des lignes sur toute la largeur : avec deux colonnes ou une grille de vignettes,
// les ingrédients se mélangent. On repère les colonnes par les espaces vides et on lit l'une après l'autre.
const QTY = /^[\d½¼¾⅓⅔.,/ ]+ ?(kg|g|gr|ml|cl|l|c\.? ?[àa] ?(soupe|caf[ée]|[sc]\.?)|cuill\S* [àa] \S+|pinc\S*|gousses?|sachets?)?\.?$/i;
const HEAD = /^(ingr[ée]dients|pr[ée]paration|[ée]tapes?\b|instructions|ustensiles)/i;
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] || 0;
const join = (words) => ({
  text: words.map((w) => w.text).join(' '),
  x0: words[0].bbox.x0, x1: words[words.length - 1].bbox.x1,
  y0: Math.min(...words.map((w) => w.bbox.y0)), y1: Math.max(...words.map((w) => w.bbox.y1)),
  h: median(words.map((w) => w.bbox.y1 - w.bbox.y0)),
});

function segments(lines) {
  const out = [];
  for (const line of lines) {
    // le bruit des photos (mots très peu sûrs, sans chiffre) est écarté
    const words = (line.words || []).filter((w) => w.text.trim() && (w.confidence > 35 || /\d|^(k?g|[mc]?l)$/i.test(w.text)));
    const h = median(words.map((w) => w.bbox.y1 - w.bbox.y0));
    let cur = [];
    for (const w of words) {
      if (cur.length && w.bbox.x0 - cur[cur.length - 1].bbox.x1 > Math.max(24, h * 1.7)) { out.push(join(cur)); cur = []; }
      cur.push(w);
    }
    if (cur.length) out.push(join(cur));
  }
  return out;
}

function rows(segs) {
  const out = [];
  for (const g of [...segs].sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1)) {
    const row = out[out.length - 1];
    const mid = (g.y0 + g.y1) / 2;
    if (row && mid > row.y0 && mid < row.y1) row.segs.push(g);
    else out.push({ y0: g.y0, y1: g.y1, segs: [g] });
  }
  for (const r of out) r.segs.sort((a, b) => a.x0 - b.x0);
  return out;
}

// Position x d'un couloir vide qui sépare deux colonnes, ou null
function gutter(segs, min) {
  const sorted = [...segs].sort((a, b) => a.x0 - b.x0);
  let end = sorted[0]?.x1, best = null;
  for (const g of sorted.slice(1)) {
    if (g.x0 - end >= min && (!best || g.x0 - end > best.w)) best = { x: (g.x0 + end) / 2, w: g.x0 - end };
    end = Math.max(end, g.x1);
  }
  return best && best.x;
}

function read(segs, em) {
  const rr = rows(segs);
  const out = [];
  const isHead = (r) => r.segs.length === 1 && HEAD.test(r.segs[0].text);
  for (let i = 0; i < rr.length;) {
    // le plus long bloc de lignes qui partage un même couloir
    let j = i, run = [], cut = null;
    while (j < rr.length && !(j > i && isHead(rr[j]))) {
      const next = [...run, ...rr[j].segs];
      const x = gutter(next, em * 1.3);
      if (x == null && gutter(run, em * 1.3) != null) break;
      run = next; cut = x; j++;
    }
    if (cut != null) {
      const left = run.filter((g) => g.x0 < cut), right = run.filter((g) => g.x0 >= cut);
      // une colonne qui n'a que des quantités : c'est un tableau, on le lit ligne par ligne
      const onlyQty = (side) => side.filter((g) => QTY.test(g.text)).length > side.length * 0.75;
      if (left.length >= 3 && right.length >= 3 && !onlyQty(left) && !onlyQty(right)) {
        out.push(...read(left, em), ...read(right, em));
        i = j;
        continue;
      }
    }
    out.push(rr[i].segs.map((g) => g.text).join(' '));
    i++;
  }
  return out;
}

export function layout(lines) {
  let segs = segments(lines);
  if (!segs.length) return { title: '', text: '' };
  const em = median(segs.map((g) => g.h));
  // Le titre : les plus gros caractères du haut de la page
  const big = segs.filter((g) => g.h > em * 1.35 && /[a-zà-ÿ]{3}/i.test(g.text) && !HEAD.test(g.text) && g.y0 < segs[0].y0 + em * 30);
  let title = '';
  if (big.length) {
    const top = big.reduce((a, b) => (b.h > a.h * 1.1 ? b : a));
    const same = big.filter((g) => Math.abs(g.h - top.h) < top.h * 0.25 && Math.abs(g.y0 - top.y0) < top.h * 3);
    title = same.map((g) => g.text).join(' ').replace(/^[^A-Za-zÀ-ÿŒœ]+/, '').slice(0, 80);
    segs = segs.filter((g) => !same.includes(g));
  }
  return { title, text: read(segs, em).join('\n') };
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
    // « champignons de / Paris » : le nom continue à la ligne
    if (prev && prev.length < 45 && /(^| )(de|à|au|aux)$/i.test(prev) && !/^\d/.test(l)) out[out.length - 1] = `${prev} ${l}`;
    else if (prev && prev.length > 45 && !/[.!?:]$/.test(prev) && (/^([a-zà-ÿ(]|\d+ ?(min|sec))/.test(l) || /,$/.test(prev))) out[out.length - 1] = `${prev} ${l}`;
    else out.push(l);
  }
  return out.join('\n');
}
