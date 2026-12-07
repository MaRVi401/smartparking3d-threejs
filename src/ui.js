import * as THREE from "three";
import { RATES, SPEEDS } from "./config.js";
import {
  state,
  subscribe,
  emit,
  clearSaved,
  fmtIDR,
  fmtDuration,
  fmtClock,
  fmtDate,
  fmtHM,
  fmtStamp,
  calcFee,
  randomPlate,
} from "./state.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const TYPE_ICON = { car: "🚗", moto: "🏍️" };
const TYPE_LABEL = { car: "Mobil", moto: "Motor" };
const SLOT_STATUS = { free: "Kosong", occupied: "Terisi", closed: "Ditutup" };

export function createUI({ objs, sim, cameraRig, env, ctx }) {
  let selection = null;
  let following = false;
  let formType = "car";
  let search = "";
  let dirty = true;
  let acc = 0;
  let lastSig = {};
  let receiptTimer = 0;
  let prevSpeed = 60;

  subscribe(() => {
    dirty = true;
  });

  /* ---------- Toast & tooltip ---------- */
  function toast(msg, kind = "info") {
    const box = $("#toasts");
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = msg;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 300);
    }, 3400);
  }

  const tip = $("#tooltip");
  function showTooltip(html, x, y) {
    tip.innerHTML = html;
    tip.hidden = false;
    const w = tip.offsetWidth;
    tip.style.left = `${Math.min(x + 16, window.innerWidth - w - 10)}px`;
    tip.style.top = `${y + 16}px`;
  }
  const hideTooltip = () => {
    tip.hidden = true;
  };

  function hoverHTML(res) {
    if (res.kind === "vehicle") {
      const r = state.vehicles.get(res.id);
      if (!r) return null;
      const extra = r.entryTime
        ? `${fmtDuration(state.simTime - r.entryTime)} · ${fmtIDR(calcFee(r.type, state.simTime - r.entryTime))}`
        : "Menuju slot…";
      return `<b>${esc(r.plate)}</b><span>${TYPE_LABEL[r.type]} · Slot ${r.slotId}</span><span>${extra}</span>`;
    }
    if (res.kind === "slot") {
      const s = objs.slotById.get(res.id);
      const r = s.vehicleId && state.vehicles.get(s.vehicleId);
      return `<b>Slot ${s.id}</b><span>${SLOT_STATUS[s.state]}${r ? ` · ${esc(r.plate)}` : ""}</span>`;
    }
    return `<b>${esc(res.name)}</b>`;
  }

  /* ---------- Seleksi ---------- */
  function markTag(id, on) {
    const rec = state.vehicles.get(id);
    rec?.obj?.userData.tag?.element.classList.toggle("sel", on);
  }
  function applyFollow() {
    const rec =
      selection?.kind === "vehicle" ? state.vehicles.get(selection.id) : null;
    cameraRig.follow(following && rec?.obj ? rec.obj : null);
    $("#btn-follow").classList.toggle("on", following && !!rec);
  }
  function select(sel, { focus = false } = {}) {
    if (selection?.kind === "vehicle") markTag(selection.id, false);
    if (sel?.kind === "vehicle" && !state.vehicles.get(sel.id)) return;
    selection = sel;
    if (sel?.kind === "vehicle") {
      const rec = state.vehicles.get(sel.id);
      if (focus && rec.obj) cameraRig.focusOn(rec.obj.position, 13);
    } else if (sel?.kind === "slot" && focus) {
      const s = objs.slotById.get(sel.id);
      cameraRig.focusOn(new THREE.Vector3(s.x, 0, s.z), 14);
    }
    applyFollow();
    if (sel) document.body.classList.remove("hide-right");
    lastSig.insp = null;
    dirty = true;
  }
  const clearSelection = () => select(null);
  const getSelection = () => selection;
  function toggleFollow() {
    if (selection?.kind !== "vehicle") {
      toast("Pilih kendaraan dulu untuk mengikuti.", "warn");
      return;
    }
    following = !following;
    applyFollow();
    lastSig.insp = null;
  }

  /* ---------- Form masuk ---------- */
  const plateInput = $("#plate-input");
  plateInput.addEventListener("input", () => {
    plateInput.value = plateInput.value.toUpperCase();
  });
  plateInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") doEnter();
  });
  $("#btn-random-plate").addEventListener("click", () => {
    plateInput.value = randomPlate();
  });
  $("#btn-enter").addEventListener("click", () => doEnter());

  function doEnter(slotId = $("#slot-select").value || null) {
    const res = sim.enqueue({
      type: formType,
      plate: plateInput.value,
      slotId,
    });
    if (!res.ok) {
      toast(res.message, "error");
      plateInput.classList.remove("shake");
      void plateInput.offsetWidth;
      plateInput.classList.add("shake");
      return;
    }
    toast(
      `${res.vehicle.plate} masuk antrean → slot ${res.vehicle.slotId}`,
      "success",
    );
    plateInput.value = "";
    $("#slot-select").value = "";
    select({ kind: "vehicle", id: res.vehicle.id });
  }

  function setFormType(t) {
    formType = t;
    $$("#type-seg button").forEach((b) =>
      b.classList.toggle("active", b.dataset.type === t),
    );
    lastSig.slots = null;
    renderSlotSelect();
  }
  $$("#type-seg button").forEach((b) =>
    b.addEventListener("click", () => setFormType(b.dataset.type)),
  );

  function renderSlotSelect() {
    const free = objs.slots.filter(
      (s) => s.type === formType && s.state === "free",
    );
    const sig = `${formType}:${free.map((s) => s.id).join(",")}`;
    if (sig === lastSig.slots) return;
    lastSig.slots = sig;
    const sel = $("#slot-select");
    const cur = sel.value;
    sel.innerHTML =
      `<option value="">Otomatis (terdekat gerbang)</option>` +
      free.map((s) => `<option value="${s.id}">Slot ${s.id}</option>`).join("");
    if (free.some((s) => s.id === cur)) sel.value = cur;
  }

  /* ---------- Tab ---------- */
  function openTab(name) {
    $$(".tab").forEach((t) =>
      t.classList.toggle("active", t.dataset.tab === name),
    );
    $$(".tab-body").forEach((b) =>
      b.classList.toggle("active", b.id === `tab-${name}`),
    );
    document.body.classList.remove("hide-left");
    dirty = true;
  }
  $$(".tab").forEach((t) =>
    t.addEventListener("click", () => openTab(t.dataset.tab)),
  );
  const focusSearch = () => {
    openTab("vehicles");
    $("#search-input").focus();
  };
  $("#search-input").addEventListener("input", (e) => {
    search = e.target.value;
    lastSig.veh = null;
    dirty = true;
  });

  /* ---------- Daftar kendaraan ---------- */
  const vlist = $("#vehicle-list");
  function renderVehicles() {
    const q = search.trim().toLowerCase();
    const rows = [...state.vehicles.values()]
      .filter(
        (r) =>
          !q ||
          r.plate.toLowerCase().includes(q) ||
          r.slotId.toLowerCase() === q,
      )
      .sort((a, b) => a.slotId.localeCompare(b.slotId));
    const sig =
      rows.map((r) => `${r.id}${r.status}`).join("|") +
      `#${selection?.kind === "vehicle" ? selection.id : ""}#${q}`;
    if (sig !== lastSig.veh) {
      lastSig.veh = sig;
      vlist.innerHTML = rows.length
        ? rows
            .map(
              (r) => `
          <li class="vrow ${selection?.kind === "vehicle" && selection.id === r.id ? "sel" : ""}" data-id="${r.id}">
            <div><span class="plate">${esc(r.plate)}</span></div>
            <div class="fee" data-fee="${r.id}">–</div>
            <div class="meta"><span>${TYPE_ICON[r.type]} Slot ${r.slotId}</span><span data-dur="${r.id}">–</span></div>
            <button class="mini" data-exit="${r.id}" ${r.status === "parked" ? "" : "disabled"}>${r.status === "parked" ? "Keluar" : "Proses…"}</button>
          </li>`,
            )
            .join("")
        : `<li class="empty">${q ? "Tidak ada hasil." : "Belum ada kendaraan di area parkir."}</li>`;
    }
    rows.forEach((r) => {
      const d = vlist.querySelector(`[data-dur="${r.id}"]`);
      const f = vlist.querySelector(`[data-fee="${r.id}"]`);
      if (!d) return;
      if (r.entryTime) {
        const ms = state.simTime - r.entryTime;
        d.textContent = fmtDuration(ms);
        f.textContent = fmtIDR(calcFee(r.type, ms));
      } else {
        d.textContent = "Menuju slot";
        f.textContent = "–";
      }
    });
    $("#badge-vehicles").textContent = state.vehicles.size;
  }
  vlist.addEventListener("click", (e) => {
    const ex = e.target.closest("[data-exit]");
    if (ex) {
      const res = sim.requestExit(ex.dataset.exit, true);
      toast(
        res.ok ? `${res.vehicle.plate} diproses keluar` : res.message,
        res.ok ? "info" : "error",
      );
      return;
    }
    const row = e.target.closest(".vrow");
    if (row) select({ kind: "vehicle", id: row.dataset.id }, { focus: true });
  });

  /* ---------- Log ---------- */
  function renderLog() {
    const sig = `${state.log.length}:${state.log[0]?.t}:${state.log[0]?.msg}`;
    if (sig === lastSig.log) return;
    lastSig.log = sig;
    $("#log-list").innerHTML =
      state.log
        .slice(0, 80)
        .map(
          (l) =>
            `<li class="${l.type}"><time>${fmtHM(l.t)}</time><span>${esc(l.msg)}</span></li>`,
        )
        .join("") || '<li class="empty">Belum ada aktivitas.</li>';
  }

  /* ---------- Dashboard ---------- */
  const level = (p) => (p >= 85 ? "high" : p >= 60 ? "mid" : "");
  function renderStats() {
    const stat = (type) => {
      const list = objs.slots.filter((s) => s.type === type);
      const closed = list.filter((s) => s.state === "closed").length;
      const occ = list.filter((s) => s.state === "occupied").length;
      return { occ, cap: list.length - closed, total: list.length, closed };
    };
    const c = stat("car");
    const m = stat("moto");
    ["car", "moto"].forEach((t) => {
      const s = t === "car" ? c : m;
      const pct = s.cap ? (s.occ / s.cap) * 100 : 0;
      $(`#cap-${t}`).textContent =
        `${s.occ} / ${s.cap}${s.closed ? ` (+${s.closed} ditutup)` : ""}`;
      const bar = $(`#meter-${t}`);
      bar.style.width = `${pct}%`;
      bar.className = level(pct);
    });
    const occTotal = c.occ + m.occ;
    const capTotal = c.cap + m.cap;
    $("#kpi-occ").textContent =
      `${capTotal ? Math.round((occTotal / capTotal) * 100) : 0}%`;
    $("#kpi-inlot").textContent = state.vehicles.size;
    $("#kpi-in").textContent = state.counts.in;
    $("#kpi-out").textContent = state.counts.out;
    $("#kpi-revenue").textContent = fmtIDR(
      state.revenue.car + state.revenue.moto,
    );
    $("#kpi-revenue-split").textContent =
      `Mobil ${fmtIDR(state.revenue.car)} · Motor ${fmtIDR(state.revenue.moto)}`;
    $("#queue-info").innerHTML =
      `Antrean gerbang — Mobil: <b>${sim.queueSize("car")}</b> · Motor: <b>${sim.queueSize("moto")}</b>`;
    $("#btn-night").textContent = env.isNight ? "☀️ Siang" : "🌙 Malam";
    $("#btn-night").classList.toggle("on", env.isNight);
    $$("#speed-group button").forEach((b) =>
      b.classList.toggle("active", Number(b.dataset.speed) === state.speed),
    );
    $("#chk-auto").checked = state.auto;
    const sig = `${state.history.length}:${state.history.at(-1)?.t}`;
    if (sig !== lastSig.chart) {
      lastSig.chart = sig;
      drawChart();
    }
  }

  function drawChart() {
    const cv = $("#chart");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (!w) return;
    if (cv.width !== Math.round(w * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(148,163,184,.14)";
    g.fillStyle = "rgba(148,163,184,.7)";
    g.font = "9px system-ui";
    g.lineWidth = 1;
    [0, 50, 100].forEach((v) => {
      const y = h - 12 - (v / 100) * (h - 18);
      g.beginPath();
      g.moveTo(24, y);
      g.lineTo(w, y);
      g.stroke();
      g.fillText(`${v}%`, 0, y + 3);
    });
    const data = state.history;
    if (data.length < 2) {
      g.fillText("Mengumpulkan data…", 34, h / 2);
      return;
    }
    const px = (i) => 28 + (i * (w - 32)) / 59; // kapasitas 60 titik
    const y = (v) => h - 12 - (v / 100) * (h - 18);
    [
      ["car", "#38bdf8"],
      ["moto", "#2dd4bf"],
    ].forEach(([key, color]) => {
      g.beginPath();
      data.forEach((d, i) =>
        i ? g.lineTo(px(i), y(d[key])) : g.moveTo(px(i), y(d[key])),
      );
      g.strokeStyle = color;
      g.lineWidth = 2;
      g.lineJoin = "round";
      g.stroke();
      if (key === "car") {
        g.lineTo(px(data.length - 1), y(0));
        g.lineTo(px(0), y(0));
        g.closePath();
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, "rgba(56,189,248,.25)");
        grd.addColorStop(1, "rgba(56,189,248,0)");
        g.fillStyle = grd;
        g.fill();
      }
    });
  }
  window.addEventListener("resize", () => {
    lastSig.chart = null;
  });

  /* ---------- Inspector ---------- */
  const insp = $("#inspector");
  function renderInspector() {
    if (!selection) {
      insp.hidden = true;
      lastSig.insp = null;
      return;
    }
    let sig;
    let html = "";
    if (selection.kind === "vehicle") {
      const r = state.vehicles.get(selection.id);
      if (!r) {
        clearSelection();
        return;
      }
      sig = `v${r.id}${r.status}${following}${!!r.entryTime}`;
      if (sig !== lastSig.insp) {
        const busy = r.status !== "parked";
        html = `
          <div class="inspector-head"><span class="plate big">${esc(r.plate)}</span><button class="x" data-act="close">✕</button></div>
          <dl class="kv">
            <dt>Jenis</dt><dd>${TYPE_ICON[r.type]} ${TYPE_LABEL[r.type]}</dd>
            <dt>Slot</dt><dd>${r.slotId}</dd>
            <dt>Status</dt><dd>${{ queued: "Dalam antrean", entering: "Menuju slot", parked: "Terparkir", "exit-queued": "Antre keluar", exiting: "Keluar area" }[r.status]}</dd>
            <dt>Jam masuk</dt><dd>${r.entryTime ? fmtHM(r.entryTime) : "–"}</dd>
            <dt>Durasi</dt><dd data-dyn="dur">–</dd>
            <dt>Biaya saat ini</dt><dd class="accent" data-dyn="fee">–</dd>
          </dl>
          <div class="btns3">
            <button class="btn danger" data-act="exit" ${busy ? "disabled" : ""}>Keluarkan</button>
            <button class="btn" data-act="focus">Fokus</button>
            <button class="btn ${following ? "on" : ""}" data-act="follow">Ikuti</button>
          </div>`;
      }
      if (r.entryTime) {
        const ms = state.simTime - r.entryTime;
        const d = insp.querySelector("[data-dyn=dur]");
        const f = insp.querySelector("[data-dyn=fee]");
        if (d) d.textContent = fmtDuration(ms);
        if (f) f.textContent = fmtIDR(calcFee(r.type, ms));
      }
    } else {
      const s = objs.slotById.get(selection.id);
      const r = s.vehicleId && state.vehicles.get(s.vehicleId);
      sig = `s${s.id}${s.state}${s.vehicleId}`;
      if (sig !== lastSig.insp) {
        html = `
          <div class="inspector-head"><h3 style="margin:0">Slot ${s.id}</h3><button class="x" data-act="close">✕</button></div>
          <dl class="kv">
            <dt>Jenis</dt><dd>${TYPE_ICON[s.type]} ${TYPE_LABEL[s.type]}</dd>
            <dt>Status</dt><dd><span class="chip ${s.state}">${SLOT_STATUS[s.state]}</span></dd>
            ${r ? `<dt>Kendaraan</dt><dd><span class="plate">${esc(r.plate)}</span></dd>` : ""}
          </dl>
          <div class="stack">
            ${s.state === "free" ? '<button class="btn primary" data-act="park-here">Parkir kendaraan di sini</button>' : ""}
            ${r ? '<button class="btn" data-act="open-vehicle">Lihat kendaraan</button>' : ""}
            ${s.state !== "occupied" ? `<button class="btn ${s.state === "closed" ? "on" : ""}" data-act="toggle-slot">${s.state === "closed" ? "Buka slot kembali" : "Tutup slot (maintenance)"}</button>` : ""}
          </div>`;
      }
    }
    if (sig !== lastSig.insp) {
      lastSig.insp = sig;
      insp.innerHTML = html;
    }
    insp.hidden = false;
    if (selection.kind === "vehicle") markTag(selection.id, true);
    if (following) applyFollowIfNeeded();
  }
  function applyFollowIfNeeded() {
    const rec =
      selection?.kind === "vehicle" ? state.vehicles.get(selection.id) : null;
    if (rec?.obj && cameraRig.getFollow() !== rec.obj)
      cameraRig.follow(rec.obj);
  }

  insp.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "close") return clearSelection();
    if (selection?.kind === "vehicle") {
      const r = state.vehicles.get(selection.id);
      if (!r) return;
      if (act === "exit") {
        const res = sim.requestExit(r.id, true);
        toast(
          res.ok ? `${r.plate} diproses keluar` : res.message,
          res.ok ? "info" : "error",
        );
      }
      if (act === "focus" && r.obj) cameraRig.focusOn(r.obj.position, 13);
      if (act === "follow") toggleFollow();
    } else if (selection?.kind === "slot") {
      const s = objs.slotById.get(selection.id);
      if (act === "park-here") {
        setFormType(s.type);
        doEnter(s.id);
      }
      if (act === "open-vehicle" && s.vehicleId)
        select({ kind: "vehicle", id: s.vehicleId }, { focus: true });
      if (act === "toggle-slot") {
        const res = sim.toggleSlot(s.id);
        if (!res.ok) toast(res.message, "error");
      }
    }
  });

  /* ---------- Struk ---------- */
  const receipt = $("#receipt");
  function showReceipt(tx) {
    receipt.innerHTML = `
      <div class="rcpt-head"><span>STRUK PARKIR</span><button class="x" data-close>✕</button></div>
      <div class="rcpt-plate"><span class="plate big">${esc(tx.plate)}</span></div>
      <dl class="kv">
        <dt>Jenis / Slot</dt><dd>${TYPE_LABEL[tx.type]} · ${tx.slotId}</dd>
        <dt>Masuk</dt><dd>${fmtHM(tx.entryTime)}</dd>
        <dt>Keluar</dt><dd>${fmtHM(tx.exitTime)}</dd>
        <dt>Durasi</dt><dd>${fmtDuration(tx.durationMs)}</dd>
      </dl>
      <div class="rcpt-total"><span>TOTAL</span><strong>${fmtIDR(tx.fee)}</strong></div>`;
    receipt.hidden = false;
    clearTimeout(receiptTimer);
    receiptTimer = setTimeout(() => {
      receipt.hidden = true;
    }, 9000);
  }
  receipt.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) receipt.hidden = true;
  });

  /* ---------- Kontrol global ---------- */
  function setSpeed(v) {
    if (v > 0) prevSpeed = v;
    state.speed = v;
    emit();
  }
  $$("#speed-group button").forEach((b) =>
    b.addEventListener("click", () => setSpeed(Number(b.dataset.speed))),
  );
  const togglePause = () => setSpeed(state.speed === 0 ? prevSpeed : 0);

  function toggleNight() {
    env.setNight(!env.isNight);
    state.night = env.isNight;
    objs.setLogoNight?.(env.isNight);
    toast(
      env.isNight ? "Mode malam: lampu area menyala" : "Mode siang aktif",
      "info",
    );
    emit();
  }
  $("#btn-night").addEventListener("click", toggleNight);

  function toggleAuto() {
    state.auto = !state.auto;
    toast(
      state.auto ? "Lalu lintas otomatis aktif" : "Lalu lintas otomatis mati",
      "info",
    );
    emit();
  }
  $("#chk-auto").addEventListener("change", (e) => {
    if (e.target.checked !== state.auto) toggleAuto();
  });

  const labelsEl = ctx.labelRenderer.domElement;
  function toggleLabels() {
    const hide = labelsEl.classList.toggle("hide-labels");
    $("#chk-labels").checked = !hide;
  }
  $("#chk-labels").addEventListener("change", (e) =>
    labelsEl.classList.toggle("hide-labels", !e.target.checked),
  );
  $("#chk-orbit").addEventListener("change", (e) =>
    cameraRig.setAutoRotate(e.target.checked),
  );

  $$("[data-cam]").forEach((b) =>
    b.addEventListener("click", () => cameraRig.setPreset(b.dataset.cam)),
  );
  $("#btn-follow").addEventListener("click", toggleFollow);
  $("#btn-fullscreen").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  });
  $("#btn-panel-left").addEventListener("click", () =>
    document.body.classList.toggle("hide-left"),
  );
  $("#btn-panel-right").addEventListener("click", () =>
    document.body.classList.toggle("hide-right"),
  );
  if (window.innerWidth < 900) document.body.classList.add("hide-right");

  $("#tariff").innerHTML =
    "<tr><th></th><th>Jam 1</th><th>Berikutnya</th><th>Maks/hari</th></tr>" +
    Object.values(RATES)
      .map(
        (r) =>
          `<tr><td>${r.label}</td><td>${fmtIDR(r.first)}</td><td>${fmtIDR(r.next)}/jam</td><td>${fmtIDR(r.daily)}</td></tr>`,
      )
      .join("");

  $("#btn-export").addEventListener("click", () => {
    if (!state.transactions.length) {
      toast("Belum ada transaksi untuk diekspor.", "warn");
      return;
    }
    const rows = [
      [
        "Plat",
        "Jenis",
        "Slot",
        "Masuk",
        "Keluar",
        "Durasi (menit)",
        "Tarif (Rp)",
      ],
    ].concat(
      state.transactions.map((t) => [
        t.plate,
        TYPE_LABEL[t.type],
        t.slotId,
        fmtStamp(t.entryTime),
        fmtStamp(t.exitTime),
        Math.round(t.durationMs / 60000),
        t.fee,
      ]),
    );
    const csv =
      "\ufeff" +
      rows
        .map((r) =>
          r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","),
        )
        .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = `transaksi-parkir-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`${state.transactions.length} transaksi diekspor`, "success");
  });

  $("#btn-reset").addEventListener("click", () => {
    if (
      confirm(
        "Reset semua data (kendaraan, pendapatan, log)? Ini tidak bisa dibatalkan.",
      )
    ) {
      clearSaved();
      window.__noSave = true;
      location.reload();
    }
  });

  // Kontrol Modal Panduan (? di topbar, ? floating pojok kanan bawah, & keyboard)
  const helpModal = $("#help-modal");
  const openHelp = () => {
    if (helpModal) helpModal.hidden = false;
  };
  const closeHelp = () => {
    if (helpModal) helpModal.hidden = true;
  };

  $("#btn-help")?.addEventListener("click", openHelp);
  $("#btn-help-fab")?.addEventListener("click", openHelp);
  $("#btn-close-help")?.addEventListener("click", closeHelp);
  helpModal?.addEventListener("click", (e) => {
    if (e.target === helpModal) closeHelp();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      receipt.hidden = true;
      closeHelp();
      return;
    }
    if (e.target.matches("input, textarea, select")) return;
    if (e.key === "?" || (e.shiftKey && e.key === "/")) {
      e.preventDefault();
      if (helpModal) helpModal.hidden = !helpModal.hidden;
    }
  });

  /* ---------- Frame ---------- */
  let lastClock = "";
  function frame(dt) {
    const clock = fmtClock(state.simTime);
    if (clock !== lastClock) {
      lastClock = clock;
      $("#sim-clock").textContent = clock;
      $("#sim-date").textContent = fmtDate(state.simTime);
    }
    acc += dt;
    if (dirty || acc > 0.25) {
      acc = 0;
      dirty = false;
      renderSlotSelect();
      renderStats();
      renderVehicles();
      renderLog();
      renderInspector();
    }
  }

  return {
    toast,
    select,
    clearSelection,
    getSelection,
    showReceipt,
    frame,
    showTooltip,
    hideTooltip,
    hoverHTML,
    toggleNight,
    toggleAuto,
    togglePause,
    toggleLabels,
    toggleFollow,
    focusSearch,
    onVehicleRemoved(id) {
      if (selection?.kind === "vehicle" && selection.id === id) {
        following = false;
        cameraRig.follow(null);
        clearSelection();
      }
    },
    markDirty() {
      dirty = true;
    },
  };
}

export { SPEEDS };
