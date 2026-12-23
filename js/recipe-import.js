// Lit une recette collée en texte libre : nom, portions, durée, ingrédients et étapes.
// Rien n'est enregistré ici : le résultat remplit le formulaire, que l'utilisateur vérifie.
import { norm } from './food.js';

// Mots ou expressions des recettes → aliment de base
const ALIASES = {
  'huile d olive': 'huile_olive', huile: 'huile', 'huile de tournesol': 'huile', 'herbes de provence': 'herbes', thym: 'herbes', basilic: 'herbes', origan: 'herbes', romarin: 'herbes', laurier: null,
  'pomme de terre': 'pdt', patate: 'pdt', 'patate douce': 'patate_douce', 'tomate cerise': 'tomates_cerises', 'tomate concassee': 'tomates_concassees', 'tomate pelee': 'tomates_concassees', 'concentre de tomate': 'concentre', 'coulis de tomate': 'coulis', 'sauce tomate': 'coulis', passata: 'coulis', tomate: 'tomate',
  'creme fraiche': 'creme_epaisse', creme: 'creme', 'lait de coco': 'lait_coco', lait: 'lait',
  'blanc de poulet': 'poulet', poulet: 'poulet', 'cuisse de poulet': 'poulet_cuisse', 'viande hachee': 'boeuf5', 'boeuf hache': 'boeuf5', 'steak hache': 'boeuf15', 'escalope de dinde': 'dinde',
  'gruyere': 'emmental', 'fromage rape': 'emmental', mozzarella: 'mozza', 'fromage de chevre': 'chevre',
  'champignon': 'champignons', epinard: 'epinards', 'haricot vert': 'haricots_verts', 'petit pois': 'petits_pois', 'haricot rouge': 'haricots_rouges', 'haricot blanc': 'haricots_blancs', 'pois chiche': 'pois_chiches', 'lentille corail': 'lentilles_corail', lentille: 'lentilles_vertes',
  'bouillon': 'bouillon', 'cube de bouillon': 'bouillon', 'fecule': 'maizena', maizena: 'maizena', 'vinaigre balsamique': 'vinaigre', 'soja': 'sauce_soja', 'sauce soja': 'sauce_soja',
  'spaghetti': 'pates', 'tagliatelle': 'pates', 'penne': 'pates', 'pate feuilletee': null, 'pate brisee': null, 'pate a pizza': 'pate_pizza', 'sucre glace': 'sucre', 'sucre vanille': 'sucre', 'gousse d ail': 'ail', 'piment': null, 'eau': null, 'sel': null, 'poivre': null,
};
// Poids moyen d'une pièce, pour « 2 pommes de terre » quand l'aliment se compte en grammes
const PIECE = { pdt: 150, patate_douce: 300, tomates_cerises: 15, champignons: 20, poulet: 150, dinde: 130, saumon: 130, cabillaud: 130, colin: 130, poulet_cuisse: 150, chou_fleur: 800, butternut: 1000, mozza: 125, boeuf15: 100, boeuf5: 100 };
const UNITS = [
  [/^(kg|kilos?|kilogrammes?)\b/, 'g', 1000], [/^(g|gr|grammes?)\b/, 'g', 1], [/^(ml|millilitres?)\b/, 'ml', 1], [/^(cl|centilitres?)\b/, 'ml', 10], [/^(l|litres?)\b/, 'ml', 1000],
  [/^(c\.? ?a ?s\.?|cas|cs|cuill?[eè]re?s? a soupe|c\.? a soupe)(?![a-z])/, 'g', 15], [/^(c\.? ?a ?c\.?|cac|cc|cuill?[eè]re?s? a cafe|c\.? a cafe)(?![a-z])/, 'g', 5],
  [/^pincees?\b/, 'g', 0.5], [/^(gousses?|cubes?|bouquets?|sachets?|tranches?|boites?|briques?|pots?|brins?|feuilles?|branches?)\b/, 'pc', 1],
];

const singular = (s) => s.split(' ').map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).join(' ');
const clean = (s) => singular(norm(s).replace(/[’']/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim());
const hasWords = (text, key) => ` ${text} `.includes(` ${key} `);

function findFood(label, foods) {
  const t = clean(label);
  if (!t) return undefined;
  const keys = [];
  for (const [k, id] of Object.entries(ALIASES)) keys.push([singular(k), id]);
  for (const f of foods) keys.push([clean(f.name), f.id]);
  // l'expression la plus longue gagne (« patate douce » avant « patate »)
  const hit = keys.filter(([k]) => k && hasWords(t, k)).sort((a, b) => b[0].length - a[0].length)[0];
  return hit ? hit[1] : undefined;
}

const FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
function readQty(s) {
  const m = s.match(/^(\d+)\s*\/\s*(\d+)|^(\d+(?:[.,]\d+)?)\s*([½¼¾⅓⅔])?|^([½¼¾⅓⅔])|^(une?|deux|trois|quatre)\b/i);
  if (!m) return { qty: null, rest: s };
  const words = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4 };
  const qty = m[1] ? m[1] / m[2] : m[3] ? Number(m[3].replace(',', '.')) + (FRAC[m[4]] || 0) : m[5] ? FRAC[m[5]] : words[m[6].toLowerCase()];
  return { qty, rest: s.slice(m[0].length).trim() };
}

// Une ligne d'ingrédient → [id, quantité] ; null si à ignorer (sel, eau…) ; undefined si non reconnu.
export function parseLine(line, foods) {
  let { qty, rest } = readQty(line);
  let unit = null, factor = 1;
  const n = norm(rest);
  for (const [re, u, f] of UNITS) {
    const m = n.match(re);
    if (m && qty != null) { unit = u; factor = f; rest = rest.slice(m[0].length).trim(); break; }
  }
  // « Courgettes : 2 » ou « Farine 200 g »
  if (qty == null) {
    const tail = rest.match(/^(.*?)[\s:]+(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)?\.?$/i);
    if (tail) return parseLine(`${tail[2]} ${tail[3] || ''} ${tail[1]}`.replace(/\s+/g, ' '), foods);
  }
  const id = findFood(rest.replace(/^(de |d['’]|du |des )/i, ''), foods);
  if (!id) return id;
  const food = foods.find((f) => f.id === id);
  if (!food) return undefined;
  if (qty == null) return [id, food.unit === 'pc' ? 1 : /huile|herbes|cumin|curry|paprika/.test(id) ? 5 : 100];
  const amount = qty * factor;
  let q;
  if (food.unit === 'pc') q = unit === 'g' || unit === 'ml' ? amount / (food.pw || 100) : amount;
  else if (unit === 'g' || unit === 'ml') q = amount;
  else if (/^(herbes|cumin|curry|paprika|ail_poudre|tikka)$/.test(id)) q = amount * 2; // « 1 brin de thym » : 2 g, pas 100
  else {
    const c = norm(line).match(/\b(tranche|boite|brique|pot|brin|feuille|branche)s?\b/);
    q = amount * ((c && { tranche: 40, boite: 250, brique: 200, pot: 125, brin: 2, feuille: 2, branche: 5 }[c[1]]) || PIECE[id] || 100);
  }
  return [id, Math.round(q * 100) / 100];
}

const ING_HEAD = /^(les )?ingr[eé]dients?\b/i;
const STEP_HEAD = /^(la )?(pr[eé]paration( de la recette)?|[eé]tapes?|instructions?|r[eé]alisation|recette)\s*:?$/i;

export function parseRecipe(text, foods) {
  const out = { name: '', serves: null, time: null, ing: [], steps: [], missed: [] };
  const lines = String(text).slice(0, 8000).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let part = null;
  const add = (l) => {
    const x = parseLine(l, foods);
    if (x === undefined) out.missed.push(l.slice(0, 80));
    else if (x) {
      const same = out.ing.find((i) => i[0] === x[0]);
      if (same) same[1] += x[1];
      else out.ing.push(x);
    }
  };
  for (const raw of lines) {
    const l = raw.replace(/^[\s•·\-–*▢□✓]+/, '').trim();
    const serves = l.match(/(\d+)\s*(personnes?|portions?|parts?)\b/i);
    if (serves && l.length < 40) { out.serves = Math.min(20, Number(serves[1])); continue; }
    if (ING_HEAD.test(l)) { part = 'ing'; continue; }
    if (STEP_HEAD.test(l)) { part = 'steps'; continue; }
    if (/^((temps )?(total|de pr[eé]paration|de cuisson)|pr[eé]paration|cuisson|repos)\s*:?\s*\d/i.test(l)) {
      const h = l.match(/(\d+)\s*h/i), m = l.match(/(\d+)\s*(min|mn)/i) || l.match(/h\s*(\d+)/i);
      const t = (h ? h[1] * 60 : 0) + (m ? Number(m[1]) : 0);
      if (t) out.time = /total/i.test(l) ? t : (out.time || 0) + t;
      continue;
    }
    const isStep = part === 'steps' || (part !== 'ing' && (/^([eé]tape \d|\d+[.)]\s)/i.test(l) || (l.length > 60 && /[a-zà-ÿ]{3,}.*\s.*\s.*\s/i.test(l))));
    if (isStep) {
      const t = l.replace(/^([eé]tape \d+\s*:?|\d+[.)])\s*/i, '');
      if (!t) continue;
      const m = t.match(/(\d+)\s*min/i);
      out.steps.push(m ? { t: t.slice(0, 600), s: Number(m[1]) * 60 } : { t: t.slice(0, 600) });
    } else if (part === 'ing') add(l);
    else if (!out.name && !readQty(l).qty) out.name = l.slice(0, 80);
    else if (readQty(l).qty != null) add(l);
  }
  out.ing = out.ing.slice(0, 40);
  out.steps = out.steps.slice(0, 40);
  return out;
}
