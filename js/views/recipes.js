// Écrans « Recettes » : liste, fiche (portions, ingrédients, étapes), création et modification.
import * as store from '../store.js';
import * as calc from '../calc.js';
import * as food from '../food.js';
import { esc, icon, openSheet, menuSheet, confirmSheet, toast, formData } from '../ui.js';
import { priceTag, recipeRow, addToPlan, styleTag, myCakeSheet } from './common.js';
import { printRecipes } from '../print.js';
import { EQUIP, STYLES, RAYONS, UNITS } from '../clean.js';

// Deux niveaux : le type de recette (un seul à la fois), puis des critères cumulables.
const TYPES = [
  ['diner', 'Plats'], ['petitdej', 'Petits-déj'], ['collation', 'Collations'], ['dessert', 'Desserts'],
  ['lot', 'Gâteaux'], ['sauce', 'Sauces'], ['perso', 'Mes recettes'],
];
const CRITERIA = [
  ['vege', 'Végétarien'], ['rapide', '25 min max'], ['budget', 'Petit budget'], ['equilibre', 'Équilibrés'],
  ['leger', 'Légers'], ['plaisir', 'Versions maison'], ['congel', 'Se congèle'], ['mc', 'Monsieur Cuisine'],
];

const state = { type: 'diner', crit: new Set(), q: '' };

function isType(r, t) {
  switch (t) {
    case 'perso': return !r.base;
    case 'lot': return food.isLot(r);
    case 'dessert': return r.cat === 'dessert' && !food.isLot(r);
    default: return r.cat === t;
  }
}

function matches(r, f) {
  switch (f) {
    case 'budget': return r.style !== 'plaisir' && (food.recipeStats(r).cost <= 2.3 || (r.tags || []).includes('budget'));
    case 'equilibre': case 'leger': case 'plaisir': return r.style === f;
    case 'mc': return Boolean(r.mc) || (r.equip || []).includes('mc');
    case 'rapide': return r.time <= 25;
    case 'vege': return (r.tags || []).includes('vege') || (r.cat !== 'diner' && !r.ing.some(([id]) => ['viandes'].includes(food.ingredient(id)?.rayon)));
    case 'congel': return Boolean(r.freeze);
    default: return true;
  }
}

const GROUPS = [['diner', 'Plats'], ['petitdej', 'Petits-déj'], ['collation', 'Collations'], ['dessert', 'Desserts'], ['lot', 'Gâteaux de la semaine'], ['sauce', 'Sauces']];
const groupOf = (r) => (food.isLot(r) ? 'lot' : r.cat);
// Liste rangée par type quand elle en mélange plusieurs (recherche, Mes recettes).
function grouped(list) {
  const keys = GROUPS.map(([k]) => k);
  const used = [...new Set(list.map(groupOf))];
  if (used.length < 2) return `<div class="list">${list.map((r) => recipeRow(r)).join('')}</div>`;
  const order = [...GROUPS, ...used.filter((k) => !keys.includes(k)).map((k) => [k, 'Autres'])];
  return order.map(([k, l]) => {
    const rs = list.filter((r) => groupOf(r) === k);
    return rs.length ? `<h2 class="block-title rec-group">${esc(l)} <small>${rs.length}</small></h2><div class="list">${rs.map((r) => recipeRow(r)).join('')}</div>` : '';
  }).join('');
}

export function renderRecipes(view, ctx) {
  view.innerHTML = `
    ${ctx.pageHead('Recettes', { actions: `<a class="btn small primary head-btn" href="#/recettes/nouvelle">${icon('add')}<span>Nouvelle</span></a>` })}
    <label class="search page-search"><span class="sr-only">Rechercher</span>${icon('search')}<input type="search" placeholder="Chercher un plat ou un ingrédient" value="${esc(state.q)}" data-q autocomplete="off"></label>
    <div class="rec-types" role="tablist" aria-label="Type de recette" data-types></div>
    <div class="rec-crit" role="group" aria-label="Critères" data-crits></div>
    <div data-list></div>`;

  const drawBars = () => {
    view.querySelector('[data-types]').innerHTML = TYPES.map(([k, l]) => `<button role="tab" class="rec-type ${!state.q && state.type === k ? 'is-on' : ''}" aria-selected="${!state.q && state.type === k}" data-t="${k}">${esc(l)}</button>`).join('');
    view.querySelector('[data-crits]').innerHTML = CRITERIA.map(([k, l]) => `<button class="chip small ${state.crit.has(k) ? 'is-on' : ''}" aria-pressed="${state.crit.has(k)}" data-c="${k}">${state.crit.has(k) ? icon('check') : ''}${esc(l)}</button>`).join('')
      + (state.crit.size ? '<button class="link-btn" data-c-clear>Effacer</button>' : '');
  };

  const draw = () => {
    drawBars();
    const nq = food.norm(state.q);
    const list = food.recipes()
      .filter((r) => (nq ? true : isType(r, state.type)))
      .filter((r) => [...state.crit].every((c) => matches(r, c)))
      .filter((r) => !nq || food.norm(r.name).includes(nq) || r.ing.some(([id]) => food.norm(food.ingredient(id)?.name).includes(nq)))
      .sort((a, b) => (state.crit.has('budget') ? food.recipeStats(a).cost - food.recipeStats(b).cost : 0) || a.name.localeCompare(b.name, 'fr'));
    const hint = nq ? '' : {
      plaisir: state.crit.has('plaisir') ? 'Tes commandes habituelles, faites maison. Gamelle en glisse au plus une par semaine dans ses propositions (réglable).' : '',
      sauce: 'Pour relever un plat simple : pâtes ou riz, une protéine, un légume. Le bouton « Ajouter au planning » compose l’assiette.',
      lot: 'Préparés une fois, mangés en parts dans la semaine. Prix et valeurs par part.',
      dessert: 'À ajouter à un repas en deux gestes, depuis l’écran Semaine.',
    }[state.crit.has('plaisir') ? 'plaisir' : state.type];
    const unit = !nq && state.type === 'lot' ? 'par part' : 'par portion';
    view.querySelector('[data-list]').innerHTML = list.length
      ? `${hint ? `<p class="block-sub">${esc(hint)}</p>` : ''}${!nq && state.type === 'lot' ? `<button class="btn primary add-top" data-my-cake>${icon('add')} Créer mon gâteau</button>` : ''}<p class="list-count">${list.length} recette${list.length > 1 ? 's' : ''}${nq ? ' trouvée' + (list.length > 1 ? 's' : '') : ''}, prix et valeurs ${unit}</p>${nq || state.type === 'perso' ? grouped(list) : `<div class="list">${list.map((r) => recipeRow(r)).join('')}</div>`}${!nq && state.type === 'perso' ? `<button class="btn block" data-pdf-all>${icon('copy')} Exporter ${list.length > 1 ? `ces ${list.length} recettes` : 'cette recette'} en PDF</button>` : ''}`
      : `<div class="empty">${state.type === 'perso' && !nq && !state.crit.size ? 'Tu n’as pas encore créé de recette. Ajoute la tienne, ou pars d’une recette existante avec « Dupliquer ».' : 'Aucune recette ne correspond.'}${state.crit.size ? ' <button class="link-btn" data-c-clear>Effacer les critères</button>' : ''}</div>${state.type === 'perso' && !nq ? `<a class="btn primary block" href="#/recettes/nouvelle">${icon('add')} Créer une recette</a>` : ''}`;
  };
  view.querySelector('[data-q]').addEventListener('input', (e) => { state.q = e.target.value; draw(); });
  view.addEventListener('click', async (e) => {
    if (e.target.closest('[data-my-cake]')) {
      const id = await myCakeSheet();
      if (id) {
        draw();
        await addToPlan(food.recipe(id), ctx);
      }
      return;
    }
    if (e.target.closest('[data-pdf-all]')) {
      const list = food.recipes().filter((r) => isType(r, 'perso') && [...state.crit].every((c) => matches(r, c)))
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      return printRecipes(list.map((r) => [r]), 'Mes recettes');
    }
    const t = e.target.closest('[data-t]');
    if (t) {
      state.type = t.dataset.t;
      if (state.q) { state.q = ''; view.querySelector('[data-q]').value = ''; }
      draw(); return;
    }
    const c = e.target.closest('[data-c]');
    if (c) { state.crit.has(c.dataset.c) ? state.crit.delete(c.dataset.c) : state.crit.add(c.dataset.c); draw(); return; }
    if (e.target.closest('[data-c-clear]')) { state.crit.clear(); draw(); }
  });
  draw();
}

// ---------- Fiche ----------
export function stepsHtml(steps, label) {
  return `<ol class="steps">${steps.map((st, i) => `<li><span class="step-n">${i + 1}</span><span class="step-t">${esc(st.t)}</span>${st.s ? `<button class="timer-chip" data-timer="${st.s}" data-label="${esc(label)}">${icon('timer')} ${esc(calc.fmtMinutes(st.s))}</button>` : ''}</li>`).join('')}</ol>`;
}

export function renderRecipe(view, ctx, id) {
  const r = food.recipe(id);
  if (!r) {
    view.innerHTML = `${ctx.pageHead('Recette', { back: '/recettes' })}<p class="empty">Cette recette n’existe plus.</p>`;
    return;
  }
  const s = calc.settings();
  let portions = Number(ctx.query.p) || r.serves;
  let useMc = Boolean(r.mc) && (ctx.query.mc === '1' || s.preferMc);

  const draw = () => {
    const st = food.recipeStats(r);
    const factor = portions / r.serves;
    const lot = food.isLot(r);
    const unit = lot ? 'la part' : 'la portion';
    const pw = (n) => (lot ? `part${n > 1 ? 's' : ''}` : `portion${n > 1 ? 's' : ''}`);
    const steps = useMc && r.mc ? r.mc : r.steps;
    const missingEquip = (r.equip || []).filter((e) => e !== 'mc' && s.equip[e] === false);
    view.innerHTML = `
      ${ctx.pageHead(r.name, { back: '/recettes', actions: `<button class="icon-btn" data-menu aria-label="Plus d’actions">${icon('more')}</button>` })}
      <div class="recipe-head">
        <div class="recipe-tags">${r.cat === 'diner' ? styleTag(r) : `<span class="tag">${esc(food.CAT_LABELS[r.cat])}</span>`}${r.time ? `<span class="tag">${r.time} min</span>` : ''}${(r.equip || []).filter((e) => e !== 'mc').map((e) => `<span class="tag">${esc(food.EQUIP_LABELS[e])}</span>`).join('')}${r.freeze ? `<span class="tag">${icon('snow')} Se congèle</span>` : ''}${r.gamelle === false ? '<span class="tag">À assembler au moment de manger</span>' : ''}</div>
        <div class="recipe-price">${priceTag(st.cost, { big: true })}<span>${unit}</span></div>
      </div>
      ${missingEquip.length ? `<p class="banner warn">Cette recette demande : ${esc(missingEquip.map((e) => food.EQUIP_LABELS[e].toLowerCase()).join(', '))}, que tu as désactivé dans tes réglages.</p>` : ''}
      <div class="figures compact">
        <div class="figure"><span class="fig-value">${calc.fmt0(st.kcal)}<small>kcal</small></span><span class="fig-label">${food.isLot(r) ? 'par part' : 'par portion'}</span></div>
        <div class="figure"><span class="fig-value">${calc.fmt0(st.p)}<small>g</small></span><span class="fig-label">protéines</span></div>
        <div class="figure"><span class="fig-value">${calc.fmt0(st.c)}<small>g</small></span><span class="fig-label">glucides</span></div>
        <div class="figure"><span class="fig-value">${calc.fmt0(st.f)}<small>g</small></span><span class="fig-label">lipides</span></div>
      </div>
      <div class="recipe-grid">
        <section class="block">
          <div class="block-head">
            <h2 class="block-title">Ingrédients</h2>
            <div class="stepper" role="group" aria-label="Portions">
              <button class="icon-btn" data-portions="-1" aria-label="Une portion de moins" ${portions <= 1 ? 'disabled' : ''}>${icon('minus')}</button>
              <span><b>${portions}</b> ${pw(portions)}</span>
              <button class="icon-btn" data-portions="1" aria-label="Une portion de plus">${icon('add')}</button>
            </div>
          </div>
          ${!r.base && !r.ing.length && r.steps.length ? `<p class="block-sub">Aucun ingrédient, donc pas de calories ni de prix.</p><button class="btn primary block" data-repair>${icon('add')} Retrouver les ingrédients dans les étapes</button>` : ''}
          <ul class="ing-list">${r.ing.map(([iid, q]) => {
            const l = food.ingLine(iid, q * factor);
            return `<li><span class="ing-qty">${esc(l.qty)}</span><span class="ing-name">${esc(l.name)}${l.ing?.staple ? ' <small>placard</small>' : ''}</span></li>`;
          }).join('')}</ul>
          <p class="fine">Sel, poivre et eau en plus. Coût total pour ${portions} ${pw(portions)} : ${esc(calc.fmtEur(st.cost * portions))}.</p>
        </section>
        <section class="block">
          <div class="block-head">
            <h2 class="block-title">Étapes</h2>
            ${r.mc ? `<div class="seg" role="radiogroup" aria-label="Méthode">
              <button role="radio" aria-checked="${!useMc}" data-mc="0">Classique</button>
              <button role="radio" aria-checked="${useMc}" data-mc="1">Monsieur Cuisine</button>
            </div>` : ''}
          </div>
          ${useMc ? '<p class="block-sub">Réglages pour un Monsieur Cuisine Smart ou Connect. Les quantités sont prévues pour 2 portions : au-delà, vérifie la capacité du bol.</p>' : ''}
          ${steps.length ? stepsHtml(steps, r.name) : '<p class="empty">Pas d’étapes pour cette recette.</p>'}
          ${r.tip ? `<p class="hint-text">${esc(r.tip)}</p>` : ''}
        </section>
      </div>
      <div class="sticky-actions">
        ${steps.length ? `<a class="btn primary" href="#/cuisine/${esc(r.id)}?p=${portions}${useMc ? '&mc=1' : ''}">${icon('pot')} Cuisiner</a>` : ''}
        <button class="btn" data-plan>${icon('semaine')} ${r.cat === 'sauce' ? 'Composer une assiette' : r.cat === 'dessert' && !lot ? 'Ajouter en dessert' : lot ? 'Prévoir cette semaine' : 'Ajouter au planning'}</button>
      </div>
      ${st.missing.length ? `<p class="error-text">Ingrédients introuvables dans la base : ${esc(st.missing.join(', '))}. Les totaux sont incomplets.</p>` : ''}
      <p class="fine">Valeurs calculées à partir des ingrédients crus (table Ciqual de l’Anses) et prix moyens estimés, que tu peux ajuster dans Plus, Prix des ingrédients. Ce sont des ordres de grandeur.</p>`;
  };

  view.addEventListener('click', async (e) => {
    const p = e.target.closest('[data-portions]');
    if (p) {
      portions = Math.max(1, Math.min(12, portions + Number(p.dataset.portions)));
      return draw();
    }
    const m = e.target.closest('[data-mc]');
    if (m) {
      useMc = m.dataset.mc === '1';
      return draw();
    }
    const tm = e.target.closest('[data-timer]');
    if (tm) {
      ctx.timers.start(Number(tm.dataset.timer), tm.dataset.label);
      return;
    }
    if (e.target.closest('[data-repair]')) {
      const x = parseRecipe(tidy(`Préparation\n${r.steps.map((st) => st.t).join('\n')}`), food.ingredients());
      if (!x.ing.length) return toast('Je n’ai trouvé aucun ingrédient dans les étapes. Ajoute-les avec « Modifier ».', { kind: 'error' });
      const { id: rid, base: _b, mc: _m, ...data } = r;
      Object.assign(r, { ing: x.ing, steps: x.steps });
      store.put('recipe', rid, { ...data, ing: x.ing, steps: x.steps });
      toast(`${x.ing.length} ingrédients retrouvés. Vérifie les quantités avec « Modifier » (menu en haut).`, { duration: 7000 });
      return draw();
    }
    if (e.target.closest('[data-plan]')) return addToPlan(r, ctx);
    if (e.target.closest('[data-menu]')) {
      const pdf = { label: 'Exporter en PDF', value: 'pdf', icon: 'copy' };
      const items = r.base
        ? [pdf, { label: 'Dupliquer pour la modifier', value: 'dup', icon: 'copy' }]
        : [pdf, { label: 'Modifier', value: 'edit', icon: 'edit' }, { label: 'Dupliquer', value: 'dup', icon: 'copy' }, { label: 'Supprimer', value: 'del', icon: 'trash', danger: true }];
      const c = await menuSheet(r.name, items);
      // la version affichée : portions choisies, et réglages Monsieur Cuisine s'ils sont sélectionnés
      if (c === 'pdf') await printRecipes([[useMc && r.mc ? { ...r, steps: r.mc } : r, portions]], r.name);
      if (c === 'edit') ctx.go(`/recettes/${r.id}/modifier`);
      if (c === 'dup') {
        const nid = store.uuid();
        const { id: _i, base: _b, mc: _m, ...data } = r;
        store.put('recipe', nid, { ...data, name: `${r.name} (ma version)` });
        ctx.go(`/recettes/${nid}/modifier`);
      }
      if (c === 'del' && await confirmSheet('Supprimer la recette ?', 'Les repas déjà planifiés avec cette recette n’auront plus de détail.', { ok: 'Supprimer', danger: true })) {
        store.remove('recipe', r.id);
        toast('Recette supprimée.');
        ctx.go('/recettes');
      }
    }
  });
  draw();
}

// ---------- Création et modification ----------
function parseSteps(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((t) => {
    const m = t.match(/(\d+)\s*min/i);
    return m ? { t, s: Number(m[1]) * 60 } : { t };
  });
}

// Importer une recette : capture(s) d'écran lue(s) sur l'appareil, ou texte collé. Renvoie le texte.
function importSheet() {
  let paste;
  return openSheet({
    title: 'Importer une recette',
    wide: true,
    body: `<label class="btn primary block">${icon('add')} Choisir une capture d’écran<input type="file" accept="image/*" multiple class="sr-only" data-shot></label>
      <p class="field-help">Ou colle-la directement (Ctrl + V sur ordinateur). Si la recette tient sur deux écrans, choisis les deux images d’un coup.</p>
      <p class="import-status" data-status role="status" hidden></p>
      <details class="paste-details"><summary>Coller du texte à la place</summary>
        <textarea class="paste-box" rows="8" data-paste-text aria-label="Texte de la recette" placeholder="Titre, ingrédients, préparation…"></textarea>
        <button type="button" class="btn block" data-paste-ok>Lire ce texte</button>
      </details>`,
    onMount(el, api) {
      const status = el.querySelector('[data-status]');
      let busy = false;
      const read = async (files) => {
        if (busy || !files.length) return;
        busy = true;
        status.hidden = false;
        status.textContent = 'Préparation de la lecture… (un peu plus long la première fois)';
        try {
          const { readImages } = await import('../ocr.js');
          const text = await readImages(files, (x) => { status.textContent = `Lecture de la recette… ${Math.round(x * 100)} %`; });
          if (!el.isConnected) return;
          if (text) api.close(text);
          else status.textContent = 'Aucun texte lisible sur cette image.';
        } catch (err) {
          console.error(err);
          status.textContent = 'La lecture a échoué. La première fois, il faut une connexion internet.';
        } finally {
          busy = false;
        }
      };
      el.querySelector('[data-shot]').addEventListener('change', (e) => { read([...e.target.files].slice(0, 4)); e.target.value = ''; });
      paste = (e) => {
        if (!el.isConnected) return document.removeEventListener('paste', paste);
        const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
        if (files.length) { e.preventDefault(); read(files.slice(0, 4)); }
      };
      document.addEventListener('paste', paste);
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-paste-ok]')) api.close(el.querySelector('[data-paste-text]').value.trim() || null);
      });
    },
  }).finally(() => document.removeEventListener('paste', paste));
}

// Choix et création d'aliments : voir aliments.js (ajout depuis Open Food Facts).
export { pickIngredient, editIngredient } from './aliments.js';
import { pickIngredient } from './aliments.js';
import { parseRecipe } from '../recipe-import.js';
import { tidy } from '../ocr.js';

export function renderRecipeEdit(view, ctx, id) {
  const existing = id ? food.recipe(id) : null;
  if (existing && existing.base) {
    ctx.go(`/recettes/${id}`);
    return;
  }
  const r = existing ? JSON.parse(JSON.stringify(existing)) : { name: '', cat: 'diner', style: 'equilibre', time: 30, serves: 2, equip: ['plaques'], ing: [], steps: [], gamelle: true };
  const rid = id || store.uuid();
  let missed = []; // lignes d'une recette collée qui n'ont pas trouvé d'aliment

  const draw = () => {
    view.innerHTML = `
      ${ctx.pageHead(existing ? 'Modifier la recette' : 'Nouvelle recette', { back: existing ? `/recettes/${rid}` : '/recettes' })}
      ${existing ? '' : `<button type="button" class="btn block" data-paste>${icon('add')} Importer une capture d’écran</button>`}
      <form class="form edit-form" data-form>
        <label class="field big"><span>Nom</span><input name="name" maxlength="80" value="${esc(r.name)}" required placeholder="Ex. : gratin de courgettes"></label>
        <div class="field-row">
          <label class="field"><span>Type</span><select name="cat">${Object.entries(food.CAT_LABELS).map(([k, l]) => `<option value="${k}" ${r.cat === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <label class="field"><span>Style</span><select name="style">${STYLES.map((k) => `<option value="${k}" ${r.style === k ? 'selected' : ''}>${esc(food.STYLE_LABELS[k])}</option>`).join('')}</select></label>
        </div>
        <div class="field-row">
          <label class="field"><span>Durée totale (min)</span><input name="time" inputmode="numeric" value="${esc(r.time)}"></label>
          <label class="field"><span>${(r.tags || []).includes('lot') ? 'Nombre de parts' : 'Portions'}</span><input name="serves" inputmode="numeric" value="${esc(r.serves)}"></label>
        </div>
        <fieldset class="field"><legend>Matériel</legend><div class="checks">
          ${EQUIP.map((e) => `<label class="switch"><input type="checkbox" name="eq-${e}" ${(r.equip || []).includes(e) ? 'checked' : ''}><span>${esc(food.EQUIP_LABELS[e])}</span></label>`).join('')}
        </div></fieldset>
        <label class="switch"><input type="checkbox" name="freeze" ${r.freeze ? 'checked' : ''}><span>Se congèle bien</span></label>
        <label class="switch"><input type="checkbox" name="gamelle" ${r.gamelle !== false ? 'checked' : ''}><span>Se garde pour la gamelle du lendemain</span></label>
        <label class="switch"><input type="checkbox" name="lot" ${(r.tags || []).includes('lot') ? 'checked' : ''}><span>Dessert de la semaine<small>Pour un gâteau ou un dessert préparé une fois et mangé en parts. Les portions deviennent des parts.</small></span></label>

        <h2 class="block-title">Ingrédients <small>${(r.tags || []).includes('lot') ? 'pour tout le gâteau' : `pour ${esc(r.serves)} portions`}</small></h2>
        <div class="ing-edit">${r.ing.map(([iid, q], i) => {
          const ing = food.ingredient(iid);
          return `<div class="ing-row"><span class="ing-row-name">${esc(ing?.name || iid)}</span>
            <label class="ing-row-qty"><span class="sr-only">Quantité</span><input inputmode="decimal" data-qty="${i}" value="${esc(calc.numInput(q))}"><span>${ing?.unit === 'pc' ? 'pièce(s)' : ing?.unit || ''}</span></label>
            <button type="button" class="icon-btn" data-del-ing="${i}" aria-label="Retirer ${esc(ing?.name || '')}">${icon('trash')}</button></div>`;
        }).join('')}</div>
        ${missed.length ? `<div class="ing-missed"><p><b>Pas reconnu, à compléter :</b></p>${missed.map((m, i) => `<div class="ing-missed-row"><span>${esc(m)}</span><button type="button" class="btn small" data-miss="${i}">Choisir</button><button type="button" class="icon-btn small" data-miss-del="${i}" aria-label="Ignorer">${icon('close')}</button></div>`).join('')}</div>` : ''}
        <button type="button" class="btn ghost" data-add-ing>${icon('add')} Ajouter un ingrédient</button>

        <label class="field"><span>Étapes, une par ligne</span><textarea name="steps" rows="8" placeholder="Fais revenir l’oignon 5 min.">${esc(r.steps.map((st) => st.t).join('\n'))}</textarea></label>
        <p class="field-help">Une durée écrite dans l’étape (par ex. « 12 min ») ajoute un minuteur.</p>
        <div class="row-actions"><button class="btn primary" type="submit">Enregistrer</button></div>
      </form>`;
  };

  const readForm = () => {
    const f = formData(view);
    r.name = f.name.trim();
    r.cat = f.cat;
    r.style = f.style;
    r.time = calc.parseNum(f.time) || 30;
    r.serves = Math.max(1, Math.round(calc.parseNum(f.serves) || 2));
    r.equip = EQUIP.filter((e) => f[`eq-${e}`]);
    r.freeze = f.freeze;
    r.gamelle = f.gamelle;
    const tags = (r.tags || []).filter((t) => t !== 'lot');
    r.tags = f.lot && f.cat === 'dessert' ? [...tags, 'lot'] : tags;
    r.steps = parseSteps(f.steps);
    view.querySelectorAll('[data-qty]').forEach((inp) => {
      const n = calc.parseNum(inp.value);
      if (n != null) r.ing[Number(inp.dataset.qty)][1] = n;
    });
  };

  view.addEventListener('click', async (e) => {
    if (e.target.closest('[data-paste]')) {
      const text = await importSheet();
      if (!text) return;
      readForm();
      const x = parseRecipe(text, food.ingredients());
      if (!x.ing.length && !x.steps.length && !x.missed.length) {
        toast('Je n’ai rien reconnu dans ce texte.', { kind: 'error' });
        return;
      }
      Object.assign(r, { name: x.name || r.name, serves: x.serves || r.serves, time: x.time || r.time, ing: x.ing, steps: x.steps });
      missed = x.missed;
      draw();
      const count = `${x.ing.length} ingrédient${x.ing.length > 1 ? 's' : ''} et ${x.steps.length} étape${x.steps.length > 1 ? 's' : ''} importés.`;
      if (!x.ing.length) toast('Aucun ingrédient trouvé. Importe aussi une capture de la liste des ingrédients, ou ajoute-les à la main.', { kind: 'error', duration: 9000 });
      else toast(`${count} ${x.fromSteps ? 'La liste manquait : j’ai relevé les ingrédients dans les étapes. ' : ''}Vérifie les quantités puis enregistre.`, { duration: 8000 });
      return;
    }
    const miss = e.target.closest('[data-miss]');
    if (miss) {
      readForm();
      const i = Number(miss.dataset.miss);
      const iid = await pickIngredient({ title: missed[i].slice(0, 60) });
      if (iid) {
        r.ing.push([iid, food.ingredient(iid)?.unit === 'pc' ? 1 : 100]);
        missed.splice(i, 1);
      }
      draw();
      return;
    }
    const mdel = e.target.closest('[data-miss-del]');
    if (mdel) {
      readForm();
      missed.splice(Number(mdel.dataset.missDel), 1);
      draw();
      return;
    }
    if (e.target.closest('[data-add-ing]')) {
      readForm();
      const iid = await pickIngredient();
      if (iid) {
        const ing = food.ingredient(iid);
        r.ing.push([iid, ing?.unit === 'pc' ? 1 : 100]);
      }
      draw();
      return;
    }
    const d = e.target.closest('[data-del-ing]');
    if (d) {
      readForm();
      r.ing.splice(Number(d.dataset.delIng), 1);
      draw();
    }
  });
  view.addEventListener('submit', (e) => {
    e.preventDefault();
    readForm();
    if (!r.name) {
      toast('Donne un nom à la recette.', { kind: 'error' });
      return;
    }
    const { id: _i, base: _b, mc: _m, ...data } = r;
    store.put('recipe', rid, data);
    toast('Recette enregistrée.');
    ctx.go(`/recettes/${rid}`);
  });
  draw();
}
