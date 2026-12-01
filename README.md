
# SmartParking 3D

Simulasi interaktif arsitektur dan manajemen operasional parkir cerdas berbasis **Three.js** dan **Vite**. Proyek ini membangun seluruh elemen lingkungan, gerbang otomatis, sensor status slot, serta kendaraan (mobil dan motor) secara prosedural melalui kode Three.js, lengkap dengan simulasi lalu lintas, perhitungan tarif parkir, inspeksi slot *real-time*, mode siang/malam, serta ekspor data transaksi.

## Fitur Utama

* **Simulasi Alur Parkir & Gerbang Otomatis**
  * Antrean kendaraan masuk dan keluar untuk zona **Mobil** dan **Motor** dengan *waypoint navigation*, rotasi roda, dan gerakan mundur saat meninggalkan slot.
  * Palang gerbang (`barrierPivot`) dan lampu sinyal gerbang (`merah` / `hijau`) merespons otomatis saat kendaraan melintas, serta mendukung lalu lintas otomatis (*auto traffic*) maupun pemicu manual.
* **Manajemen Slot & Inspektor Real-Time**
  * Status slot (`Kosong`, `Terisi`, `Ditutup`) dengan indikator visual, *marker* berdenyut pada slot kosong, dan cincin seleksi pada objek aktif.
  * *Raycasting* untuk *hover tooltip*, klik inspeksi detail slot/kendaraan, parkir langsung ke slot tertentu, mode *maintenance* buka/tutup slot, serta *follow camera*.
* **Perhitungan Tarif & Ekspor CSV**
  * Kalkulasi biaya parkir dinamis berdasarkan jenis kendaraan (`Mobil` dan `Motor`), durasi waktu simulasi, tarif jam pertama, tarif jam berikutnya, dan batas harian.
  * Riwayat transaksi, log aktivitas, grafik okupansi berkala, struk keluar, serta ekspor transaksi ke format `.csv`.
* **Mode Siang / Malam & Preset Kamera**
  * Transisi pencahayaan halus antara mode **Siang** dan **Malam** lengkap dengan lampu jalan (`PointLight`), lampu kendaraan, dan langit berbintang.
  * *Preset* sudut pandang (`Overview`, `Mobil`, `Motor`, `Gerbang`, `Atas`), *focus* objek, *auto-rotate*, dan *shortcut* keyboard.
* **Persistensi Data Lokal**
  * Menyimpan status simulasi, transaksi, log, okupansi, dan slot tertutup ke `localStorage` browser (`smartparking3d:v2`), dengan opsi reset bersih kapan saja.

## Struktur Proyek

```text
parkiran-3d/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── cameraRig.js      # Preset kamera, fokus objek, dan mode follow
│   ├── config.js         # Konstanta tarif, jalur gerbang, warna, dan storage key
│   ├── environment.js    # Transisi siang/malam, pencahayaan, dan bintang malam
│   ├── interaction.js    # Raycasting hover/klik, tooltip, dan shortcut keyboard
│   ├── main.js           # Inisialisasi aplikasi, auto traffic, dan loop animasi
│   ├── objects.js        # Geometri prosedural lahan, gerbang, slot, lampu, dan kendaraan
│   ├── scene.js          # Scene, kamera, WebGLRenderer, CSS2DRenderer, dan OrbitControls
│   ├── simulation.js     # Antrean, jalur gerak kendaraan, gerbang, dan transaksi
│   ├── state.js          # State global, format waktu/rupiah, tarif, dan localStorage
│   ├── style.css         # Styling antarmuka overlay dan tata letak responsif
│   └── ui.js             # Panel kontrol, daftar kendaraan, grafik, inspektor, dan struk
├── index.html
├── package.json
└── README.md

```

## Menjalankan Proyek Secara Lokal

1. **Instal dependensi**
```bash
npm install

```


2. **Jalankan server pengembangan**
```bash
npm run dev

```


3. **Build untuk produksi**
```bash
npm run build

```



## Pintasan Keyboard (Shortcuts)

| Tombol | Fungsi |
| --- | --- |
| `1` – `5` | Berpindah *preset* kamera (`Overview`, `Mobil`, `Motor`, `Gerbang`, `Atas`) |
| `N` | Beralih antara mode Siang dan Malam |
| `A` | Mengaktifkan / menonaktifkan lalu lintas otomatis |
| `L` | Menampilkan / menyembunyikan label 3D (`CSS2DRenderer`) |
| `F` | Mengikuti kendaraan yang sedang dipilih |
| `Spasi` | *Pause* / lanjutkan waktu simulasi |
| `/` | Fokus ke kolom pencarian kendaraan |
| `Esc` | Menutup seleksi / struk / fokus input |

## Penyimpanan & Reset Data

Data simulasi disimpan secara lokal di browser menggunakan `localStorage` pada kunci `smartparking3d:v2`. Untuk mereset data, gunakan tombol **Reset** pada antarmuka atau hapus kunci `smartparking3d:v2` dari *Local Storage* di DevTools browser.