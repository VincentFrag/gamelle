// Carte « Aujourd'hui » de l'écran Semaine : créatine, shaker de whey, pesée,
// et un coup de pouce quand on a la flemme de cuisiner.
import * as store from '../store.js';
import * as calc from '../calc.js';
import * as food from '../food.js';
import * as plan from '../plan.js';
import * as have from '../have.js';
import * as habits from '../habits.js';
import { esc, icon, openSheet, toast, formData, confirmSheet } from '../ui.js';
import { priceTag, prepSheet, outsideSheet, macros, eyeball, eyeballClick, gramInput, recentFree } from './common.js';
import { productSheet, pickIngredient } from './aliments.js';
import * as portions from '../portions.js';

const LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

function dots(test, today) {
  return habits.lastDays(today).map((d) => {
    const on = test(d);
    const label = `${calc.fmtDayName(d)} : ${on ? 'oui' : 'non'}`;
    return `<span class="hdot ${on ? 'is-on' : ''} ${d === today ? 'is-today' : ''}" title="${esc(label)}"><span class="sr-only">${esc(label)}</span><span aria-hidden="true">${LETTERS[calc.weekday(d)]}</span></span>`;
  }).join('');
}

function streakText(n) {
  if (!n) return '';
  return `<span class="habit-streak"><b>${n}</b> jour${n > 1 ? 's' : ''} d’affilée</span>`;
}

// Calories et macros du jour : repas prévus, desserts, craquages et prises, avec la part de chaque macro.
function dayMacros(day) {
  const st = plan.dayStats(day);
  if (!st.kcal) return '';
  const tg = calc.targets();
  const parts = [['p', 'Protéines', 4], ['c', 'Glucides', 4], ['f', 'Lipides', 9]];
  const total = parts.reduce((n, [k, , e]) => n + st[k] * e, 0);
  return `<div class="day-macros">
    <p class="dm-kcal"><span><b>${calc.fmt0(st.kcal)}</b>${tg.ready ? ` / ${calc.fmt0(tg.kcal)}` : ''} kcal</span><small>repas prévus compris</small></p>
    ${tg.ready ? `<div class="gauge-track"><span class="gauge-fill" style="width:${Math.min(100, Math.round((st.kcal / tg.kcal) * 100))}%"></span></div>` : ''}
    ${total ? `<div class="dm-split" role="img" aria-label="Répartition des macros">${parts.map(([k, , e]) => `<span class="dm-${k}" style="width:${(st[k] * e * 100) / total}%"></span>`).join('')}</div>
    <div class="dm-cols">${parts.map(([k, l, e]) => `<p class="dm-col dm-${k}"><span>${l}</span><b>${calc.fmt0(st[k])}${tg.ready ? `<small> / ${calc.fmt0(tg[k])}</small>` : ''} g</b><small>${Math.round((st[k] * e * 100) / total)} %</small></p>`).join('')}</div>` : ''}
    ${st.partial ? '<p class="fine">Certains repas n’ont que des calories : leurs macros manquent.</p>' : ''}
  </div>`;
}

export function todayCard(today = calc.localDay()) {
  const s = calc.settings();
  const log = store.dayLog(today);
  const pending = habits.pending(today, s);
  const w = log.weight;
  const actions = `<button class="pill-btn" data-weigh>${icon('scale')}<span>${w ? `<b>${esc(calc.fmt1(w))}</b> kg aujourd’hui` : 'Noter mon poids'}</span></button>
      <button class="pill-btn is-flemme" data-flemme>${icon('pot')}<span>J’ai la flemme</span></button>
      <button class="pill-btn is-crack" data-crack-day="${today}">${icon('spark')}<span>${(log.snacks || []).length ? `Craquage : <b>${calc.fmt0(food.sumOf(log.snacks).kcal)}</b> kcal` : 'Craquage'}</span></button>`;
  // Une pastille par rappel, jaune à cocher, verte quand c'est fait.
  const pills = habits.customList(s).map((c) => {
    const n = habits.count(today, c);
    const on = n > 0;
    const st = habits.takeStats(c);
    const streak = habits.customStreak(c.id, today);
    const title = [c.dose, st ? `${calc.fmt0(st.kcal)} kcal, ${calc.fmt0(st.p)} g de protéines par prise` : ''].filter(Boolean).join(' · ') || c.name;
    const ic = c.food === 'whey' ? 'shaker' : /cr[ée]atine/i.test(c.name) ? 'scoop' : 'pill';
    return `<button class="pill-btn ${on ? 'is-done' : 'is-todo'}" data-habit-c="${esc(c.id)}" aria-pressed="${on}" title="${esc(title)}">${icon(on ? 'check' : ic)}<span>${esc(c.name)}${n > 1 ? ` ×${n}` : ''}${on && streak > 1 ? `, <b>${streak}</b> j` : ''}</span></button>`
      + (on && st ? `<button class="icon-btn small" data-take-add="${esc(c.id)}" aria-label="Une prise de plus">${icon('add')}</button>` : '');
  });
  return `<section class="today is-compact ${pending.length ? 'is-pending' : 'is-clear'}" aria-label="Aujourd’hui">
    ${pending.length ? `<header class="today-head"><h2>Aujourd’hui</h2><span class="today-state">${pending.length === 1 ? 'Un rappel' : `${pending.length} rappels`} à cocher</span></header>` : ''}
    <div class="today-line">${pills.join('')}${actions}</div>
    ${dayMacros(today)}
  </section>`;
}

// Clics de la carte. Renvoie true si le clic a été traité.
export async function todayClick(e, ctx) {
  const today = calc.localDay();
  const hc = e.target.closest('[data-habit-c]');
  if (hc) {
    const c = habits.customList().find((x) => x.id === hc.dataset.habitC);
    if (!c) return true;
    const inMeal = habits.inMeals(today, c);
    if (inMeal && habits.logged(today, c) <= inMeal) {
      toast(`${c.name} : déjà dans un repas du jour, c’est compté. Pour le décocher, retire-le du repas.`, { duration: 6000 });
      return true;
    }
    const on = habits.count(today, c) === 0;
    habits.setCustom(today, c.id, on);
    const n = habits.customStreak(c.id, today);
    const st = habits.takeStats(c);
    if (on) toast(`${c.name} : c’est noté${st ? `, ${calc.fmt0(st.p)} g de protéines ajoutés à ta journée` : ''}.${n > 1 ? ` ${n} jours d’affilée.` : ''}`);
    else toast(`${c.name} décoché.`, { action: 'Annuler', onAction: () => { habits.setCustom(today, c.id, true); ctx.render(); } });
    ctx.render();
    return true;
  }
  const ta = e.target.closest('[data-take-add]');
  if (ta) {
    const c = habits.customList().find((x) => x.id === ta.dataset.takeAdd);
    if (!c) return true;
    const before = habits.logged(today, c);
    habits.setCount(today, c.id, Math.max(before, habits.inMeals(today, c)) + 1);
    toast(`${c.name} : ${habits.count(today, c)} prises aujourd’hui.`, { action: 'Annuler', onAction: () => { habits.setCount(today, c.id, before); ctx.render(); } });
    ctx.render();
    return true;
  }
  if (e.target.closest('[data-weigh]')) {
    if (await weightSheet()) ctx.render();
    return true;
  }
  const cr = e.target.closest('[data-crack-day]');
  if (cr) {
    if (await craquageSheet(cr.dataset.crackDay)) ctx.render();
    return true;
  }
  if (e.target.closest('[data-flemme]')) {
    await flemmeSheet(ctx);
    ctx.render();
    return true;
  }
  return false;
}

// ---------- Pesée ----------
// Une pesée par jour. Choisir un autre jour permet d'ajouter un oubli.
export async function weightSheet(day = calc.localDay()) {
  const today = calc.localDay();
  const cur = store.dayLog(day).weight;
  const last = calc.weightSeries().filter((x) => x.day !== day).pop();
  const res = await openSheet({
    title: cur ? 'Modifier la pesée' : 'Noter mon poids',
    body: `<form class="form" data-form>
      <div class="field-row">
        <label class="field"><span>Jour</span><input type="date" name="day" value="${day}" max="${today}" required></label>
        <label class="field"><span>Poids (kg)</span><input name="w" inputmode="decimal" autocomplete="off" value="${esc(calc.numInput(cur ?? null))}" placeholder="${last ? esc(calc.numInput(last.weight)) : 'Ex. : 77,5'}" autofocus></label>
      </div>
      <p class="field-help">Une pesée par jour : en noter une autre le même jour la remplace. Le mieux : le matin, à jeun, après être passé aux toilettes. Ton poids bouge d’un jour à l’autre (eau, sel, repas) : Gamelle suit surtout la moyenne sur 7 jours.</p>
    </form>`,
    actions: [
      ...(cur ? [{ label: 'Supprimer', value: 'del', kind: 'ghost danger' }] : [{ label: 'Annuler', value: null }]),
      {
        label: 'Enregistrer', kind: 'primary',
        handler(el) {
          const f = formData(el);
          const w = calc.parseNum(f.w);
          const d = /^\d{4}-\d{2}-\d{2}$/.test(f.day) && f.day <= today ? f.day : day;
          if (!w || w < 25 || w > 400) {
            toast('Indique un poids en kg, par exemple 77,5.', { kind: 'error' });
            return false;
          }
          const replaced = store.dayLog(d).weight != null && d !== day;
          store.saveWeight(d, w);
          toast(d === today ? 'Pesée du jour enregistrée.' : `Pesée du ${calc.fmtShort(d)} ${replaced ? 'remplacée' : 'enregistrée'}.`);
          return true;
        },
      },
    ],
  });
  if (res === 'del') {
    if (await confirmSheet('Supprimer cette pesée ?', `${calc.fmt1(cur)} kg, ${calc.fmtLong(day).toLowerCase()}.`, { ok: 'Supprimer', danger: true })) {
      store.removeWeight(day);
      return true;
    }
    return false;
  }
  return Boolean(res);
}

// ---------- Flemme ----------
function pickOne(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Un mot d'encouragement, avec de vrais chiffres quand on en a.
export function encouragement(m, s = calc.settings(), when = 'ce soir') {
  const When = when.charAt(0).toUpperCase() + when.slice(1);
  const today = calc.localDay();
  const r = m && m.kind === 'recette' ? food.recipe(m.recipe) : null;
  const st = m && plan.isCooked(m) ? plan.mealStats(m, s) : null;
  const d = calc.dayToDate(today);
  const monthStart = calc.localDay(new Date(d.getFullYear(), d.getMonth(), 1));
  const sav = plan.savings(monthStart, today);
  const out = [
    'Commence juste par mettre l’eau à chauffer. Le plus dur, c’est de se lever.',
    'Pas besoin d’un grand repas : des pâtes, deux œufs, un peu de fromage. Dix minutes et c’est réglé.',
    'Mets un son, lance un minuteur, et dans vingt minutes c’est fini.',
    'Fais la première étape, rien de plus. Une fois lancé, le reste suit tout seul.',
    `${When}, la version simple suffit. Un repas fait maison même basique, c’est déjà gagné.`,
  ];
  if (r && r.time) out.push(`Ton plat prévu prend ${r.time} minutes. Entre la commande et la livraison, tu attendrais à peu près autant.`);
  if (s.compare && st && st.cost < s.uber.avg) out.push(`Cuisiner ${when} te coûte ${calc.fmtEur(st.cost)}. La commande, ce serait autour de ${calc.fmtEur0(s.uber.avg)}.`);
  if (st && st.p >= 30) out.push(`Ton plat prévu, c’est ${calc.fmt0(st.p)} g de protéines. Après l’entraînement, tes muscles disent merci.`);
  if (s.compare && sav && sav.saved >= 5) out.push(`Tu as déjà mis environ ${calc.fmtEur0(sav.saved)} de côté ce mois-ci en cuisinant. ${When} peut en ajouter ${calc.fmtEur0(Math.max(0, s.uber.avg - (st ? st.cost : 3)))}.`);
  if (m && (m.cooked ?? 1) > (m.portions ?? 1)) out.push('Et en prime, il t’en restera une portion pour la gamelle de demain midi.');
  // les messages chiffrés passent plus souvent
  const numbered = out.slice(5);
  return numbered.length && Math.random() < 0.65 ? pickOne(numbered) : pickOne(out);
}

// Recettes simples faites avec ce qu'il y a à la maison (« Ce que j'ai ») :
// d'abord celles où il ne manque rien, puis celles où il manque un seul ingrédient.
// Simple = courte (35 min au plus) et pas plus de 8 ingrédients à sortir.
function simpleFromStock(exclude) {
  return have.rank()
    .filter((x) => x.r.id !== exclude && x.r.time <= 35 && (x.r.ing || []).length <= 8 && x.missing.length <= 1)
    .sort((a, b) => a.missing.length - b.missing.length || b.soon.length - a.soon.length || a.r.time - b.r.time)
    .slice(0, 3);
}

export async function flemmeSheet(ctx) {
  const s = calc.settings();
  const today = calc.localDay();
  const slot = new Date().getHours() < 15 ? 'midi' : 'soir';
  const when = slot === 'midi' ? 'ce midi' : 'ce soir';
  const m = plan.getMeal(today, slot);
  const cooked = m && plan.isCooked(m) && !m.done ? m : null;
  const stockKnown = store.all('stock').length > 0;
  const simple = simpleFromStock(cooked?.recipe);
  const plate = have.plateFromStock();
  const r = cooked && cooked.kind === 'recette' ? food.recipe(cooked.recipe) : null;
  let msg = encouragement(cooked, s, when);
  const row = (x) => {
    const st = food.recipeStats(x.r);
    const miss = x.missing.length ? `il te manque : ${x.missing.map((id) => food.ingredient(id)?.name.toLowerCase()).join(', ')}` : 'tu as tout';
    const soon = x.soon.length ? `, utilise ${x.soon.map((id) => food.ingredient(id)?.name.toLowerCase()).join(', ')} à finir` : '';
    return `<button type="button" class="list-row" data-quick="${esc(x.r.id)}"><span class="list-main">${esc(x.r.name)}<small>${x.r.time} min, ${esc(miss)}${esc(soon)}</small></span>${priceTag(st.cost)}</button>`;
  };
  let home;
  if (!stockKnown) {
    home = `<div class="flemme-empty">
        <p>Coche ce que tu as au frigo, au congélateur et au placard : Gamelle te proposera une recette simple à faire avec.</p>
        <button type="button" class="btn primary" data-stock>${icon('check')} Cocher ce que j’ai</button>
      </div>`;
  } else if (!simple.length && !plate) {
    home = `<div class="flemme-empty">
        <p>Avec ce qui est coché, pas de recette simple complète. Mets à jour ce que tu as, ou regarde ce qui s’en approche.</p>
        <div class="row-actions"><button type="button" class="btn" data-stock>Mettre à jour ce que j’ai</button><button type="button" class="btn" data-what>Ce qui s’en approche</button></div>
      </div>`;
  } else {
    home = `<div class="list wrap-list">
        ${plate ? `<button type="button" class="list-row" data-plate><span class="list-main">Assiette express : ${esc(food.compoTitle(plate.parts, plate.sauce).toLowerCase())}<small>Le plus simple, tu as tout</small></span>${priceTag(food.compoStats(plate.parts, plate.sauce).cost)}</button>` : ''}
        ${simple.map(row).join('')}
      </div>
      <button type="button" class="link-btn" data-what>Voir tout ce que je peux cuisiner</button>`;
  }
  const res = await openSheet({
    title: 'Flemme de cuisiner ?',
    wide: true,
    body: `<div class="pep big">${icon('spark')}<div><p data-msg>${esc(msg)}</p><button type="button" class="link-btn" data-more>Un autre mot</button></div></div>
      <h3 class="group-title">Une recette simple avec ce que tu as</h3>
      ${home}
      ${cooked ? `<h3 class="group-title">Ou ton plat prévu</h3><div class="list"><button type="button" class="list-row" data-go><span class="list-main">${esc(plan.mealTitle(cooked))}<small>${r ? `${r.time} min` : 'Assiette composée'}</small></span>${icon('chevron', 'row-chevron')}</button></div>` : ''}
      <button type="button" class="btn ghost block flemme-order" data-order>Tant pis, je commande</button>
      <p class="fine center">Ça arrive. ${calc.settings().compare ? 'La noter garde ton compteur d’économies honnête.' : 'Note-la pour que tes calories du jour restent justes.'}</p>`,
    onMount(el, api) {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-more]')) {
          let next = msg;
          for (let i = 0; i < 8 && next === msg; i++) next = encouragement(cooked, s, when);
          msg = next;
          el.querySelector('[data-msg]').textContent = msg;
          return;
        }
        if (e.target.closest('[data-go]')) return api.close({ go: true });
        const q = e.target.closest('[data-quick]');
        if (q) return api.close({ quick: q.dataset.quick });
        if (e.target.closest('[data-plate]')) return api.close({ plate: true });
        if (e.target.closest('[data-stock]')) return api.close({ to: '/frigo' });
        if (e.target.closest('[data-what]')) return api.close({ to: '/quoi' });
        if (e.target.closest('[data-order]')) api.close({ order: true });
      });
    },
  });
  if (!res) return;
  if (res.to) return ctx.go(res.to);
  if (res.go) {
    if (cooked.kind === 'compo') return prepSheet(cooked, ctx);
    return ctx.go(`/cuisine/${cooked.recipe}?p=${cooked.cooked ?? 1}&meal=${encodeURIComponent(cooked.id)}${cooked.mc ? '&mc=1' : ''}`);
  }
  if (res.quick) {
    // La recette remplace le repas prévu, et on passe directement en mode cuisine.
    const rq = food.recipe(res.quick);
    plan.setMeal(today, slot, { kind: 'recette', recipe: rq.id, portions: 1 });
    const nm = plan.getMeal(today, slot);
    toast(`C’est parti : ${rq.name}. Tu le retrouves dans ta semaine.`);
    return ctx.go(`/cuisine/${rq.id}?p=${nm?.cooked ?? 1}&meal=${encodeURIComponent(nm?.id || `${today}:${slot}`)}`);
  }
  if (res.plate) {
    plan.setMeal(today, slot, { kind: 'compo', parts: plate.parts, sauce: plate.sauce, portions: 1 });
    return prepSheet(plan.getMeal(today, slot), ctx);
  }
  if (res.order) return outsideSheet(today, slot, 'uber', null);
}

// ---------- Craquage ----------
// Ce qu'on grignote hors repas, noté dans le journal du jour et compté dans la journée.
export function snackRow(day) {
  const list = store.dayLog(day).snacks || [];
  if (!list.length) return '';
  const st = food.sumOf(list);
  const names = list.map(([id, q]) => portions.itemLabel(id, q)).join(', ');
  return `<button class="meal is-crack" data-crack-day="${day}">
    <span class="meal-slot">Craquage</span>
    <span class="meal-main"><span class="meal-name">${icon('spark', 'meal-ico')}${esc(names.charAt(0).toUpperCase() + names.slice(1))}</span>
      <span class="meal-sub">${calc.fmt0(st.p)} g de protéines</span></span>
    <span class="meal-side">${st.cost ? priceTag(st.cost) : ''}<span class="meal-kcal">${calc.fmt0(st.kcal)} kcal</span></span>
  </button>`;
}

export async function craquageSheet(day = calc.localDay()) {
  const chosen = new Map(store.dayLog(day).snacks || []);
  const had = chosen.size > 0;
  const recent = recentFree();
  const suggest = [...new Set([...recent, 'chocolat_noir', 'amandes', 'banane', 'compote'])];
  const extra = `<button type="button" class="chip chip-add" data-other>${icon('add')} Mes aliments</button>`;
  const res = await openSheet({
    title: 'Craquage',
    wide: true,
    body: `<p class="pep small">${icon('spark')}<span>Ça arrive, et ça fait partie du jeu. Note-le : ta journée reste juste, et c’est tout.</span></p>
      <button type="button" class="btn primary block" data-search-off>${icon('search')} Chercher un produit (Open Food Facts)</button>
      <p class="field-help">Biscuits, barre chocolatée, glace, chips… par nom ou code-barres, avec les calories et macros par portion.</p>
      <h3 class="group-title">${calc.relDay(day) === calc.fmtDayName(day) ? calc.fmtDayName(day) : calc.relDay(day)}</h3>
      <div data-eye-box></div>
      <div class="compo-total" data-total></div>`,
    onMount(el) {
      const draw = () => {
        el.querySelector('[data-eye-box]').innerHTML = eyeball({ suggest, ctx: 'dessert', chosen, extra });
        total();
      };
      const total = () => {
        const list = [...chosen].filter(([, q]) => q > 0);
        const st = food.sumOf(list);
        el.querySelector('[data-total]').innerHTML = list.length
          ? `<span class="compo-name">${esc(list.map(([id, q]) => portions.itemLabel(id, q)).join(', ').replace(/^./, (c) => c.toUpperCase()))}</span><span class="compo-figs">${macros(st)}</span>`
          : '<span class="fine">Rien de noté pour l’instant.</span>';
      };
      el.addEventListener('input', (e) => { if (gramInput(e, chosen, 'dessert')) total(); });
      el.addEventListener('click', async (e) => {
        if (eyeballClick(e, chosen, 'dessert')) return draw();
        if (e.target.closest('[data-search-off]')) {
          const r = await productSheet({ title: 'Craquage', recent });
          if (r) {
            chosen.set(r.id, (chosen.get(r.id) || 0) + r.qty);
            if (!suggest.includes(r.id)) suggest.unshift(r.id);
          }
          return draw();
        }
        if (e.target.closest('[data-other]')) {
          const id = await pickIngredient({ title: 'Craquage' });
          if (id && !chosen.has(id)) {
            chosen.set(id, portions.defaultQty(id, 'dessert'));
            if (!suggest.includes(id)) suggest.unshift(id);
          }
          return draw();
        }
      });
      draw();
    },
    actions: [
      ...(had ? [{ label: 'Tout effacer', value: 'clear', kind: 'ghost danger' }] : [{ label: 'Annuler', value: null }]),
      { label: 'Enregistrer', kind: 'primary', value: 'save' },
    ],
  });
  if (res === 'clear') {
    plan.setSnacks(day, []);
    return true;
  }
  if (res === 'save') {
    const list = [...chosen].filter(([, q]) => q > 0);
    plan.setSnacks(day, list);
    const st = food.sumOf(list);
    if (list.length) toast(`Craquage noté : ${calc.fmt0(st.kcal)} kcal.`);
    return true;
  }
  return false;
}
