// Premier lancement : 3 étapes (profil et objectif, rappels et habitudes, première semaine).
// Affiché une seule fois par compte (settings.onboarded), et jamais à quelqu'un qui a déjà un profil ou des repas.
import * as store from '../store.js';
import * as calc from '../calc.js';
import * as plan from '../plan.js';
import * as sync from '../sync.js';
import { esc, icon, toast, formData } from '../ui.js';

export function needsWelcome() {
  const s = calc.settings();
  if (s.onboarded) return false;
  if (calc.targets().ready || store.all('meal').length) {
    calc.saveSettings({ onboarded: true });
    return false;
  }
  return true;
}

export function renderWelcome(view, ctx) {
  let step = 0;
  const goal = () => calc.settings().goal;
  const dots = () => `<div class="wel-dots" aria-label="Étape ${step + 1} sur 3">${[0, 1, 2].map((i) => `<span class="${i === step ? 'is-on' : ''}"></span>`).join('')}</div>`;
  const draw = () => {
    const s = calc.settings();
    const p = s.profile;
    let body = '';
    if (step === 0) {
      body = `<h1 class="wel-title">Bienvenue dans Gamelle</h1>
        <p class="wel-lead">Gamelle prévoit tes repas de la semaine, ta liste de courses, tes calories et ton budget. Deux minutes pour la régler, c’est tout.</p>
        ${sync.isConfigured() && !sync.isSignedIn() ? '<p class="fine">Tu as déjà un compte ? <a href="#/compte">Connecte-toi d’abord</a> : tes réglages reviendront tout seuls.</p>' : ''}
        <form class="form" data-step>
          <h2 class="block-title">Toi</h2>
          <div class="field-row">
            <label class="field"><span>Sexe</span><select name="sex"><option value="">–</option><option value="h" ${p.sex === 'h' ? 'selected' : ''}>Homme</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Femme</option></select></label>
            <label class="field"><span>Âge</span><input name="age" inputmode="numeric" value="${esc(p.age ?? '')}"></label>
          </div>
          <div class="field-row">
            <label class="field"><span>Taille (cm)</span><input name="height" inputmode="numeric" value="${esc(p.height ?? '')}"></label>
            <label class="field"><span>Poids (kg)</span><input name="weight" inputmode="decimal" value="${esc(calc.numInput(p.weight))}"></label>
          </div>
          <label class="field"><span>Activité</span><select name="activity">${calc.ACTIVITY.map(([v, l, d]) => `<option value="${v}" ${(p.activity || 1.55) === v ? 'selected' : ''}>${esc(l)} : ${esc(d)}</option>`).join('')}</select></label>
          <fieldset class="field"><legend>Ton objectif</legend>
            <div class="seg" role="radiogroup">${[['perte', 'Perdre'], ['maintien', 'Maintenir'], ['prise', 'Prendre']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${goal() === k}" data-goal="${k}">${l}</button>`).join('')}</div>
          </fieldset>
          <p class="fine">Tu pourras tout changer plus tard dans Plus > Profil et objectif. Sans ces infos, Gamelle ne calcule pas d’objectif de calories.</p>
        </form>`;
    } else if (step === 1) {
      body = `<h1 class="wel-title">Tes habitudes</h1>
        <form class="form" data-step>
          <h2 class="block-title">Rappels du jour (facultatifs)</h2>
          <label class="switch"><input type="checkbox" name="creatine" ${s.habits.custom.some((c) => c.id === 'creatine') ? 'checked' : ''}><span>Créatine</span></label>
          <label class="switch"><input type="checkbox" name="whey" ${s.habits.custom.some((c) => c.id === 'whey') ? 'checked' : ''}><span>Shaker de whey<small>Compté dans tes calories et protéines.</small></span></label>
          <p class="fine">Vitamines, médicament… : tu ajoutes, modifies ou retires tes rappels quand tu veux dans Plus > Préférences des menus.</p>
          <h2 class="block-title">Repas</h2>
          <label class="field"><span>Temps de cuisine max en semaine (min)</span><input name="weekdayTime" inputmode="numeric" value="${esc(s.weekdayTime)}"></label>
          <label class="switch"><input type="checkbox" name="batch" ${s.batch ? 'checked' : ''}><span>Cuisiner 2 portions le soir<small>Gamelle te propose de garder la seconde pour le midi du lendemain.</small></span></label>
          <label class="switch"><input type="checkbox" name="petitdej" ${s.slots.petitdej ? 'checked' : ''}><span>Je prends un petit-déjeuner</span></label>
          <h2 class="block-title">Commandes</h2>
          <label class="switch"><input type="checkbox" name="compare" ${s.compare ? 'checked' : ''}><span>Comparer avec mes commandes en livraison<small>Pour voir ce que tu économises en cuisinant. Ton rythme de commandes se règle ensuite dans les préférences.</small></span></label>
        </form>`;
    } else {
      body = `<h1 class="wel-title">C’est prêt</h1>
        <p class="wel-lead">Gamelle peut remplir ta semaine tout de suite, selon ton objectif et ton temps de cuisine. Tu changes ensuite ce que tu veux en touchant un repas.</p>
        <button class="btn primary block" data-fill>${icon('shuffle')} Proposer ma semaine</button>
        <button class="btn block" data-empty>Commencer avec une semaine vide</button>
        <div class="list wel-links">
          <a class="list-row" href="#/aide"><span class="tuto-thumb">${icon('play')}</span><span class="list-main">Voir les tutoriels<small>7 vidéos de moins d’une minute.</small></span>${icon('chevron', 'row-chevron')}</a>
          <a class="list-row" href="#/installer"><span class="tuto-thumb is-install">${icon('down')}</span><span class="list-main">Installer sur ton téléphone<small>Une icône sur l’écran d’accueil.</small></span>${icon('chevron', 'row-chevron')}</a>
        </div>`;
    }
    view.innerHTML = `<div class="welcome">
      ${dots()}
      ${body}
      <div class="wel-nav">
        ${step > 0 ? '<button class="btn" data-prev>Retour</button>' : '<button class="btn ghost" data-skip>Passer</button>'}
        ${step < 2 ? '<button class="btn primary" data-next>Continuer</button>' : ''}
      </div>
    </div>`;
  };

  const saveStep = () => {
    const form = view.querySelector('[data-step]');
    if (!form) return;
    const f = formData(form);
    const s = calc.settings();
    if (step === 0) {
      const w = calc.parseNum(f.weight);
      if (w >= 25 && w <= 400 && !calc.weightSeries().length) store.saveWeight(calc.localDay(), w);
      calc.saveSettings({ profile: { ...s.profile, sex: f.sex || null, age: calc.parseNum(f.age), height: calc.parseNum(f.height), weight: w, activity: calc.parseNum(f.activity) } });
    } else if (step === 1) {
      calc.saveSettings({
        habits: { custom: [
          ...(f.creatine ? [s.habits.custom.find((c) => c.id === 'creatine') || { id: 'creatine', name: 'Créatine', dose: '1 scoop' }] : []),
          ...(f.whey ? [s.habits.custom.find((c) => c.id === 'whey') || { id: 'whey', name: 'Shaker de whey', dose: '30 g', food: 'whey', qty: 30 }] : []),
          ...s.habits.custom.filter((c) => c.id !== 'creatine' && c.id !== 'whey'),
        ] },
        weekdayTime: calc.parseNum(f.weekdayTime) || s.weekdayTime,
        batch: f.batch,
        slots: { ...s.slots, petitdej: f.petitdej },
        compare: f.compare,
      });
    }
  };
  const finish = (to = '/semaine') => {
    calc.saveSettings({ onboarded: true });
    ctx.go(to);
  };

  view.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goal]');
    if (g) { saveStep(); calc.saveSettings({ goal: g.dataset.goal }); draw(); return; }
    if (e.target.closest('[data-next]')) { saveStep(); step++; draw(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-prev]')) { saveStep(); step--; draw(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-skip]')) { finish(); return; }
    if (e.target.closest('[data-empty]')) { finish(); return; }
    if (e.target.closest('[data-fill]')) {
      plan.generate(calc.weekStart(calc.localDay()), 'fill');
      toast('Ta semaine est prête. Touche un repas pour le changer.');
      finish();
      return;
    }
    if (e.target.closest('a[href]')) calc.saveSettings({ onboarded: true });
  });
  draw();
}
