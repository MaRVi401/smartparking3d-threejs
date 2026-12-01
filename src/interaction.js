import * as THREE from 'three';

export function initInteraction({ camera, scene, slots, setPreset, onReleaseVehicle }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const tooltip = document.getElementById('hover-tooltip');
  const inspectorPanel = document.getElementById('inspector-panel');
  const inspTitle = document.getElementById('insp-title');
  const inspStatus = document.getElementById('insp-status');
  const inspZone = document.getElementById('insp-zone');
  const inspPlate = document.getElementById('insp-plate');
  const inspTime = document.getElementById('insp-time');
  const inspFee = document.getElementById('insp-fee');
  const btnRelease = document.getElementById('btn-insp-release');

  const hitMeshes = slots.map(s => s.hitPlane);
  let hoveredSlot = null;
  let selectedSlot = null;

  function formatRupiah(num) {
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function updateInspectorUI() {
    if (!selectedSlot) {
      inspectorPanel.classList.add('hidden');
      return;
    }

    inspectorPanel.classList.remove('hidden');
    inspTitle.textContent = `Slot ${selectedSlot.id}`;
    inspZone.textContent = selectedSlot.zoneName;

    if (selectedSlot.occupied && selectedSlot.vehicle) {
      const v = selectedSlot.vehicle;
      const elapsedSec = Math.max(1, Math.floor((Date.now() - v.parkedAt) / 1000));
      // Simulasi: setiap 10 detik nyata = 1 jam parkir agar tarif terlihat dinamis
      const simulatedHours = Math.max(1, Math.ceil(elapsedSec / 10));
      const fee = simulatedHours * selectedSlot.ratePerHour;

      inspStatus.textContent = 'Terisi';
      inspStatus.className = 'badge-status occupied';
      inspPlate.textContent = v.plate;
      inspTime.textContent = `${simulatedHours} Jam (${elapsedSec}d)`;
      inspFee.textContent = formatRupiah(fee);
      btnRelease.style.display = 'flex';
    } else if (selectedSlot.reserved) {
      inspStatus.textContent = 'Menuju Slot';
      inspStatus.className = 'badge-status occupied';
      inspPlate.textContent = selectedSlot.vehicle?.plate || '-';
      inspTime.textContent = 'Sedang Parkir...';
      inspFee.textContent = formatRupiah(selectedSlot.ratePerHour);
      btnRelease.style.display = 'none';
    } else {
      inspStatus.textContent = 'Tersedia';
      inspStatus.className = 'badge-status free';
      inspPlate.textContent = '-';
      inspTime.textContent = '-';
      inspFee.textContent = `${formatRupiah(selectedSlot.ratePerHour)} / jam`;
      btnRelease.style.display = 'none';
    }
  }

  function highlightSlot(slot, opacity) {
    if (!slot) return;
    slot.hitPlane.material.opacity = opacity;
  }

  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(hitMeshes, false);

    if (intersects.length > 0) {
      const slot = intersects[0].object.userData.slot;
      if (hoveredSlot && hoveredSlot !== slot && hoveredSlot !== selectedSlot) {
        highlightSlot(hoveredSlot, 0.0);
      }
      hoveredSlot = slot;
      if (hoveredSlot !== selectedSlot) {
        highlightSlot(hoveredSlot, 0.25);
      }

      document.body.style.cursor = 'pointer';
      tooltip.style.display = 'block';
      tooltip.style.left = `${e.clientX}px`;
      tooltip.style.top = `${e.clientY}px`;
      tooltip.innerHTML = `<strong>${slot.id}</strong> • ${
        slot.occupied ? `Terisi (${slot.vehicle.plate})` : slot.reserved ? 'Dipesan' : 'Kosong'
      }`;
    } else {
      if (hoveredSlot && hoveredSlot !== selectedSlot) {
        highlightSlot(hoveredSlot, 0.0);
      }
      hoveredSlot = null;
      document.body.style.cursor = 'default';
      tooltip.style.display = 'none';
    }
  });

  window.addEventListener('click', (e) => {
    // Abaikan klik yang mengenai elemen HUD UI
    if (e.target.closest('.glass')) return;

    if (hoveredSlot) {
      if (selectedSlot) highlightSlot(selectedSlot, 0.0);
      selectedSlot = hoveredSlot;
      highlightSlot(selectedSlot, 0.42);
      updateInspectorUI();
    } else {
      if (selectedSlot) highlightSlot(selectedSlot, 0.0);
      selectedSlot = null;
      updateInspectorUI();
    }
  });

  btnRelease.addEventListener('click', () => {
    if (selectedSlot && selectedSlot.occupied && selectedSlot.vehicle) {
      onReleaseVehicle(selectedSlot);
      updateInspectorUI();
    }
  });

  // Tombol Preset Kamera
  document.querySelectorAll('[data-cam]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      setPreset(btn.dataset.cam);
    });
  });

  return { updateInspectorUI };
}