// Export PDF des recettes : on met en page chaque recette puis on ouvre l'impression
// (« Enregistrer en PDF » sur ordinateur et Android, partage depuis l'aperçu sur iPhone).
import * as calc from './calc.js';
import * as food from './food.js';
import { esc } from './ui.js';

// Unités écrites devant le nom : « 2 gousses d’ail », « 1 cube de bouillon de volaille »
const PIECES = { 'Ail (gousse)': ['gousse', 'ail'] };
const plural = (s) => s.split(' ').map((w) => (/[sxz]$/.test(w) || w.length < 2 ? w : `${w}s`)).join(' ');
const lower = (s) => (/^[A-ZÀÉŒ][a-zà-ÿœ]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const de = (s) => (/^([aeiouéèêàâîôœ]|huile|herbes)/i.test(s) ? `d’${s}` : `de ${s}`);

function line([id, q]) {
  const { ing, qty, name } = food.ingLine(id, q);
  if (!ing) return `<li><b>${esc(qty)}</b> ${esc(name)}</li>`;
  if (ing.unit !== 'pc') return `<li><b>${esc(qty)}</b> ${esc(de(lower(name)))}</li>`;
  const many = q >= 2;
  const unit = PIECES[name] || name.match(/^(.+) \((cube|bouquet|rouleau|sachet)\)$/)?.slice(1).reverse();
  if (unit) return `<li><b>${esc(qty)}</b> ${esc(many ? plural(unit[0]) : unit[0])} ${esc(de(lower(unit[1])))}</li>`;
  return `<li><b>${esc(qty)}</b> ${esc(many ? plural(lower(name)) : lower(name))}</li>`;
}

function page(r, portions) {
  const factor = portions / (r.serves || 1);
  const st = food.recipeStats(r);
  const lot = food.isLot(r);
  const who = lot ? `${portions} part${portions > 1 ? 's' : ''}` : `${portions} personne${portions > 1 ? 's' : ''}`;
  return `<article class="pr">
    <header><h1>${esc(r.name)}</h1><p>Pour ${who}${r.time ? `, ${esc(calc.fmtMinutes(r.time * 60))}` : ''}</p></header>
    ${r.ing.length ? `<h2>Ingrédients</h2><ul>${r.ing.map(([id, q]) => line([id, q * factor])).join('')}</ul>` : ''}
    ${r.steps.length ? `<h2>Préparation</h2><ol>${r.steps.map((s) => `<li>${esc(food.scaleText(s.t, factor))}</li>`).join('')}</ol>` : ''}
    ${r.ing.length ? `<footer>${lot ? 'Par part' : 'Par personne'} : environ ${calc.fmt0(st.kcal)} kcal, ${calc.fmt0(st.p)} g de protéines, ${calc.fmt0(st.c)} g de glucides, ${calc.fmt0(st.f)} g de lipides.</footer>` : ''}
  </article>`;
}

/** list : [[recette, portions], …]. title sert de nom de fichier proposé. */
export async function printRecipes(list, title) {
  document.getElementById('print')?.remove();
  const box = document.createElement('div');
  box.id = 'print';
  box.innerHTML = list.map(([r, n]) => page(r, n || r.serves || 1)).join('');
  document.body.append(box);
  // Retiré en changeant d'écran, pas à la fin de l'impression : sur téléphone, l'aperçu
  // se construit parfois après, et le PDF sortirait vide.
  const before = document.title;
  document.title = title;
  window.addEventListener('hashchange', () => { box.remove(); document.title = before; }, { once: true });
  // les polices doivent être chargées avant d'ouvrir l'aperçu
  await Promise.all(['600 1em "EB Garamond"', '400 1em "Source Sans 3"', '700 1em "Source Sans 3"'].map((f) => document.fonts.load(f))).catch(() => {});
  window.print();
}
