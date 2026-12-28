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
  'bouillon': 'bouillon', 'cube de bouillon': 'bouillon', 'fond de legume': 'bouillon', 'fond de volaille': 'bouillon', 'fecule': 'maizena', maizena: 'maizena', 'vinaigre balsamique': 'vinaigre', 'soja': 'sauce_soja', 'sauce soja': 'sauce_soja',
  'spaghetti': 'pates', 'tagliatelle': 'pates', 'penne': 'pates', 'pate feuilletee': null, 'pate brisee': null, 'pate a pizza': 'pate_pizza', 'sucre glace': 'sucre', 'sucre vanille': 'sucre', sucre: 'sucre', beurre: 'beurre', persil: 'persil', coriandre: 'coriandre', jambon: 'jambon',
  'gite de boeuf': 'boeuf_braiser', paleron: 'boeuf_braiser', macreuse: 'boeuf_braiser', 'boeuf a braiser': 'boeuf_braiser', 'boeuf a bourguignon': 'boeuf_braiser', 'boeuf bourguignon': 'boeuf_braiser', 'joue de boeuf': 'boeuf_braiser', 'vin rouge': 'vin_rouge', 'vin blanc': 'vin_blanc', 'bouquet garni': 'herbes', garni: 'herbes', 'bouillon de boeuf': 'bouillon', 'gros sel': null, grossel: null,
  curry: 'curry', vinaigre: 'vinaigre', cacao: 'cacao', levure: 'levure', compote: 'compote', chocolat: 'chocolat_patissier', yaourt: 'yaourt', saumon: 'saumon', cabillaud: 'cabillaud', colin: 'colin', crevette: 'crevettes', mais: 'mais', thon: 'thon', sardine: 'sardines', pain: 'pain_complet', 'pain de mie': 'pain_mie', courge: 'butternut', potiron: 'butternut', potimarron: 'butternut', echalote: 'oignon', boeuf: 'boeuf_braiser', porc: 'porc', 'creme liquide': 'creme', semoule: 'semoule', quinoa: 'quinoa', 'riz arborio': 'riz_risotto', muscade: null, 'gousse d ail': 'ail', 'piment': null, 'eau': null, 'sel': null, 'poivre': null,
};
// Poids moyen d'une pièce, pour « 2 pommes de terre » quand l'aliment se compte en grammes
const PIECE = { pdt: 150, patate_douce: 300, tomates_cerises: 15, champignons: 20, poulet: 150, dinde: 130, saumon: 130, cabillaud: 130, colin: 130, poulet_cuisse: 150, chou_fleur: 800, butternut: 1000, mozza: 125, boeuf15: 100, boeuf5: 100 };
const UNITS = [
  [/^bouteilles?\b/, 'ml', 750], [/^(kg|kilos?|kilogrammes?)\b/, 'g', 1000], [/^(g|gr|grammes?)\b/, 'g', 1], [/^(ml|millilitres?)\b/, 'ml', 1], [/^(cl|centilitres?)\b/, 'ml', 10], [/^(l|litres?)\b/, 'ml', 1000],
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
  line = line.replace(/\(s\)/gi, 's')
    .replace(/^(\d+) ?0(?=ignon|ignons|euf|eufs|range)/i, '$1 o')
    // mots collés par la lecture d'image : « 2oignons », « 125gdelardons »
    .replace(/^(\d+)(kg|g|ml|cl)(de|d['’])\s*/i, '$1 $2 $3 ').replace(/^(\d+)(?=(?!(?:kg|g|gr|ml|cl|l|c|e|er)(?![a-zà-ÿ]))[a-zà-ÿœ]{3,})/i, '$1 ');
  // « Pommes de terre : 1,5 kg » → « 1,5 kg Pommes de terre »
  const colon = line.match(/^([^:\d]+?)\s*:\s*([\d½¼¾⅓⅔].*)$/);
  if (colon) line = `${colon[2]} ${colon[1]}`;
  let { qty, rest } = readQty(line);
  let unit = null, factor = 1;
  const n = norm(rest);
  for (const [re, u, f] of UNITS) {
    const m = n.match(re);
    if (m && qty != null) { unit = u; factor = f; rest = rest.slice(m[0].length).trim(); break; }
  }
  // « Courgettes : 2 » ou « Farine 200 g »
  if (qty == null) {
    const tail = rest.match(/^(.*?)[\s:]+(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l|c\.? ?[àa] ?(?:soupe|caf[ée]|[sc]\.?)|cuill\S* [àa] (?:soupe|caf[ée]))?\.?$/i);
    if (tail) return parseLine(`${tail[2]} ${tail[3] || ''} ${tail[1]}`.replace(/\s+/g, ' '), foods);
  }
  const id = findFood(rest.replace(/^(de |d['’]|du |des )/i, ''), foods);
  if (!id) return id;
  const food = foods.find((f) => f.id === id);
  if (!food) return undefined;
  if (qty == null) return [id, food.unit === 'pc' ? 1 : /huile|herbes|cumin|curry|paprika/.test(id) ? 5 : 100];
  const amount = qty * factor;
  let q;
  // du bouillon déjà liquide : 1 cube pour 50 cl
  if (id === 'bouillon' && unit === 'ml') q = amount / 500;
  else if (food.unit === 'pc') q = unit === 'g' || unit === 'ml' ? amount / (food.pw || 100) : amount;
  else if (unit === 'g' || unit === 'ml') q = amount;
  else if (/^(herbes|cumin|curry|paprika|ail_poudre|tikka)$/.test(id)) q = amount * 2; // « 1 brin de thym » : 2 g, pas 100
  else {
    const c = norm(line).match(/\b(tranche|boite|brique|pot|brin|feuille|branche)s?\b/);
    q = amount * ((c && { tranche: 40, boite: 250, brique: 200, pot: 125, brin: 2, feuille: 2, branche: 5 }[c[1]]) || PIECE[id] || 100);
  }
  // oignons grelots : beaucoup plus petits qu'un oignon
  if (id === 'oignon' && /grelot|petits? oignons?/i.test(line)) q *= 0.15;
  return [id, Math.round(q * 100) / 100];
}

const ING_HEAD = /^(les )?ingr[eé]dients?\b/i;
const SKIP_HEAD = /^(les )?(ustensiles?|mat[eé]riel)\s*:?$/i;
// Bruit des pages de recettes : notes, boutons, difficulté, prix
const JUNK = /^([-+*]|pour (la |le |les |l['’])?[a-zà-ÿ ]{3,25}\s*:|\d+([.,]\d+)?\s*\/\s*5.*|\d+ (avis|commentaires?|notes?)|(tr[eè]s )?(facile|moyen|difficile)|(tr[eè]s )?bon march[eé]|co[uû]t .*|[eé]tape \d+|\d+\s*h(\s*\d+)?|\d+\s*(min|mn)|imprimer|partager|enregistrer|ajouter.*(liste|courses|panier).*)$/i;
// Une quantité seule sur sa ligne (« 350g », « 6 cuillère(s) à soupe ») appartient à la ligne suivante
const QTY_ONLY = /^(\d+([.,]\d+)?|\d+\s*\/\s*\d+|[½¼¾⅓⅔])\s*(kg|g|gr|ml|cl|l|litres?|grammes?|(cuill?[eè]res?|c\.?) ?(à|a) ?(soupe|caf[eé]|[sc]\.?)|c[àa]s|c[àa]c|pinc[eé]es?|gousses?|brins?|bo[iî]tes?|sachets?|tranches?|bouquets?|branches?|feuilles?)?\.?$/i;
const STEP_HEAD = /^(la )?(pr[eé]paration( de la recette)?|[eé]tapes?|instructions?|r[eé]alisation|recette)\s*:?$/i;

// Quand la liste d'ingrédients manque, on relève les quantités écrites dans les étapes
// (« ajouter 300 grammes de tomates, 1 cuillère à soupe d'huile… »). Seuls les aliments reconnus sont gardés.
const IN_STEP = /(\d+(?:[.,]\d+)?|½|\bune?\b)\s*((?:kg|g|grammes?|ml|cl|cuill?[eè]res? à (?:soupe|café)|c\. à [sc]\.|pincées?|gousses?|cubes?|bo[iî]tes?|sachets?|tranches?|briques?|pots?|brins?|branches?|feuilles?)(?![a-zà-ÿ]))?\s*(?:de |d['’]\s*)?([a-zà-ÿœ][a-zà-ÿœ'’ -]{2,40})/gi;
const VERBS = 'Mettre|Ajouter|Cuire|Servir|Mélanger|Verser|Couper|Éplucher|Laver|Préchauffer|Faire|Mixer|Racler|Réserver|Transvaser|Laisser|Rincer|Égoutter|Saler|Poivrer|Enfourner|Disposer|Étaler|Incorporer|Placer|Insérer|Peler|Hacher|Émincer|Porter|Chauffer|Dans';
const BEFORE_VERB = new RegExp(`^(?:\\S{1,3}\\s+){1,3}(?=(?:${VERBS})(?![a-zà-ÿ]))`);

/** Retire les pastilles et symboles mal lus d'une étape (« En Mettre », « @& Servir », « 100°C/Q/£é »). */
export function cleanStep(line) {
  let t = line.replace(/^([eé]tape \d+\s*:?|\d+[.)])\s*/i, '')
    .replace(BEFORE_VERB, '')
    .replace(/^(?:[^A-Za-zÀ-ÿ0-9\s]+|ci|CS|CD)\s+/, '')
    .replace(/\b(sec|min)\s*[il|]\s*vitesse/g, '$1/vitesse').replace(/\bGivitesse/g, 'vitesse')
    // symboles du Thermomix (flèche = sens inverse, cuillère = vitesse douce)
    .replace(/°C\s*\/\s*[QGO]\s*\/?\s*i?vitesse/g, '°C/sens inverse/vitesse')
    .replace(/°C\s*\/\s*[QGO]\s*\/\s*[^\s.,;]{1,3}(?=[\s.,;]|$)/g, '°C/sens inverse (vitesse à vérifier)')
    .replace(/\s+\./g, '.').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function ingredientsFromSteps(steps, foods) {
  const out = [];
  for (const st of steps) {
    for (const m of st.t.matchAll(IN_STEP)) {
      // le nom s'arrête à « coupés », « dans », « et »…
      const name = m[3].split(/\s+(?:coup\S*|dans|en|et|puis|à ajuster|pendant|sur|avec|[eé]minc\S*|hach\S*|r[aâ]p\S*)(?![a-zà-ÿ])/i)[0];
      if (/^(min|sec|heure|degr|vitesse|minute|seconde|fois|peu)/i.test(name)) continue;
      const x = parseLine(`${/^une?$/i.test(m[1]) ? 1 : m[1]} ${m[2] || ''} ${name}`.replace(/\s+/g, ' '), foods);
      if (!x) continue;
      const same = out.find((i) => i[0] === x[0]);
      if (same) same[1] = Math.round((same[1] + x[1]) * 100) / 100;
      else out.push(x);
    }
  }
  return out;
}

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
  let total = false;
  const bare = lines.map((l) => l.replace(/^[\s•·\-–*▢□✓]+(?=\S)/, '').trim());
  for (let i = 0; i < bare.length; i++) {
    let l = bare[i];
    if (part !== 'steps' && QTY_ONLY.test(l.replace(/\(s\)/gi, 's')) && bare[i + 1] && !JUNK.test(bare[i + 1]) && !/^\d/.test(bare[i + 1])) l = `${l} ${bare[++i]}`;
    const serves = l.match(/(\d+)\s*(personnes?|pers\.?|portions?|parts?)(?![a-z])/i) || l.match(/^(?:ingr[eé]dients )?pour (\d+)\s*:?$/i);
    const title = l.match(/^Titre : (.+)/);
    if (title) { out.name = title[1].slice(0, 80); continue; }
    // « Ingrédients pour 2 : 150 g de lentilles, 1 carotte, … »
    const inline = l.match(/^((?:les )?ingr[eé]dients\b[^:]{0,30}):(.+,.+)$/i);
    if (inline) {
      const n = inline[1].match(/pour (\d+)/i);
      if (n) out.serves = Math.min(20, Number(n[1]));
      for (const x of inline[2].replace(/\.\s*$/, '').split(/,(?!\d)| et (?=\d)/)) add(x.trim());
      continue;
    }
    if (ING_HEAD.test(l)) { part = 'ing'; if (serves) out.serves = Math.min(20, Number(serves[1])); continue; }
    if (serves && l.length < 40) { out.serves = Math.min(20, Number(serves[1])); if (part !== 'steps') part = part || 'ing'; continue; }
    if (SKIP_HEAD.test(l)) { part = 'skip'; continue; }
    if (STEP_HEAD.test(l)) { part = 'steps'; continue; }
    // « Préparation : cuisez les lentilles… »
    const lead = l.match(/^(?:pr[eé]paration|[eé]tapes?|instructions)\s*:\s*(\D.{20,})$/i);
    if (lead) { part = 'steps'; l = lead[1]; }
    const timed = l.match(/^((temps )?(total|de pr[eé]paration|de cuisson)|pr[eé]paration|cuisson|repos)\s*:?\s*(\d.*)?$/i);
    if (timed) {
      const v = timed[4] || bare[i + 1] || '';
      const h = v.match(/^(\d+)\s*h\s*(\d+)?/i), m = v.match(/^(\d+)\s*(min|mn)/i);
      const t = h ? h[1] * 60 + Number(h[2] || 0) : m ? Number(m[1]) : 0;
      if (t) {
        if (!timed[4]) i++;
        if (/total/i.test(l)) { out.time = t; total = true; } else if (!total) out.time = (out.time || 0) + t;
      }
      continue;
    }
    if (JUNK.test(l)) continue;
    const isStep = part === 'steps' || (part !== 'ing' && part !== 'skip' && (/^\d+[.)]\s/.test(l) || (l.length > 60 && /\s.*\s.*\s/.test(l))));
    if (isStep) {
      // numéros d'étape en pastille mal lus (« ci », « = », « CS », « @ », « 2 »)
      let t = cleanStep(l);
      if (!t) continue;
      // « Cuire 22 min… » détaché de sa phrase par la mise en page : on le recolle
      const prev = out.steps[out.steps.length - 1];
      if (prev && !prev.s && t.length < 60 && /^Cuire \d/.test(t)) t = `${out.steps.pop().t} ${t}`;
      const m = t.match(/(\d+)\s*min/i);
      out.steps.push(m ? { t: t.slice(0, 600), s: Number(m[1]) * 60 } : { t: t.slice(0, 600) });
    } else if (part === 'skip') continue;
    else if (part === 'ing') add(l);
    // une phrase (« Égouttez-les. ») n'est pas un titre
    else if (!part && (/[.!]$/.test(l) || /^[A-ZÀÉ][a-zà-ÿ]+ez(?![a-zà-ÿ])/.test(l))) out.steps.push({ t: cleanStep(l).slice(0, 600) });
    else if (!out.name && !readQty(l).qty) out.name = l.slice(0, 80);
    else if (readQty(l).qty != null) add(l);
  }
  if (!out.ing.length) {
    out.ing = ingredientsFromSteps(out.steps, foods);
    out.fromSteps = out.ing.length > 0;
  }
  out.ing = out.ing.slice(0, 40);
  out.steps = out.steps.slice(0, 40);
  return out;
}
