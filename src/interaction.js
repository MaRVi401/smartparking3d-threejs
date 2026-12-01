import * as THREE from 'three';

export function createInteraction({ ctx, objs, ui, cameraRig }) {
  const { scene, camera, renderer } = ctx;
  const el = renderer.domElement;
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let down = null;
  let hoverSlot = null;
  let raf = 0;
  let lastEvt = null;

  // Cari objek paling dekat: kendaraan > slot > objek bernama
  function resolve(hits) {
    for (const h of hits) {
      let o = h.object;
      while (o) {
        if (o.userData?.vehicleId) return { kind: 'vehicle', id: o.userData.vehicleId };
        if (o.userData?.slotId) return { kind: 'slot', id: o.userData.slotId };
        if (o.name) return { kind: 'object', name: o.name };
        o = o.parent;
      }
    }
    return null;
  }

  function pick(e) {
    const r = el.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return resolve(ray.intersectObjects(scene.children, true));
  }

  function setHoverSlot(id) {
    if (hoverSlot && hoverSlot.id !== id) { hoverSlot.fill.material.opacity = 0.16; hoverSlot = null; }
    if (id && !hoverSlot) { hoverSlot = objs.slotById.get(id); hoverSlot.fill.material.opacity = 0.36; }
  }

  function onHover(e) {
    const res = pick(e);
    setHoverSlot(res?.kind === 'slot' ? res.id : null);
    const clickable = res && res.kind !== 'object';
    el.style.cursor = clickable ? 'pointer' : 'grab';
    const html = res && res.kind !== 'object' ? ui.hoverHTML(res) : null;
    if (html) ui.showTooltip(html, e.clientX, e.clientY);
    else ui.hideTooltip();
  }

  el.addEventListener('pointermove', (e) => {
    lastEvt = e;
    if (e.buttons) { ui.hideTooltip(); return; }
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; onHover(lastEvt); });
  });
  el.addEventListener('pointerleave', () => { ui.hideTooltip(); setHoverSlot(null); });

  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; ui.hideTooltip(); });
  el.addEventListener('pointerup', (e) => {
    if (!down || e.button !== 0) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 5) return; // itu drag orbit, bukan klik
    const res = pick(e);
    if (!res) return ui.clearSelection();
    if (res.kind === 'object') { ui.toast(`Objek: ${res.name}`, 'info'); return ui.clearSelection(); }
    ui.select(res);
  });
  el.addEventListener('dblclick', (e) => {
    const res = pick(e);
    if (res && res.kind !== 'object') ui.select(res, { focus: true });
  });

  /* ---------- Shortcut keyboard ---------- */
  const CAMS = { 1: 'overview', 2: 'cars', 3: 'motos', 4: 'gate', 5: 'top' };
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t.matches?.('input, textarea, select')) {
      if (e.key === 'Escape') t.blur();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (CAMS[k]) cameraRig.setPreset(CAMS[k]);
    else if (k === 'n') ui.toggleNight();
    else if (k === 'a') ui.toggleAuto();
    else if (k === 'l') ui.toggleLabels();
    else if (k === 'f') ui.toggleFollow();
    else if (k === ' ') { e.preventDefault(); ui.togglePause(); }
    else if (k === '/') { e.preventDefault(); ui.focusSearch(); }
    else if (k === 'escape') ui.clearSelection();
  });
}
