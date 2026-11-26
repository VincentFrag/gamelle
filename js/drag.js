// Glisser-déposer des repas dans l'écran Semaine.
// Au doigt : maintenir le repas appuyé (un peu moins d'une demi-seconde), puis le faire glisser.
// À la souris : cliquer et faire glisser. On peut déposer sur un repas vide ou déjà prévu.

const HOLD = 380;      // ms avant que le repas se soulève, au doigt
const SLOP_TOUCH = 10; // px : au-delà, c'est un défilement, pas un appui long
const SLOP_MOUSE = 6;
const EDGE = 90;       // px du bord de l'écran où la page défile toute seule
const EDGE_BOTTOM = 130; // en bas, la barre d'onglets prend déjà de la place

// Un seul glisser à la fois. Les écouteurs de la fenêtre sont posés une fois pour toutes ;
// chaque affichage de l'écran Semaine (un nouvel élément) branche ses propres règles.
let st = null;
let move = null;
let finish = null;
let installed = false;

function install() {
  if (installed) return;
  installed = true;
  window.addEventListener('pointermove', (e) => move?.(e));
  window.addEventListener('pointerup', (e) => { if (st && e.pointerId === st.id) finish?.(true); });
  window.addEventListener('pointercancel', (e) => { if (st && e.pointerId === st.id) finish?.(false); });
  // pendant le glisser, le doigt ne fait plus défiler la page
  window.addEventListener('touchmove', (e) => { if (st?.lifted) e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') finish?.(false); });
}

export function enableMealDrag(root, { canDrag, canDrop, onDrop, onRefuse }) {
  install();
  if (st) finish?.(false);

  const slotOf = (el) => {
    const m = el?.closest?.('.meal');
    if (!m || !root.contains(m)) return null;
    const src = m.dataset.slot ? m : m.querySelector('[data-slot]');
    return src ? { el: m, day: src.dataset.day, slot: src.dataset.slot } : null;
  };

  const swallowClick = () => {
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    window.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 450);
  };

  const lift = () => {
    if (!st || st.lifted) return;
    const r = st.src.el.getBoundingClientRect();
    st.lifted = true;
    st.dx = st.x - r.left;
    st.dy = st.y - r.top;
    const g = st.src.el.cloneNode(true);
    g.classList.add('drag-ghost');
    g.removeAttribute('id');
    g.setAttribute('aria-hidden', 'true');
    g.style.width = `${r.width}px`;
    document.body.appendChild(g);
    st.ghost = g;
    st.src.el.classList.add('is-lifted');
    document.body.classList.add('is-dragging');
    navigator.vibrate?.(12);
    place();
    tick();
  };

  const place = () => {
    st.ghost.style.transform = `translate(${st.x - st.dx}px, ${st.y - st.dy}px)`;
    const hit = slotOf(document.elementFromPoint(st.x, st.y));
    const ok = hit && hit.el !== st.src.el && canDrop(st.src, hit) ? hit : null;
    if (st.over && st.over.el !== ok?.el) st.over.el.classList.remove('is-drop');
    if (ok) ok.el.classList.add('is-drop');
    st.over = ok;
  };

  // la page défile quand le doigt approche du haut ou du bas
  const tick = () => {
    if (!st?.lifted) return;
    const h = window.visualViewport?.height || window.innerHeight;
    const v = st.y < EDGE ? -(EDGE - st.y) / 4 : st.y > h - EDGE_BOTTOM ? (st.y - (h - EDGE_BOTTOM)) / 4 : 0;
    if (v) {
      window.scrollBy(0, Math.max(-22, Math.min(22, v)));
      place();
    }
    st.raf = requestAnimationFrame(tick);
  };

  const end = (drop) => {
    if (!st) return;
    clearTimeout(st.timer);
    cancelAnimationFrame(st.raf);
    const { lifted, src, over, ghost } = st;
    st = null;
    if (!lifted) return;
    ghost.remove();
    src.el.classList.remove('is-lifted');
    over?.el.classList.remove('is-drop');
    document.body.classList.remove('is-dragging');
    swallowClick();
    if (drop && over) onDrop(src, over);
  };

  root.addEventListener('pointerdown', (e) => {
    if (st || e.button > 0) return;
    const src = slotOf(e.target);
    if (!src || !src.el.matches('button.meal')) return;
    const why = canDrag(src);
    if (why !== true) {
      // appui long sur un repas qu'on ne peut pas déplacer : on dit pourquoi
      if (e.pointerType !== 'mouse' && why) {
        const t = setTimeout(() => { onRefuse?.(why); swallowClick(); }, HOLD);
        const stop = () => { clearTimeout(t); root.removeEventListener('pointerup', stop); root.removeEventListener('pointercancel', stop); root.removeEventListener('pointermove', far); };
        const x0 = e.clientX; const y0 = e.clientY;
        const far = (ev) => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > SLOP_TOUCH) stop(); };
        root.addEventListener('pointerup', stop);
        root.addEventListener('pointercancel', stop);
        root.addEventListener('pointermove', far);
      }
      return;
    }
    st = { src, id: e.pointerId, touch: e.pointerType !== 'mouse', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, lifted: false };
    if (st.touch) st.timer = setTimeout(lift, HOLD);
  });

  const onMove = (e) => {
    if (!st || e.pointerId !== st.id) return;
    st.x = e.clientX;
    st.y = e.clientY;
    if (!st.lifted) {
      const d = Math.hypot(st.x - st.x0, st.y - st.y0);
      if (st.touch && d > SLOP_TOUCH) end(false);
      else if (!st.touch && d > SLOP_MOUSE) lift();
      return;
    }
    place();
  };
  root.addEventListener('pointerdown', () => { move = onMove; finish = end; }, { capture: true });
  root.addEventListener('contextmenu', (e) => { if (st || e.target.closest?.('.meal')) e.preventDefault(); });

  return () => end(false);
}
