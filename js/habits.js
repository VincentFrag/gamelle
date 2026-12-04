// Rappels du jour : tous définis par l'utilisateur (créatine, whey, vitamines…), dans
// settings.habits.custom = [{ id, name, dose, food?, qty? }]. Un rappel lié à un aliment (food + qty,
// par exemple la whey 30 g) compte dans les calories et macros du jour à chaque prise.
// Les prises vivent dans le journal du jour (store.dayLog) : taken = liste d'identifiants, un par prise.
// Anciennes données : creatine: true et shakes: n (avant 1.10) valent pour les rappels « creatine » et « whey ».
import * as store from './store.js';
import * as calc from './calc.js';
import * as food from './food.js';

export const MAX_TAKES = 5;

export function config(s = calc.settings()) {
  return s.habits;
}

export function customList(s = calc.settings()) {
  return config(s).custom || [];
}

// Le rappel est-il déjà dans un repas du jour (ex. la whey d'un petit-déj composé) ?
export function inMeals(day, c) {
  if (!c.food) return 0;
  let q = 0;
  for (const r of store.all('meal')) {
    if (!r.id.startsWith(`${day}:`) || r.data.kind !== 'compo') continue;
    for (const [id, qty] of r.data.parts || []) if (id === c.food) q += qty * (r.data.portions ?? 1);
  }
  return q > 0 ? Math.max(1, Math.round(q / (c.qty || q))) : 0;
}

// Prises notées à la main (avec les anciennes données)
export function logged(day, c, log = store.dayLog(day)) {
  let n = (log.taken || []).filter((x) => x === c.id).length;
  if (c.id === 'creatine' && log.creatine) n = Math.max(n, 1);
  if (c.id === 'whey' && log.shakes) n = Math.max(n, log.shakes);
  return n;
}

// Prises du jour : le plus grand des deux, jamais la somme (c'est la même whey)
export function count(day, c) {
  return Math.max(logged(day, c), inMeals(day, c));
}

export function customTaken(day, cid) {
  const c = customList().find((x) => x.id === cid);
  return c ? count(day, c) > 0 : (store.dayLog(day).taken || []).includes(cid);
}

export function setCount(day, cid, n) {
  const log = store.dayLog(day);
  const rest = (log.taken || []).filter((x) => x !== cid);
  const patch = { taken: [...rest, ...Array(Math.max(0, Math.min(MAX_TAKES, n))).fill(cid)] };
  if (cid === 'creatine') patch.creatine = null;
  if (cid === 'whey') patch.shakes = null;
  return store.patchDayLog(day, patch);
}

export function setCustom(day, cid, on) {
  const c = customList().find((x) => x.id === cid);
  if (!on) return setCount(day, cid, 0);
  return setCount(day, cid, Math.max(1, c ? inMeals(day, c) : 1));
}

// Valeurs d'une prise (rappel lié à un aliment)
export function takeStats(c) {
  if (!c.food || !c.qty || !food.ingredient(c.food)) return null;
  return food.sumOf([[c.food, c.qty]]);
}

// Aliments à ajouter aux calories du jour, en plus de ce que les repas comptent déjà
export function extraPairs(day, s = calc.settings()) {
  const log = store.dayLog(day);
  const out = [];
  for (const c of customList(s)) {
    if (!c.food || !c.qty || !food.ingredient(c.food)) continue;
    const n = Math.max(0, logged(day, c, log) - inMeals(day, c));
    for (let i = 0; i < n; i++) out.push([c.food, c.qty]);
  }
  return out;
}

// Ce qu'il reste à prendre aujourd'hui (pour le rappel visuel et le point sur l'onglet).
export function pending(day = calc.localDay(), s = calc.settings()) {
  return customList(s).filter((c) => !count(day, c)).map((c) => c.id);
}

// Jours d'affilée. Aujourd'hui pas encore coché n'interrompt pas la série : la journée n'est pas finie.
export function streak(test, day = calc.localDay()) {
  let d = test(day) ? day : calc.addDays(day, -1);
  let n = 0;
  while (n < 3650 && test(d)) {
    n++;
    d = calc.addDays(d, -1);
  }
  return n;
}

export const customStreak = (cid, day) => streak((d) => customTaken(d, cid), day);

// Les 7 derniers jours, du plus ancien à aujourd'hui.
export function lastDays(day = calc.localDay()) {
  return Array.from({ length: 7 }, (_, i) => calc.addDays(day, i - 6));
}
