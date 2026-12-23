// Écrans « Plus » : profil et objectif, préférences, prix, compte, sauvegarde, aide.
import * as store from '../store.js';
import * as sync from '../sync.js';
import * as calc from '../calc.js';
import * as food from '../food.js';
import { esc, icon, openSheet, confirmSheet, toast, formData } from '../ui.js';
import { pickIngredient } from './recipes.js';
import { renderAliments } from './aliments.js';
import { priceTag } from './common.js';
import { weightSheet } from './today.js';
import { NEWS, LATEST } from '../data/news.js';

const NEWS_KEY = 'gamelle.newsSeen';
function newsSeen() { try { return localStorage.getItem(NEWS_KEY); } catch { return LATEST; } }
function markNewsSeen() { try { localStorage.setItem(NEWS_KEY, LATEST); } catch {} }

export function renderMore(view, ctx) {
  const tg = calc.targets();
  const groups = [['Moi', ['profil', 'preferences', 'compte']], ['Ma cuisine', ['prix', 'frigo', 'placard']], ['L’app', ['nouveautes', 'installer', 'aide', 'sauvegarde']]];
  const rows = [
    ['profil', 'user', 'Profil et objectif', tg.ready ? `${calc.fmt0(tg.kcal)} kcal et ${calc.fmt0(tg.p)} g de protéines par jour` : 'À compléter'],
    ['preferences', 'sliders', 'Préférences des menus', 'Repas, rappels du jour, temps, matériel, commandes'],
    ['prix', 'euro', 'Aliments et prix', 'Ajoute tes aliments, corrige les prix'],
    ['frigo', 'box', 'Ce que j’ai', 'Frigo, congélateur, placard, et quoi cuisiner avec'],
    ['placard', 'cart', 'Fonds de placard', 'Achats réguliers : yaourts, huile, farine…'],
    ['compte', 'sync', 'Compte et synchronisation', sync.state.email || (sync.isConfigured() ? 'Non connecté' : 'Sur cet appareil')],
    ['sauvegarde', 'save', 'Sauvegarde', 'Exporter ou importer tes données'],
    ['nouveautes', 'spark', 'Nouveautés', `Ce qui change à chaque mise à jour (version ${NEWS[0].v})`],
    ...(standalone() ? [] : [['installer', 'down', 'Installer sur ton téléphone', 'Comme une vraie app, sur l’écran d’accueil']]),
    ['aide', 'help', 'Aide et tutoriels', 'Vidéos pour prendre l’app en main, sources des calculs'],
  ];
  const unseen = newsSeen() !== LATEST;
  view.innerHTML = `
    ${ctx.pageHead('Plus')}
    ${groups.map(([title, keys]) => {
      const list = keys.map((k) => rows.find((r) => r[0] === k)).filter(Boolean);
      return `<h2 class="group-title more-group">${esc(title)}</h2>
    <div class="list menu-big">${list.map(([href, ic, l, sub]) => `<a class="list-row" href="#/${href}">${icon(ic)}<span class="list-main">${esc(l)}<small>${esc(sub)}</small></span>${href === 'nouveautes' && unseen ? '<i class="new-dot" aria-label="nouveau"></i>' : ''}${icon('chevron', 'row-chevron')}</a>`).join('')}</div>`;
    }).join('')}
    <section class="block">
      <h2 class="block-title">Apparence</h2>
      <div class="seg" role="radiogroup" aria-label="Thème">
        ${[['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, l]) => `<button role="radio" aria-checked="${calc.settings().theme === k}" data-theme="${k}">${l}</button>`).join('')}
      </div>
    </section>
    <section class="block">
      <div class="update-box"><span>Gamelle, version ${esc(ctx.version)}</span><button class="btn small" data-update>Rechercher une mise à jour</button></div>
    </section>`;
  view.addEventListener('click', async (e) => {
    const th = e.target.closest('[data-theme]');
    if (th) {
      calc.saveSettings({ theme: th.dataset.theme });
      ctx.applyTheme();
      ctx.render();
    }
    if (e.target.closest('[data-update]')) {
      try {
        const r = await ctx.checkUpdate();
        if (r === 'uptodate') toast('Tu as la dernière version.');
        else if (r === 'unsupported') toast('Mises à jour automatiques indisponibles ici.');
        else if (r === 'waiting') toast('Une mise à jour est prête : ferme puis rouvre l’app.');
      } catch {
        toast('Pas de connexion au serveur.', { kind: 'error' });
      }
    }
  });
}

// ---------- Profil ----------
export function renderProfile(view, ctx) {
  const draw = () => {
    const s = calc.settings();
    const p = s.profile;
    const tg = calc.targets();
    const lastW = calc.weightSeries().pop();
    view.innerHTML = `
      ${ctx.pageHead('Profil et objectif', { back: '/plus' })}
      <form class="form" data-form>
        <div class="field-row">
          <label class="field"><span>Sexe</span><select name="sex"><option value="">–</option><option value="h" ${p.sex === 'h' ? 'selected' : ''}>Homme</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Femme</option></select></label>
          <label class="field"><span>Âge</span><input name="age" inputmode="numeric" value="${esc(p.age ?? '')}"></label>
        </div>
        <div class="field-row">
          <label class="field"><span>Taille (cm)</span><input name="height" inputmode="numeric" value="${esc(p.height ?? '')}"></label>
          ${lastW ? `<div class="field"><span>Poids</span><button type="button" class="btn block" data-weigh>${esc(calc.fmt1(lastW.avg))} kg, noter une pesée</button></div>`
            : `<label class="field"><span>Poids (kg)</span><input name="weight" inputmode="decimal" value="${esc(calc.numInput(p.weight))}" placeholder="Ex. : 77,5"></label>`}
        </div>
        <p class="field-help">${lastW ? 'Le calcul utilise la moyenne de tes pesées sur 7 jours. Tes pesées sont dans Bilan, en bas de l’écran.' : 'Ton poids est aussi enregistré comme pesée du jour. Ensuite, tu le mets à jour depuis la carte « Aujourd’hui » de l’écran Semaine, ou dans Bilan.'}</p>
        <label class="field"><span>Activité</span><select name="activity">${calc.ACTIVITY.map(([v, l, d]) => `<option value="${v}" ${(p.activity || 1.55) === v ? 'selected' : ''}>${esc(l)} : ${esc(d)}</option>`).join('')}</select></label>
        <fieldset class="field"><legend>Objectif</legend>
          <div class="seg" role="radiogroup">
            ${[['perte', 'Perdre'], ['maintien', 'Maintenir'], ['prise', 'Prendre']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${s.goal === k}" data-goal="${k}">${l}</button>`).join('')}
          </div>
        </fieldset>
        ${s.goal === 'perte' ? `<label class="field"><span>Déficit : ${s.deficit} % sous ta dépense</span><input type="range" name="deficit" min="10" max="25" step="5" value="${s.deficit}"></label>
          <p class="field-help">10 à 20 % reste confortable et préserve le muscle. Au-delà, la faim et la fatigue rendent le rythme difficile à tenir, surtout avec de l’endurance.</p>` : ''}
        ${s.goal === 'prise' ? `<label class="field"><span>Surplus : ${s.surplus} % au-dessus de ta dépense</span><input type="range" name="surplus" min="5" max="20" step="5" value="${s.surplus}"></label>
          <p class="field-help">5 à 10 % suffit pour prendre surtout du muscle si tu t’entraînes. Plus, tu prends plus vite, mais davantage de gras. Les propositions de la semaine évitent alors les soirs légers et ajoutent une collation les jours où il manque des calories.</p>` : ''}
        ${s.goal === 'maintien' ? '<p class="field-help">Ton objectif est ta dépense estimée. Le Bilan te dit si ton poids reste stable, et de combien ajuster sinon.</p>' : ''}
        <label class="field"><span>Protéines (g par kg de poids)</span><input name="proteinPerKg" inputmode="decimal" value="${esc(calc.numInput(s.proteinPerKg))}"></label>
        <p class="field-help">1,6 à 2,2 g/kg est la fourchette usuelle quand on fait de la musculation : la partie haute en période de perte de poids, 1,6 à 2 g/kg suffit pour maintenir ou prendre.</p>
        <label class="field"><span>Objectif de calories imposé (facultatif)</span><input name="kcalOverride" inputmode="numeric" value="${esc(s.kcalOverride ?? '')}" placeholder="Calcul automatique"></label>
        <button class="btn primary" type="submit">Enregistrer</button>
      </form>
      ${tg.ready ? `<section class="block soft target-box">
        <p class="block-title">Ton objectif par jour</p>
        <div class="figures compact">
          <div class="figure"><span class="fig-value">${calc.fmt0(tg.kcal)}<small>kcal</small></span><span class="fig-label">calories</span></div>
          <div class="figure"><span class="fig-value">${calc.fmt0(tg.p)}<small>g</small></span><span class="fig-label">protéines</span></div>
          <div class="figure"><span class="fig-value">${calc.fmt0(tg.c)}<small>g</small></span><span class="fig-label">glucides</span></div>
          <div class="figure"><span class="fig-value">${calc.fmt0(tg.f)}<small>g</small></span><span class="fig-label">lipides</span></div>
        </div>
        ${tg.tdee ? `<p class="fine">Dépense estimée : ${calc.fmt0(tg.tdee)} kcal par jour (métabolisme de base ${calc.fmt0(tg.bmr)} kcal, formule de Mifflin-St Jeor, multiplié par ton niveau d’activité). C’est une estimation : si ton poids ne bouge pas comme prévu après 2 à 3 semaines, ajuste de 100 à 200 kcal.</p>` : ''}
      </section>` : ''}`;
  };

  view.addEventListener('click', async (e) => {
    if (e.target.closest('[data-weigh]')) {
      save();
      if (await weightSheet()) draw();
      return;
    }
    const g = e.target.closest('[data-goal]');
    if (g) {
      save();
      calc.saveSettings({ goal: g.dataset.goal });
      draw();
    }
  });
  view.addEventListener('input', (e) => {
    if (e.target.name === 'deficit') e.target.closest('label').querySelector('span').textContent = `Déficit : ${e.target.value} % sous ta dépense`;
    if (e.target.name === 'surplus') e.target.closest('label').querySelector('span').textContent = `Surplus : ${e.target.value} % au-dessus de ta dépense`;
  });
  const save = () => {
    const f = formData(view.querySelector('[data-form]'));
    const s = calc.settings();
    const w = f.weight === undefined ? s.profile.weight : calc.parseNum(f.weight);
    if (f.weight !== undefined && w >= 25 && w <= 400 && !calc.weightSeries().length) store.saveWeight(calc.localDay(), w);
    calc.saveSettings({
      profile: {
        ...s.profile,
        sex: f.sex || null,
        age: calc.parseNum(f.age),
        height: calc.parseNum(f.height),
        weight: w,
        activity: calc.parseNum(f.activity),
      },
      deficit: f.deficit ? Number(f.deficit) : s.deficit,
      surplus: f.surplus ? Number(f.surplus) : s.surplus,
      proteinPerKg: calc.parseNum(f.proteinPerKg) || s.proteinPerKg,
      kcalOverride: calc.parseNum(f.kcalOverride),
    });
  };
  view.addEventListener('submit', (e) => {
    e.preventDefault();
    save();
    toast('Profil enregistré.');
    draw();
  });
  draw();
}

// ---------- Préférences ----------
const PRESETS = [
  { id: 'creatine', name: 'Créatine', dose: '1 scoop' },
  { id: 'whey', name: 'Shaker de whey', dose: '30 g', food: 'whey', qty: 30 },
  { name: 'Vitamine D', dose: '1 gélule' },
  { name: 'Magnésium', dose: '1 gélule' },
  { name: 'Oméga 3', dose: '1 capsule' },
];

function customRow(c) {
  const ing = c.food ? food.ingredient(c.food) : null;
  const unit = ing?.unit === 'pc' ? 'pièce(s)' : ing?.unit === 'ml' ? 'ml' : 'g';
  return `<div class="custom-habit" data-custom-id="${esc(c.id)}" data-food="${esc(ing ? c.food : '')}">
    <div class="ch-main">
      <label class="field"><span>Nom</span><input data-cname maxlength="40" value="${esc(c.name)}" placeholder="Ex. : Vitamine D"></label>
      <label class="field"><span>Dose</span><input data-cdose maxlength="30" value="${esc(c.dose)}" placeholder="Ex. : 1 gélule"></label>
      <button type="button" class="icon-btn" data-hdel aria-label="Retirer ce rappel">${icon('trash')}</button>
    </div>
    <div class="ch-food">
      ${ing ? `<span class="ch-label">Compté dans ta journée :</span>
        <button type="button" class="chip is-on" data-hfood>${esc(ing.name)}</button>
        <input data-cqty inputmode="decimal" value="${esc(calc.numInput(c.qty))}" aria-label="Quantité par prise"><span class="ch-unit">${unit} par prise</span>
        <button type="button" class="link-btn" data-hfood-off>Ne pas compter</button>`
      : '<button type="button" class="link-btn" data-hfood>+ Compter dans mes calories (whey, gainer…)</button>'}
    </div>
  </div>`;
}

function readCustom(view) {
  return [...view.querySelectorAll('[data-custom-id]')].map((row) => {
    const out = { id: row.dataset.customId, name: row.querySelector('[data-cname]').value.trim(), dose: row.querySelector('[data-cdose]').value.trim() };
    const q = calc.parseNum(row.querySelector('[data-cqty]')?.value);
    if (row.dataset.food && q) { out.food = row.dataset.food; out.qty = q; }
    return out;
  }).filter((x) => x.name).slice(0, 10);
}

export function renderPrefs(view, ctx) {
  const draw = () => {
    const s = calc.settings();
    view.innerHTML = `
      ${ctx.pageHead('Préférences des menus', { back: '/plus' })}
      <form class="form" data-form>
        <h2 class="block-title">Repas à prévoir</h2>
        <label class="switch"><input type="checkbox" name="petitdej" ${s.slots.petitdej ? 'checked' : ''}><span>Petit-déjeuner chaque jour<small>Désactivé, tu peux toujours en ajouter un depuis la semaine, le jour où tu en prends un.</small></span></label>
        <label class="switch"><input type="checkbox" name="collation" ${s.slots.collation ? 'checked' : ''}><span>Collation chaque jour<small>Proposée les jours où il manque des calories pour atteindre l’objectif. Désactivée, tu l’ajoutes à la main.</small></span></label>
        <label class="switch"><input type="checkbox" name="batch" ${s.batch ? 'checked' : ''}><span>Cuisiner 2 portions le soir<small>Gamelle te propose ensuite de garder la seconde pour le lendemain midi. Rien n’est ajouté sans ton accord.</small></span></label>

        <h2 class="block-title">Rappels du jour</h2>
        <p class="field-help">Ce que tu veux prendre chaque jour : créatine, whey, vitamines, un médicament… Chaque rappel a sa pastille dans la carte « Aujourd’hui » de l’écran Semaine, avec sa série de jours. Un rappel lié à un aliment (ta whey, par exemple) compte dans tes calories et protéines à chaque prise. 10 au maximum.</p>
        <div class="custom-habits" data-custom>${s.habits.custom.length ? s.habits.custom.map(customRow).join('') : '<p class="empty" data-custom-empty>Aucun rappel pour l’instant.</p>'}</div>
        <button type="button" class="btn small" data-hadd>${icon('add')} Ajouter un rappel</button>
        <div class="chips tight ch-presets" data-presets><span class="ch-label">Idées :</span>${PRESETS.map((p, i) => `<button type="button" class="chip" data-preset="${i}">${icon('add')} ${esc(p.name)}</button>`).join('')}</div>

        <h2 class="block-title">Petit budget</h2>
        <label class="switch"><input type="checkbox" name="serre" ${s.serre ? 'checked' : ''}><span>Petit budget maintenant<small>Les propositions privilégient des plats équilibrés au plus bas prix (autour de 1,50 à 2 € la portion), et ce que tu as déjà à la maison. Pas de versions maison.</small></span></label>
        <label class="switch"><input type="checkbox" name="serreAuto" ${s.serreAuto ? 'checked' : ''}><span>Automatique en fin de mois<small>Les 10 derniers jours de chaque mois.</small></span></label>

        <h2 class="block-title">Propositions</h2>
        <label class="field"><span>Temps de cuisine maximum en semaine (min)</span><input name="weekdayTime" inputmode="numeric" value="${esc(s.weekdayTime)}"></label>
        <div class="field-row">
          <label class="field"><span>Versions maison par semaine, au plus</span><input name="plaisir" inputmode="numeric" value="${esc(s.plaisir)}"></label>
          <label class="field"><span>Repas légers par semaine</span><input name="leger" inputmode="numeric" value="${esc(s.leger)}"></label>
        </div>
        <p class="field-help">Les versions maison de tes commandes (burger, tikka, pizza…) tombent de préférence le vendredi ou le samedi soir, et pas toutes les semaines.</p>

        <fieldset class="field"><legend>Matériel</legend><div class="checks">
          ${Object.entries(food.EQUIP_LABELS).map(([k, l]) => `<label class="switch"><input type="checkbox" name="eq-${k}" ${s.equip[k] !== false ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}
        </div></fieldset>
        <label class="switch"><input type="checkbox" name="preferMc" ${s.preferMc ? 'checked' : ''}><span>Afficher d’abord la version Monsieur Cuisine<small>Quand une recette en a une.</small></span></label>

        <h2 class="block-title">Aliments à éviter</h2>
        <div class="chips">${s.exclude.map((id) => `<button type="button" class="chip is-on" data-unexclude="${esc(id)}">${esc(food.ingredient(id)?.name || id)} ${icon('close')}</button>`).join('')}
          <button type="button" class="chip" data-exclude>${icon('add')} Ajouter</button></div>

        <h2 class="block-title">Commandes</h2>
        <label class="switch"><input type="checkbox" name="compare" data-compare ${s.compare ? 'checked' : ''}><span>Comparer avec mes commandes en livraison<small>Affiche ce que tu économises en cuisinant plutôt qu’en commandant (Uber Eats, Deliveroo…), dans la Semaine et le Bilan. Désactivé, Gamelle n’en parle pas.</small></span></label>
        <div data-compare-fields ${s.compare ? '' : 'hidden'}>
        <p class="field-help">Mets ton rythme d’avant Gamelle.</p>
        <div class="field-row">
          <label class="field"><span>Panier moyen (€)</span><input name="uberAvg" inputmode="decimal" value="${esc(calc.numInput(s.uber.avg))}"></label>
          <label class="field"><span>Commandes par semaine</span><input name="uberPerWeek" inputmode="decimal" value="${esc(calc.numInput(s.uber.perWeek))}"></label>
        </div>
        <label class="field"><span>Calories d’une commande (estimation)</span><input name="uberKcal" inputmode="numeric" value="${esc(s.uber.kcal)}"></label>
        <label class="field"><span>Début du suivi des économies</span><input type="date" name="start" value="${esc(s.start || '')}"></label>
        </div>

        <h2 class="block-title">Cuisine</h2>
        <label class="switch"><input type="checkbox" name="wakeLock" ${s.wakeLock ? 'checked' : ''}><span>Garder l’écran allumé en mode cuisine</span></label>
        <label class="switch"><input type="checkbox" name="sound" ${s.sound ? 'checked' : ''}><span>Sonnerie des minuteurs</span></label>
        <button class="btn primary" type="submit">Enregistrer</button>
      </form>`;
  };
  const save = () => {
    const f = formData(view.querySelector('[data-form]'));
    const s = calc.settings();
    calc.saveSettings({
      slots: { petitdej: f.petitdej, collation: f.collation },
      batch: f.batch,
      habits: { custom: readCustom(view) },
      serre: f.serre,
      serreAuto: f.serreAuto,
      compare: f.compare,
      weekdayTime: calc.parseNum(f.weekdayTime) || s.weekdayTime,
      plaisir: calc.parseNum(f.plaisir) ?? s.plaisir,
      leger: calc.parseNum(f.leger) ?? s.leger,
      equip: Object.fromEntries(Object.keys(food.EQUIP_LABELS).map((k) => [k, f[`eq-${k}`]])),
      preferMc: f.preferMc,
      uber: { avg: calc.parseNum(f.uberAvg) ?? s.uber.avg, perWeek: calc.parseNum(f.uberPerWeek) ?? s.uber.perWeek, kcal: calc.parseNum(f.uberKcal) ?? s.uber.kcal },
      start: f.start || null,
      wakeLock: f.wakeLock,
      sound: f.sound,
    });
  };
  view.addEventListener('change', (e) => {
    if (e.target.matches('[data-compare]')) view.querySelector('[data-compare-fields]').hidden = !e.target.checked;
  });
  view.addEventListener('click', async (e) => {
    const box = view.querySelector('[data-custom]');
    const addRow = (c) => {
      box.querySelector('[data-custom-empty]')?.remove();
      if (box.querySelectorAll('[data-custom-id]').length >= 10) { toast('10 rappels au maximum.'); return null; }
      box.insertAdjacentHTML('beforeend', customRow(c));
      return box.lastElementChild;
    };
    if (e.target.closest('[data-hadd]')) {
      addRow({ id: store.uuid(), name: '', dose: '' })?.querySelector('[data-cname]').focus();
      return;
    }
    const pr = e.target.closest('[data-preset]');
    if (pr) {
      const p = PRESETS[Number(pr.dataset.preset)];
      const taken = new Set([...box.querySelectorAll('[data-custom-id]')].map((r) => r.dataset.customId));
      const pid = p.id && !taken.has(p.id) ? p.id : store.uuid();
      addRow({ ...p, id: pid });
      return;
    }
    const del = e.target.closest('[data-hdel]');
    if (del) {
      del.closest('[data-custom-id]').remove();
      return;
    }
    const off = e.target.closest('[data-hfood-off]');
    if (off) {
      const row = off.closest('[data-custom-id]');
      const cur = readCustom({ querySelectorAll: () => [row] })[0] || { id: row.dataset.customId, name: '', dose: '' };
      delete cur.food; delete cur.qty;
      row.outerHTML = customRow({ ...cur, name: row.querySelector('[data-cname]').value, dose: row.querySelector('[data-cdose]').value });
      return;
    }
    const hf = e.target.closest('[data-hfood]');
    if (hf) {
      const row = hf.closest('[data-custom-id]');
      const fid = await pickIngredient();
      if (!fid) return;
      const ing = food.ingredient(fid);
      const qty = calc.parseNum(row.querySelector('[data-cqty]')?.value) || (ing?.unit === 'pc' ? 1 : 30);
      row.outerHTML = customRow({ id: row.dataset.customId, name: row.querySelector('[data-cname]').value, dose: row.querySelector('[data-cdose]').value, food: fid, qty });
      return;
    }
    const u = e.target.closest('[data-unexclude]');
    if (u) {
      save();
      calc.saveSettings({ exclude: calc.settings().exclude.filter((x) => x !== u.dataset.unexclude) });
      return draw();
    }
    if (e.target.closest('[data-exclude]')) {
      save();
      const id = await pickIngredient();
      if (id) calc.saveSettings({ exclude: [...new Set([...calc.settings().exclude, id])] });
      draw();
    }
  });
  view.addEventListener('submit', (e) => {
    e.preventDefault();
    save();
    toast('Préférences enregistrées.');
    ctx.go('/plus');
  });
  draw();
}

// ---------- Aliments et prix ----------
export function renderPrices(view, ctx) {
  renderAliments(view, ctx, { back: '/plus' });
}

// ---------- Compte ----------
export function renderAccount(view, ctx) {
  let email = '';
  // avant onStatus : il rappelle tout de suite, et l'écran a besoin de ce format
  const dt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });
  const unsub = sync.onStatus(() => {
    if (view.isConnected && !view.querySelector('input:focus')) draw();
  });
  ctx.onCleanup(unsub);

  function draw() {
    const st = sync.state;
    let body = '';
    if (!sync.isConfigured()) {
      body = `<section class="block soft"><h2 class="block-title">Synchronisation non configurée</h2>
        <p>Tes données sont enregistrées uniquement sur cet appareil. Pour les retrouver partout, renseigne l’adresse et la clé de ton projet Supabase dans <code>config.js</code>, comme expliqué dans le guide.</p></section>`;
    } else if (sync.isSignedIn()) {
      body = `<section class="block">
        <dl class="kv">
          <div><dt>Compte</dt><dd>${esc(st.email || '')}</dd></div>
          <div><dt>État</dt><dd>${esc({ ok: 'Synchronisé', syncing: 'Synchronisation en cours', offline: 'Hors ligne', error: 'Erreur' }[st.status] || st.status)}</dd></div>
          <div><dt>Dernière synchro</dt><dd>${st.lastSync ? esc(dt.format(st.lastSync)) : '–'}</dd></div>
          <div><dt>Modifications en attente</dt><dd>${store.pendingCount()}</dd></div>
        </dl>
        ${st.error ? `<p class="error-text">${esc(st.error)}</p>` : ''}
        <div class="row-actions">
          <button class="btn primary" data-sync>${icon('sync')}<span>Synchroniser maintenant</span></button>
          <button class="btn" data-out>Se déconnecter</button>
        </div>
        <p class="block-sub">Téléphone perdu ou prêté ? « Se déconnecter partout » ferme ta session sur tous tes appareils, celui-ci compris, dans Gamelle comme dans Fonte.</p>
        <div class="row-actions"><button class="btn danger-ghost" data-out-all>Se déconnecter partout</button></div></section>
        <form class="block form" data-pass>
          <h2 class="block-title">Changer mon mot de passe</h2>
          <input type="email" name="email" autocomplete="username" value="${esc(st.email || '')}" hidden>
          <label class="field"><span>Nouveau mot de passe</span><input type="password" name="p1" autocomplete="new-password" minlength="10" required></label>
          <label class="field"><span>Encore une fois</span><input type="password" name="p2" autocomplete="new-password" minlength="10" required></label>
          <p class="block-sub">10 caractères minimum, comme dans Fonte. Il change aussi pour Fonte, qui utilise le même compte.</p>
          <button class="btn primary" type="submit">Changer le mot de passe</button>
        </form>
        <p class="block-sub">C’est le même compte que Fonte, mais les données de Gamelle restent à part.</p>`;
    } else {
      body = `<form class="block form" data-login>
        <p>Connecte-toi avec l’email et le mot de passe de ton compte. Gamelle te demande ta connexion une fois par appareil.</p>
        <label class="field"><span>Adresse email</span><input type="email" name="email" autocomplete="username" autocapitalize="off" required value="${esc(email)}"></label>
        <label class="field"><span>Mot de passe</span><input type="password" name="password" autocomplete="current-password" required></label>
        <button class="btn primary" type="submit">Se connecter</button>
      </form>`;
    }
    view.innerHTML = `${ctx.pageHead('Compte et synchronisation', { back: '/plus' })}${body}`;
  }

  view.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (e.target.matches('[data-pass]')) {
      const f = formData(e.target);
      if (f.p1 !== f.p2) { toast('Les deux mots de passe ne sont pas identiques.', { kind: 'error', duration: 5000 }); return; }
      if (f.p1.length < 10) { toast('Le mot de passe doit faire au moins 10 caractères.', { kind: 'error', duration: 5000 }); return; }
      const btn = e.target.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        await sync.changePassword(f.p1);
        e.target.reset();
        toast('Mot de passe changé.');
      } catch (err) {
        const m = err?.message || String(err);
        let msg = 'Impossible de changer le mot de passe. Réessaie plus tard.';
        if (/different from the old|same/i.test(m)) msg = 'C’est déjà ton mot de passe actuel.';
        else if (/weak|short|at least|characters/i.test(m)) msg = 'Mot de passe trop faible : prends-en un plus long.';
        else if (/reauth|recent/i.test(m)) msg = 'Pour des raisons de sécurité, déconnecte-toi, reconnecte-toi, puis réessaie.';
        else if (/fetch|network/i.test(m)) msg = 'Pas de connexion au serveur. Réessaie avec du réseau.';
        toast(msg, { kind: 'error', duration: 6000 });
      }
      btn.disabled = false;
      return;
    }
    if (!e.target.matches('[data-login]')) return;
    const btn = e.target.querySelector('[type=submit]');
    btn.disabled = true;
    const f = formData(e.target);
    email = f.email.trim();
    try {
      await sync.signIn(email, f.password);
      toast('Connecté. Synchronisation en cours…');
      draw();
    } catch (err) {
      const m = err?.message || String(err);
      let msg = m;
      if (/invalid login credentials/i.test(m)) msg = 'Email ou mot de passe incorrect.';
      else if (/rate limit|too many/i.test(m)) msg = 'Trop de tentatives rapprochées. Attends quelques minutes.';
      else if (/fetch|network/i.test(m)) msg = 'Pas de connexion au serveur. Vérifie le réseau et l’adresse dans config.js.';
      toast(msg, { kind: 'error', duration: 6000 });
      btn.disabled = false;
    }
  });
  view.addEventListener('click', async (e) => {
    if (e.target.closest('[data-sync]')) sync.syncNow();
    if (e.target.closest('[data-out-all]')) {
      const pending = store.pendingCount();
      const ok = await confirmSheet('Se déconnecter partout', `Tous tes appareils seront déconnectés, celui-ci compris, dans Gamelle et dans Fonte (les autres au plus tard dans une heure). Il faudra te reconnecter sur chacun. ${pending
        ? `Attention : ${pending} modification${pending > 1 ? 's n’ont' : ' n’a'} pas encore été envoyée${pending > 1 ? 's' : ''} et ser${pending > 1 ? 'ont perdues' : 'a perdue'}. Les données de cet appareil seront effacées.`
        : 'Les données seront effacées de cet appareil. Elles restent dans ton compte et reviendront à la prochaine connexion.'}`, { ok: 'Se déconnecter partout', danger: true });
      if (!ok) return;
      try {
        await sync.signOut({ everywhere: true });
      } catch (err) {
        toast('Déconnexion impossible : vérifie ta connexion à Internet et réessaie.', { kind: 'error', duration: 6000 });
        return;
      }
      draw();
      return;
    }
    if (e.target.closest('[data-out]')) {
      const pending = store.pendingCount();
      const ok = await confirmSheet('Se déconnecter', pending
        ? `Attention : ${pending} modification${pending > 1 ? 's n’ont' : ' n’a'} pas encore été envoyée${pending > 1 ? 's' : ''} et ser${pending > 1 ? 'ont perdues' : 'a perdue'}. Les données de cet appareil seront effacées.`
        : 'Les données seront effacées de cet appareil. Elles restent dans ton compte et reviendront à la prochaine connexion.', { ok: 'Se déconnecter', danger: true });
      if (!ok) return;
      await sync.signOut();
      draw();
    }
  });
  draw();
}

// ---------- Nouveautés ----------
export function renderNews(view, ctx) {
  const df = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
  const seen = newsSeen();
  const seenIdx = NEWS.findIndex((n) => n.v === seen);
  view.innerHTML = `
    ${ctx.pageHead('Nouveautés', { back: '/plus' })}
    ${NEWS.map((n, i) => `<section class="block news">
      <h2 class="block-title">Version ${esc(n.v)} <small>${esc(df.format(new Date(n.date + 'T12:00:00')))}</small>${(seenIdx === -1 ? i === 0 : i < seenIdx) ? ' <span class="news-tag">nouveau</span>' : ''}</h2>
      <ul>${n.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </section>`).join('')}`;
  markNewsSeen();
}

// ---------- Installer (PWA) ----------
function standalone() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function platform() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS/.test(ua) ? 'ios-other' : 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

let installPrompt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });

const STEPS = {
  ios: ['Ouvre Gamelle dans <strong>Safari</strong>.',
    'Touche le bouton <strong>Partager</strong> (le carré avec une flèche vers le haut), en bas de l’écran, ou en haut à droite sur iPad. S’il n’apparaît pas, touche d’abord <strong>⋯</strong>.',
    'Fais défiler et touche <strong>Sur l’écran d’accueil</strong>.',
    'Laisse <strong>Ouvrir en tant qu’app web</strong> activé, puis touche <strong>Ajouter</strong>.',
    'Ouvre Gamelle depuis sa nouvelle icône, et connecte-toi une fois dans <strong>Plus > Compte et synchronisation</strong>.'],
  android: ['Ouvre Gamelle dans <strong>Chrome</strong>.',
    'Touche le menu <strong>⋮</strong> en haut à droite.',
    'Touche <strong>Installer l’application</strong> (ou <strong>Ajouter à l’écran d’accueil</strong>), puis <strong>Installer</strong>.',
    'Ouvre Gamelle depuis sa nouvelle icône, et connecte-toi une fois dans <strong>Plus > Compte et synchronisation</strong>.'],
  desktop: ['Ouvre Gamelle dans <strong>Chrome</strong> ou <strong>Edge</strong>.',
    'Clique sur l’icône d’installation à droite de la barre d’adresse (un écran avec une flèche), ou menu <strong>⋮</strong> > <strong>Caster, enregistrer et partager</strong> > <strong>Installer la page en tant qu’application</strong>.',
    'Gamelle s’ouvre dans sa propre fenêtre et apparaît dans le menu Démarrer (Windows) ou le Launchpad (Mac). Sur Mac avec Safari : menu <strong>Fichier</strong> > <strong>Ajouter au Dock</strong>.'],
};

export function renderInstall(view, ctx) {
  const pf = platform();
  const tabs = [['ios', 'iPhone'], ['android', 'Android'], ['desktop', 'Ordinateur']];
  let cur = pf === 'ios-other' ? 'ios' : pf;
  const draw = () => {
    view.innerHTML = `
      ${ctx.pageHead('Installer Gamelle', { back: '/plus' })}
      ${standalone() ? '<section class="block soft"><p><strong>C’est déjà fait :</strong> tu utilises Gamelle installée.</p></section>' : ''}
      <p class="block-sub">Une fois installée, Gamelle s’ouvre en plein écran depuis une icône, comme une app, et marche même sans réseau. Rien à télécharger dans un store.</p>
      ${pf === 'ios-other' ? '<section class="block soft"><p>Sur iPhone, l’installation passe par <strong>Safari</strong>. Copie l’adresse de cette page et ouvre-la dans Safari.</p></section>' : ''}
      ${installPrompt && cur !== 'ios' ? '<button class="btn primary block" data-install>Installer maintenant</button>' : ''}
      <div class="seg" role="tablist" aria-label="Appareil">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${k === cur}" aria-checked="${k === cur}" data-pf="${k}">${l}</button>`).join('')}</div>
      <ol class="install-steps">${STEPS[cur].map((s) => `<li>${s}</li>`).join('')}</ol>
      <p class="fine">Ton compte et tes données restent les mêmes. Si l’app installée te demande de te connecter, fais-le une fois : tout se synchronise.</p>`;
  };
  view.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-pf]');
    if (t) { cur = t.dataset.pf; draw(); return; }
    if (e.target.closest('[data-install]') && installPrompt) {
      installPrompt.prompt();
      const r = await installPrompt.userChoice.catch(() => null);
      installPrompt = null;
      if (r?.outcome === 'accepted') toast('Gamelle est installée.');
      draw();
    }
  });
  draw();
}

// ---------- Sauvegarde ----------
export function renderBackup(view, ctx) {
  view.innerHTML = `
    ${ctx.pageHead('Sauvegarde', { back: '/plus' })}
    <section class="block">
      <p class="block-sub">Un fichier avec tes repas, recettes, prix, réserves, réglages et pesées. Utile avant un changement de téléphone, ou si tu n’utilises pas la synchro.</p>
      <div class="row-actions">
        <button class="btn primary" data-export>${icon('save')} Exporter</button>
        <label class="btn file-btn">Importer un fichier<input type="file" accept="application/json,.json" data-import hidden></label>
      </div>
    </section>`;
  view.addEventListener('click', (e) => {
    if (!e.target.closest('[data-export]')) return;
    const payload = { app: 'gamelle', version: ctx.version, exported_at: new Date().toISOString(), gamelle: store.exportRows('gamelle') };
    const blob = new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gamelle-${calc.localDay()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  view.addEventListener('change', async (e) => {
    const input = e.target.closest('[data-import]');
    if (!input || !input.files[0]) return;
    try {
      const file = input.files[0];
      if (file.size > 20 * 1024 * 1024) throw new Error('fichier trop gros');
      const json = JSON.parse(await file.text());
      if (json.app !== 'gamelle') throw new Error('ce n’est pas une sauvegarde Gamelle');
      let n = store.importRows('gamelle', json.gamelle || []);
      // Anciennes sauvegardes : les pesées étaient dans une liste à part.
      for (const w of Array.isArray(json.bodyweights) ? json.bodyweights : []) {
        if (w && typeof w.day === 'string' && Number.isFinite(Number(w.weight)) && store.saveWeight(w.day, Number(w.weight))) n++;
      }
      toast(`${n} élément${n > 1 ? 's' : ''} importé${n > 1 ? 's' : ''}.`);
    } catch (err) {
      toast(`Import impossible : ${err.message}`, { kind: 'error', duration: 6000 });
    }
    input.value = '';
  });
}

// ---------- Aide ----------
const TUTOS = [
  ['1-planifier-sa-semaine', 'Planifier ta semaine', 'Proposer les repas, garder les gamelles, déplacer un plat.'],
  ['2-courses-et-cuisine', 'Courses et cuisine', 'La liste de courses, puis le plat du soir étape par étape.'],
  ['3-aujourdhui-et-resto', 'Ta journée et le resto', 'Rappels, pesée, repas au resto et craquage.'],
  ['4-bilan-et-objectif', 'Bilan et objectif', 'Dépenses, économies, calories, poids et objectif.'],
  ['5-premiers-pas', 'Premiers pas', 'Le premier lancement : ton profil, ton objectif, ta semaine.'],
  ['6-rappels-du-jour', 'Tes rappels du jour', 'Vitamines, compléments : ajouter, modifier, cocher.'],
  ['7-semaine-et-recettes', 'Ta semaine et les recettes', 'Un jour ou toute la semaine, le menu d’un repas, les plats végé.'],
  ['8-produits-du-commerce', 'Produits du commerce', 'Plats préparés, sandwichs : plusieurs produits dans un repas.'],
  ['9-importer-une-recette', 'Importer une recette', 'À partir d’une capture d’écran.'],
  ['10-assiette-avec-recette', 'Une recette dans ton assiette', 'Ta recette avec des pâtes, un œuf…'],
];

// Aide : une section repliable par thème, des phrases courtes. Le HTML ne contient que <b>.
const HELP = [
  ['Le principe', 'semaine', [
    'Gamelle prévoit tes repas de la semaine, calcule les calories, le prix et la liste de courses.',
    '<b>Proposer</b>, en haut de l’écran Semaine, remplit les repas vides selon ton objectif, ton temps de cuisine et ton matériel.',
    'Le soir, les plats sont prévus en <b>2 portions</b>. Gamelle te propose de garder la seconde pour la <b>gamelle du lendemain midi</b> : rien n’est ajouté sans ton accord.',
    'Le bandeau des 7 jours affiche un jour à la fois. <b>Tout</b> montre la semaine entière.',
    'Touche un repas pour le cuisiner, le remplacer, le déplacer ou le retirer. Dans la vue « Tout », tu peux aussi le maintenir appuyé et le faire glisser.',
  ]],
  ['Rappels du jour et pesée', 'check', [
    'Tes rappels (créatine, whey, vitamines…) se règlent dans <b>Plus > Préférences des menus</b> : ajoute, modifie ou retire ce que tu veux.',
    'Un rappel lié à un aliment, comme ta whey, compte dans tes calories et protéines à chaque prise. Le <b>+</b> à côté ajoute une prise.',
    'Tant qu’un rappel n’est pas coché, la carte « Aujourd’hui » reste jaune et un point s’affiche sur l’onglet Semaine.',
    'Note ton poids depuis la carte ou dans Bilan : une pesée par jour, idéalement le matin. Gamelle suit surtout la moyenne sur 7 jours.',
  ]],
  ['Petit-déj, desserts et gâteau', 'fork', [
    'Petit-déj et collation sont facultatifs : « + Petit-déj » ou « + Collation » sous un jour.',
    '« + Dessert » sous un midi ou un soir : un yaourt, un fruit, un carré de chocolat, en mesures à l’œil.',
    '<b>Gâteau de la semaine</b> : ses ingrédients passent une fois dans les courses, puis « Prendre » place une part au repas de ton choix.',
    '« Composer une assiette » assemble féculent, protéine, légume et sauce, sans rien peser.',
  ]],
  ['Courses, frigo et placard', 'courses', [
    'La liste additionne les ingrédients des repas prévus et arrondit aux paquets du commerce.',
    'Coche ce que tu mets dans le panier. « J’en ai » retire ce que tu as déjà.',
    '<b>Ce que j’ai</b> : coche ce qu’il y a chez toi ; « Qu’est-ce que je cuisine ? » classe les recettes selon ce qui manque.',
    '<b>Fonds de placard</b> : les achats réguliers (yaourts, huile…) reviennent chaque semaine ou chaque mois.',
  ]],
  ['Resto, commande et craquage', 'bike', [
    'Touche un repas puis « Repas libre » ou « Commande » : prix, calories et, si tu les as, protéines, glucides, lipides.',
    '« Remboursé (note de frais) » : les calories comptent, pas le prix. Le Bilan récapitule ce qu’on te doit.',
    'Un <b>craquage</b> se note depuis la carte « Aujourd’hui » ou sous un jour. Il compte dans la journée, sans jugement.',
  ]],
  ['Objectif, calories et Bilan', 'bilan', [
    'Ton objectif se règle dans <b>Plus > Profil et objectif</b> : perdre, maintenir ou prendre du poids.',
    'Le calcul part de la formule de Mifflin-St Jeor et de ton niveau d’activité. Ton poids réel sur 2 à 3 semaines reste le meilleur juge.',
    'Le Bilan montre tes dépenses, tes calories et protéines par jour, et te dit si ton poids évolue au bon rythme.',
    'Les valeurs viennent de la table Ciqual (aliments crus) et d’Open Food Facts : ce sont des ordres de grandeur.',
  ]],
  ['Budget et économies', 'wallet', [
    '<b>Petit budget</b> (bouton Proposer, ou automatique en fin de mois) : des plats équilibrés autour de 1,50 à 2 € la portion.',
    'Les prix sont des moyennes en grande surface. Le coût d’un repas ne compte que ce que tu manges.',
    'Pour voir ce que tu économises par rapport aux livraisons, coche « Comparer avec mes commandes » dans les préférences.',
  ]],
  ['Ajouter un aliment', 'search', [
    'Recettes > Aliments > « Ajouter un aliment » : cherche le produit sur Open Food Facts, par nom ou code-barres.',
    'Calories et macros se remplissent seules ; ajoute le prix si tu veux. Il faut une connexion pour la recherche.',
  ]],
  ['Gamelles et conservation', 'box', [
    'Une gamelle se garde 2 à 3 jours au frigo, dans une boîte fermée, refroidie en moins de 2 heures.',
    'Les plats marqués « Se congèle » tiennent environ 3 mois au congélateur.',
    'Réchauffe jusqu’à ce que ce soit bien chaud au cœur, et une seule fois.',
  ]],
  ['Monsieur Cuisine', 'pot', [
    'Certaines recettes ont une version Monsieur Cuisine : le mode cuisine te laisse choisir.',
    'Les réglages visent un Monsieur Cuisine Smart ou Connect. Adapte-les si ton modèle est différent.',
  ]],
];

export function renderHelp(view, ctx) {
  view.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tuto]');
    if (!b) return;
    const [id, title] = TUTOS.find((x) => x[0] === b.dataset.tuto);
    openSheet({
      title,
      body: `<video class="tuto-video" src="docs/tutos/${id}.mp4" autoplay muted loop playsinline controls preload="auto" aria-label="${esc(`Tutoriel : ${title}`)}"></video>`,
    });
  });
  view.innerHTML = `
    ${ctx.pageHead('Aide et tutoriels', { back: '/plus' })}
    <p class="block-sub">Des vidéos de moins d’une minute, sans son. Il faut une connexion pour les regarder la première fois.</p>
    <div class="list">${TUTOS.map(([id, title, desc]) => `
      <button class="list-row" data-tuto="${id}"><span class="tuto-thumb">${icon('play')}</span>
        <span class="list-main">${esc(title)}<small>${esc(desc)}</small></span>${icon('chevron', 'row-chevron')}</button>`).join('')}
      <a class="list-row" href="#/installer"><span class="tuto-thumb is-install">${icon('down')}</span>
        <span class="list-main">Installer Gamelle sur ton téléphone<small>Une icône sur l’écran d’accueil, en plein écran, même hors ligne.</small></span>${icon('chevron', 'row-chevron')}</a>
    </div>
    <h2 class="block-title help-h">Comment ça marche</h2>
    <div class="help">${HELP.map(([title, ic, items], i) => `<details class="help-item" ${i === 0 ? 'open' : ''}>
      <summary>${icon(ic)}<span>${esc(title)}</span>${icon('down', 'help-chev')}</summary>
      <ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>
    </details>`).join('')}</div>
    <p class="fine help-src">Sources des données nutritionnelles : Anses, table Ciqual 2020 ; Open Food Facts (licence ODbL) pour les aliments que tu ajoutes. Gamelle donne des estimations et ne remplace pas l’avis d’un médecin ou d’un diététicien.</p>`;
}
