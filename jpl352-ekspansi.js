(() => {
  'use strict';

  const STORAGE_KEY = 'pjl352_ekspansi_v2';

  const defaultStats = {
    totalKereta: 0,
    totalKLB: 0,
    totalVVIP: 0,
    totalPenerobosDicegah: 0,
    totalGangguanDiperbaiki: 0,
    totalMogokSelesai: 0,
    rekorEndlessKereta: 0,
    bukaSemua: false
  };

  let stats = Object.assign({}, defaultStats, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));
  const simpanStats = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); } catch (_) {}
  };

  function hitungPangkat(s) {
    const n = s.totalKereta || 0;
    if (n >= 150) return 'Kepala Pos JPL 352';
    if (n >= 70) return 'Pengawas Perlintasan';
    if (n >= 30) return 'PJL Senior';
    if (n >= 10) return 'PJL Muda';
    return 'PJL Magang';
  }

  // Daftar KA Realistis GAPEKA PT KAI (Lintas Jawa)
  const NAMA_KA = [
    ['eksekutif', 'Argo Bromo Anggrek', 1, 2],
    ['eksekutif', 'Argo Wilis', 5, 6],
    ['eksekutif', 'Argo Lawu', 7, 8],
    ['eksekutif', 'Argo Dwipangga', 9, 10],
    ['eksekutif', 'Gajayana', 55, 56],
    ['eksekutif', 'Bima', 59, 60],
    ['eksekutif', 'Turangga', 65, 66],
    ['eksekutif', 'Taksaka', 67, 70],
    ['ekonomi', 'Lodaya', 91, 94],
    ['ekonomi', 'Sancaka', 97, 102],
    ['ekonomi', 'Matarmaja', 233, 234],
    ['lokal', 'Commuter Line', 581, 618],
    ['barang', 'Barang Peti Kemas', 2501, 2520],
    ['barang', 'KA BBM Pertamina', 2601, 2614]
  ];

  const KA_CEPAT_KHUSUS = [
    ['eksekutif', 'KLB Uji Kecepatan Tinggi', 9091, 9095],
    ['eksekutif', 'Argo Kilat Khusus', 9001, 9006]
  ];

  const KLB_NAMA = [
    ['eksekutif', 'KLB Inspeksi RailOne'],
    ['lokal', 'KLB Kirim Rangkaian'],
    ['barang', 'KLB Balas & Perawatan Rel']
  ];

  const formatJam = (e) => {
    e = ((e % 24) + 24) % 24;
    const t = Math.round(e * 60);
    return `${String((t / 60) | 0).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`;
  };

  // --- CSS Ringan (tanpa backdrop-filter berat) ---
  const style = document.createElement('style');
  style.textContent = `
    #eks-hud {
      position: fixed;
      bottom: 18px;
      left: 24px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      pointer-events: none;
      z-index: 5;
      max-width: min(600px, 65vw);
    }
    .eks-badge {
      background: rgba(12, 16, 19, 0.86);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 4px;
      padding: 4px 9px;
      font-size: 13px;
      font-weight: 600;
      color: #f1efe7;
    }
    .eks-badge.ok { border-color: #2ea043; color: #7ee787; }
    .eks-badge.warn { border-color: #f2b90c; color: #f2b90c; }
    .eks-badge.danger { border-color: #f85149; background: rgba(196, 35, 28, 0.92); color: #fff; }
    #eks-shortcut {
      position: fixed;
      bottom: 18px;
      right: 24px;
      background: rgba(12, 16, 19, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 4px;
      padding: 5px 10px;
      font-size: 12px;
      color: #c9ccc6;
      pointer-events: none;
      z-index: 5;
      text-align: right;
    }
    #eks-shortcut b { color: #f2b90c; }
    #eks-senter {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 3;
      background: radial-gradient(circle at 50% 50%, rgba(255, 248, 220, 0.22) 0%, rgba(255, 248, 220, 0.06) 24%, rgba(0, 0, 0, 0) 52%);
      display: none;
    }
    #eks-padam {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 2;
      background: rgba(5, 8, 12, 0.54);
      display: none;
    }
    #eks-3d-label {
      position: fixed;
      top: calc(50% + 44px);
      left: 50%;
      transform: translateX(-50%);
      background: rgba(12, 16, 19, 0.9);
      border: 1px solid #f2b90c;
      color: #f1efe7;
      padding: 5px 12px;
      border-radius: 4px;
      font-size: 14px;
      font-weight: 600;
      pointer-events: none;
      z-index: 6;
      display: none;
      white-space: nowrap;
    }
    /* HT 3D-Style Ringan & Anti-Crash di Tangan Kanan Bawah */
    #eks-ht-view {
      position: fixed;
      right: 48px;
      bottom: -240px;
      width: 112px;
      pointer-events: none;
      z-index: 6;
      transition: bottom 0.22s ease;
    }
    #eks-ht-view.aktif { bottom: 54px; }
    .eks-ht-ant {
      width: 10px;
      height: 76px;
      background: #1b1f23;
      border-radius: 4px 4px 0 0;
      margin-left: 84px;
      box-shadow: inset -2px 0 0 #0d0f12;
    }
    .eks-ht-body {
      background: linear-gradient(145deg, #2b3137, #171b1f);
      border: 2px solid #3a424a;
      border-radius: 10px;
      padding: 10px;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.6);
    }
    .eks-ht-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
      font-size: 10px;
      color: #aeb4b2;
      font-weight: 700;
    }
    #eks-ht-led {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #2b3137;
      border: 1px solid #111;
    }
    #eks-ht-led.rx {
      background: #3fb950;
      box-shadow: 0 0 8px #3fb950;
    }
    .eks-ht-lcd {
      background: #1d3626;
      border: 1px solid #0e1c13;
      border-radius: 4px;
      padding: 6px;
      font-family: Consolas, monospace;
      font-size: 11px;
      color: #8ee6a2;
      line-height: 1.3;
      margin-bottom: 8px;
    }
    .eks-ht-spk {
      height: 36px;
      background: repeating-linear-gradient(0deg, #111 0, #111 2px, transparent 2px, transparent 5px);
      border-radius: 4px;
      opacity: 0.7;
    }
    .eks-panel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 14px 0; }
    .eks-stat-box { background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 5px; padding: 10px 12px; }
    .eks-stat-box small { display: block; color: #aeb4b2; font-size: 12px; }
    .eks-stat-box strong { font-size: 24px; color: #f2b90c; font-variant-numeric: tabular-nums; }
    .eks-btn-accent { background: #1f6feb !important; color: #fff !important; }
  `;
  document.head.appendChild(style);

  const hudEl = document.querySelector('#hud');
  const eksHud = document.createElement('div');
  eksHud.id = 'eks-hud';
  const eksShortcut = document.createElement('div');
  eksShortcut.id = 'eks-shortcut';
  eksShortcut.innerHTML = 'Alat Petugas: <b>T</b> HT &nbsp;|&nbsp; <b>Q</b> Semboyan 3 &nbsp;|&nbsp; <b>F</b> Peluit &nbsp;|&nbsp; <b>L</b> Senter &nbsp;|&nbsp; <b>Tab</b> Jadwal';
  const eksSenter = document.createElement('div');
  eksSenter.id = 'eks-senter';
  const eksPadam = document.createElement('div');
  eksPadam.id = 'eks-padam';
  const eks3dLabel = document.createElement('div');
  eks3dLabel.id = 'eks-3d-label';
  const eksHtView = document.createElement('div');
  eksHtView.id = 'eks-ht-view';
  eksHtView.innerHTML = `
    <div class="eks-ht-ant"></div>
    <div class="eks-ht-body">
      <div class="eks-ht-top"><span>KAI-HT</span><span id="eks-ht-led"></span></div>
      <div class="eks-ht-lcd" id="eks-ht-lcd">CH 01 PPKA<br>SIAGA</div>
      <div class="eks-ht-spk"></div>
    </div>`;

  if (hudEl) {
    hudEl.appendChild(eksPadam);
    hudEl.appendChild(eksSenter);
    hudEl.appendChild(eks3dLabel);
    hudEl.appendChild(eksHtView);
    hudEl.appendChild(eksHud);
    hudEl.appendChild(eksShortcut);
  }
  const htLedEl = document.querySelector('#eks-ht-led');
  const htLcdEl = document.querySelector('#eks-ht-lcd');

  // --- Singleton AudioContext (mencegah crash max AudioContext) ---
  let sharedAudioCtx = null;
  function getAudioCtx(suara) {
    if (suara?.c) return suara.c;
    if (!sharedAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) sharedAudioCtx = new AC();
    }
    return sharedAudioCtx;
  }

  let peluitCooldown = 0;
  function bunyikanPeluit(suara) {
    try {
      const ctx = getAudioCtx(suara);
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator(), osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator(), lfoGain = ctx.createGain(), gain = ctx.createGain();
      osc1.type = 'sine'; osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(2850, now); osc2.frequency.setValueAtTime(3120, now);
      lfo.frequency.setValueAtTime(36, now); lfoGain.gain.setValueAtTime(140, now);
      lfo.connect(lfoGain); lfoGain.connect(osc1.frequency); lfoGain.connect(osc2.frequency);
      const vol = ((window.UJI?.A?.vol ?? 90) / 100) * 0.2;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.04);
      gain.gain.setValueAtTime(vol, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      osc1.connect(gain); osc2.connect(gain); gain.connect(ctx.destination);
      osc1.start(now); osc2.start(now); lfo.start(now);
      osc1.stop(now + 0.58); osc2.stop(now + 0.58); lfo.stop(now + 0.58);
    } catch (_) {}
  }

  function bunyiRadioHT(suara, roger = false) {
    try {
      const ctx = getAudioCtx(suara);
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      const vol = ((window.UJI?.A?.vol ?? 90) / 100) * 0.12;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(roger ? 1480 : 980, now);
      if (roger) osc.frequency.setValueAtTime(1860, now + 0.07);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.16);
    } catch (_) {}
  }

  function aturSuaraGenset(suara, nyala) {
    try {
      if (nyala) {
        if (state.genset.osc) return;
        const ctx = getAudioCtx(suara);
        if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(52, ctx.currentTime);
        const vol = ((window.UJI?.A?.vol ?? 90) / 100) * 0.04;
        gain.gain.setValueAtTime(vol, ctx.currentTime);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start();
        state.genset.osc = osc; state.genset.gain = gain;
      } else if (state.genset.osc) {
        state.genset.osc.stop(); state.genset.osc.disconnect();
        state.genset.gain?.disconnect();
        state.genset.osc = null; state.genset.gain = null;
      }
    } catch (_) {}
  }

  // --- State Ekspansi ---
  const state = {
    modeEndless: false,
    endlessConfig: {
      jam: 7.0,
      cuaca: 'dinamis',
      padat: 1.1,
      frekuensiKA: 'normal',
      eventAcak: true
    },
    nextSpawnT: 120,
    nextGangguanT: 190,
    nextPenerobosT: 110,
    nextCuacaT: 220,
    gangguan: null,
    penerobosAktif: null,
    senterNyala: false,
    htPegang: false,
    htBicaraT: 0,
    htCooldown: 0,
    pakaiRompi: false,
    pakaiTopi: false,
    pakaiBoot: false,
    bawaJeriken: false,
    bawaApar: false,
    bawaCone: false,
    lampuPos: true,
    kipasPos: false,
    radioMusik: false,
    fokus: 100,
    genset: { nyala: false, bbm: 100, suhu: 25, osc: null, gain: null },
    target3D: null,
    tahanKlik: false,
    kaLewatSesi: 0,
    countedIds: new Set(),
    // Cache untuk mencegah DOM thrashing (60 FPS -> 0 DOM write jika tidak berubah)
    hudTimer: 0,
    lastHudHtml: '',
    lastLabelText: '',
    lastLabelVis: false,
    lastHtRx: false
  };

  function buatDataKA(tSec, isCepat = false) {
    const arah = Math.random() < 0.5 ? 1 : -1;
    if (isCepat) {
      const [jenis, nama, minNo, maxNo] = KA_CEPAT_KHUSUS[(Math.random() * KA_CEPAT_KHUSUS.length) | 0];
      const no = `KA ${minNo + ((Math.random() * (maxNo - minNo + 1)) | 0)}`;
      return [tSec, jenis, arah, no, `${nama} ⚡`, 0, true];
    }
    const [jenis, nama, minNo, maxNo] = NAMA_KA[(Math.random() * NAMA_KA.length) | 0];
    const no = `KA ${minNo + ((Math.random() * (maxNo - minNo + 1)) | 0)}`;
    const telat = Math.random() < 0.18 ? 20 + ((Math.random() * 35) | 0) : 0;
    return [tSec, jenis, arah, no, nama, telat, false];
  }

  function intervalKA(freq) {
    if (freq === 'padat') return 75 + Math.random() * 35; // 6–8 KA/jam
    return 125 + Math.random() * 65;                      // 3–5 KA/jam
  }

  function tambahKeretaDinamis(game, tSec, isCepat = false) {
    const [t, jenis, arah, no, nama, telat] = buatDataKA(tSec, isCepat);
    const id = `eks-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const entry = {
      id, t, jenis, arah, no, nama, telat, cepat: isCepat,
      jamTulis: formatJam(game.S.jam + ((t - telat) * 6) / 3600),
      f: {}, n: { telepon: 0, tutup: 0, buka: 0, sikap: 0, catat: 0 }
    };
    game.R.push(entry);
    game.R.sort((a, b) => a.t - b.t);
    try { game.dunia.tulisJadwal(game.R.slice(-10), game.S.jam); } catch (_) {}

    if (state.endlessConfig.eventAcak && Math.random() < 0.15) {
      const tipeMogok = ['motor', 'mpv', 'truk'][(Math.random() * 3) | 0];
      game.mg.push({ r: entry, j: tipeMogok, st: 0 });
    }
    return entry;
  }

  function resetStateSesi(isEndless) {
    state.modeEndless = isEndless;
    state.gangguan = null;
    state.penerobosAktif = null;
    state.senterNyala = false;
    state.htPegang = false;
    state.htBicaraT = 0;
    state.htCooldown = 0;
    state.bawaJeriken = false;
    state.bawaApar = false;
    state.bawaCone = false;
    state.lampuPos = true;
    state.kipasPos = false;
    state.fokus = 100;
    state.genset.nyala = false;
    state.genset.bbm = 100;
    state.genset.suhu = 25;
    aturSuaraGenset(window.UJI?.suara, false);
    state.kaLewatSesi = 0;
    state.countedIds.clear();
    state.nextSpawnT = isEndless ? 130 : 999999;
    state.nextGangguanT = 170 + Math.random() * 140;
    state.nextPenerobosT = 95 + Math.random() * 90;
    state.nextCuacaT = 210 + Math.random() * 150;
    state.lastHudHtml = '';
    state.lastLabelText = '';
    state.lastLabelVis = false;
    if (eksSenter) eksSenter.style.display = 'none';
    if (eksPadam) eksPadam.style.display = 'none';
    if (eksHtView) eksHtView.classList.remove('aktif');
  }

  const waitTimer = setInterval(() => {
    if (!window.UJI || !window.UJI.game || !window.UJI.A || document.querySelector('#muat')) return;
    clearInterval(waitTimer);
    try {
      initEkspansi(window.UJI);
    } catch (e) {
      console.error('[JPL 352 Ekspansi] Gagal inisialisasi:', e);
    }
  }, 150);

  function initEkspansi(UJI) {
    const game = UJI.game;
    const menuEl = document.querySelector('#menu');
    const cam = UJI.cam;
    const posOrigin = UJI.dunia.g.position;
    const Vec3 = cam.position.constructor;

    if (stats.bukaSemua) UJI.A.buka = 99;

    // --- Bangun Model 3D Genset & Jeriken BBM (aman: clone material & BoxGeometry asli) ---
    let gensetLedMat = null;
    try {
      let boxGeo = null, baseMat = null, MeshCtor = null;
      UJI.scene.traverse((o) => {
        if (!MeshCtor && o.isMesh) MeshCtor = o.constructor;
        if (!boxGeo && o.isMesh && o.geometry?.type === 'BoxGeometry') boxGeo = o.geometry;
        if (!baseMat && o.isMesh && o.material?.isMeshStandardMaterial && !o.material.map) baseMat = o.material;
      });
      if (boxGeo && baseMat && MeshCtor) {
        const GroupCtor = UJI.dunia.g.constructor;
        const makeMat = (hex, rough = 0.5, emissive = 0x000000) => {
          const m = baseMat.clone();
          m.color.setHex(hex);
          m.roughness = rough;
          if (m.emissive) { m.emissive.setHex(emissive); m.emissiveIntensity = 0; }
          return m;
        };

        // Unit Genset 3D di samping luar pos (barat pos, mudah terlihat saat keluar pintu)
        const gensetGrp = new GroupCtor();
        const rangka = new MeshCtor(boxGeo, makeMat(0x1f2428, 0.7));
        rangka.scale.set(0.86, 0.1, 0.6); rangka.position.set(0, 0.05, 0);
        const mesin = new MeshCtor(boxGeo, makeMat(0xd49b08, 0.45));
        mesin.scale.set(0.76, 0.46, 0.5); mesin.position.set(0, 0.33, 0);
        const tangki = new MeshCtor(boxGeo, makeMat(0xb02a1e, 0.4));
        tangki.scale.set(0.68, 0.16, 0.44); tangki.position.set(0, 0.64, 0);
        const panel = new MeshCtor(boxGeo, makeMat(0x2a3036, 0.5));
        panel.scale.set(0.06, 0.32, 0.36); panel.position.set(0.39, 0.36, 0);
        gensetLedMat = makeMat(0x111111, 0.3, 0x00ff44);
        const led = new MeshCtor(boxGeo, gensetLedMat);
        led.scale.set(0.03, 0.06, 0.06); led.position.set(0.42, 0.44, 0.08);
        const knalpot = new MeshCtor(boxGeo, makeMat(0x3a3f44, 0.6));
        knalpot.scale.set(0.14, 0.22, 0.14); knalpot.position.set(-0.34, 0.52, -0.14);
        gensetGrp.add(rangka, mesin, tangki, panel, led, knalpot);
        gensetGrp.position.set(posOrigin.x - 2.25, posOrigin.y - 0.36, posOrigin.z + 0.85);
        UJI.scene.add(gensetGrp);

        // Jeriken BBM 3D warna merah di samping genset
        const jerGrp = new GroupCtor();
        const jerBody = new MeshCtor(boxGeo, makeMat(0xc4231c, 0.4));
        jerBody.scale.set(0.24, 0.34, 0.16); jerBody.position.set(0, 0.17, 0);
        const jerTutup = new MeshCtor(boxGeo, makeMat(0x181b1e, 0.5));
        jerTutup.scale.set(0.07, 0.06, 0.07); jerTutup.position.set(0.05, 0.37, 0);
        jerGrp.add(jerBody, jerTutup);
        jerGrp.position.set(posOrigin.x - 2.25, posOrigin.y - 0.36, posOrigin.z + 1.48);
        UJI.scene.add(jerGrp);
      }
    } catch (e) {
      console.warn('[JPL 352] Gagal buat mesh genset:', e);
    }

    // --- Patch game.radio (aman, tidak crash speechSynthesis) ---
    let rogerTimer = null;
    const origRadio = game.radio.bind(game);
    game.radio = function (teks, rate = 0.92) {
      try {
        bunyiRadioHT(UJI.suara, false);
        state.htBicaraT = Math.max(3.0, Math.min(8.0, teks.length * 0.07));
        if (htLcdEl) htLcdEl.innerHTML = 'CH 01 PPKA<br>RX TERIMA...';
        window.speechSynthesis?.cancel?.();
        origRadio(teks, rate);
        clearTimeout(rogerTimer);
        rogerTimer = setTimeout(() => {
          if (game.jalan) bunyiRadioHT(UJI.suara, true);
          if (htLcdEl) htLcdEl.innerHTML = 'CH 01 PPKA<br>SIAGA';
        }, Math.min(5500, teks.length * 60));
      } catch (_) {}
    };

    // --- Daftar SEMUA Objek 3D Interaktif di Dalam & Luar Pos ---
    const pPos = (lx, ly, lz) => new Vec3(posOrigin.x + lx, posOrigin.y + ly, posOrigin.z + lz);
    const objekPos3D = [
      {
        p: pPos(-1.35, 1.48, -1.32), r: 0.26,
        label: () => state.gangguan?.tipe === 'sirine' ? 'Klik / E: Reset Panel MCB (Perbaiki Sirine)' : 'Klik / E: Cek Panel MCB Listrik',
        aksi: () => {
          UJI.suara.klik(1.2);
          if (state.gangguan?.tipe === 'sirine') {
            state.gangguan = null; game.sirine = true;
            stats.totalGangguanDiperbaiki++; simpanStats();
            game.skor.bonus = (game.skor.bonus || 0) + 4;
            game.ui.pesan('MCB di-reset! Sirine kembali normal (+4 bonus).', 4, 'baik');
          } else if (state.gangguan?.tipe === 'pln') {
            game.ui.pesan('PLN sedang padam! Keluar ke samping pos untuk menyalakan Genset.', 5, 'buruk');
          } else {
            game.ui.pesan(`Tegangan MCB normal 220V. Genset: ${state.genset.nyala ? 'ON' : 'OFF'} (BBM ${Math.round(state.genset.bbm)}%).`, 4);
          }
        }
      },
      {
        p: pPos(-1.32, 0.96, -1.16), r: 0.22,
        label: () => state.pakaiTopi ? 'Klik / E: Lepas Topi Dinas PJL' : 'Klik / E: Pakai Topi Dinas PJL',
        aksi: () => {
          state.pakaiTopi = !state.pakaiTopi; UJI.suara.klik(1.0);
          game.ui.pesan(state.pakaiTopi ? 'Topi dinas PJL dipakai.' : 'Topi dinas diletakkan kembali.', 3, 'baik');
        }
      },
      {
        p: pPos(-0.98, 1.38, -1.36), r: 0.24,
        label: () => 'Klik / E: Gunakan Kotak P3K',
        aksi: () => {
          state.fokus = Math.min(100, state.fokus + 25); UJI.suara.klik(1.1);
          game.ui.pesan(`Kotak P3K digunakan. Fokus: ${Math.round(state.fokus)}%.`, 3, 'baik');
        }
      },
      {
        p: pPos(-0.66, 1.25, -1.34), r: 0.28,
        label: () => state.pakaiRompi ? 'Klik / E: Gantung Rompi Keselamatan' : 'Klik / E: Pakai Rompi Keselamatan Oranye',
        aksi: () => {
          state.pakaiRompi = !state.pakaiRompi; UJI.suara.klik(1.0);
          game.ui.pesan(state.pakaiRompi ? 'Rompi keselamatan oranye dipakai.' : 'Rompi keselamatan digantung kembali.', 3, 'baik');
        }
      },
      {
        p: pPos(-0.72, 0.28, -1.18), r: 0.28,
        label: () => state.pakaiBoot ? 'Klik / E: Lepas Sepatu Boot' : 'Klik / E: Pakai Sepatu Boot / Sapu Pos',
        aksi: () => {
          state.pakaiBoot = !state.pakaiBoot; UJI.suara.klik(0.9);
          game.ui.pesan(state.pakaiBoot ? 'Sepatu boot dinas dipakai.' : 'Sepatu boot diletakkan rapi.', 3);
        }
      },
      {
        p: pPos(-0.18, 2.02, -1.36), r: 0.28,
        label: () => state.kipasPos ? 'Klik / E: Matikan Kipas Angin Dinding' : 'Klik / E: Nyalakan Kipas Angin Dinding',
        aksi: () => {
          state.kipasPos = !state.kipasPos; UJI.suara.klik(1.1);
          game.ui.pesan(state.kipasPos ? 'Kipas angin menyala.' : 'Kipas angin dimatikan.', 3);
        }
      },
      {
        p: pPos(-0.20, 0.85, -1.18), r: 0.28,
        label: () => 'Klik / E: Minum Air dari Dispenser',
        aksi: () => {
          state.fokus = Math.min(100, state.fokus + 35); UJI.suara.klik(1.3);
          game.ui.pesan(`Minum air segar! Fokus: ${Math.round(state.fokus)}%.`, 3, 'baik');
        }
      },
      {
        p: pPos(0.62, 0.88, -1.18), r: 0.34,
        label: () => 'Klik / E: Seduh Kopi / Makan Mi Kuah (Pantry)',
        aksi: () => {
          state.fokus = 100; UJI.suara.klik(1.4);
          game.ui.pesan('Menikmati kopi panas & mi kuah! Fokus kembali 100%.', 3.5, 'baik');
        }
      },
      {
        p: pPos(1.36, 1.50, -1.36), r: 0.22,
        label: () => state.lampuPos ? 'Klik / E: Matikan Saklar Lampu Pos' : 'Klik / E: Nyalakan Saklar Lampu Pos',
        aksi: () => {
          state.lampuPos = !state.lampuPos; UJI.suara.klik(1.0);
          if (UJI.dunia.lampuPos) UJI.dunia.lampuPos.visible = state.lampuPos;
          game.ui.pesan(state.lampuPos ? 'Lampu neon pos dinyalakan.' : 'Lampu neon pos dimatikan.', 3);
        }
      },
      {
        p: pPos(1.36, 1.05, -0.95), r: 0.26,
        label: () => state.radioMusik ? 'Klik / E: Matikan Radio Pos' : 'Klik / E: Nyalakan Radio Berita Lokal',
        aksi: () => {
          state.radioMusik = !state.radioMusik; UJI.suara.klik(1.1);
          if (state.radioMusik) game.radio('Radio Lokal: Lalu lintas lintas rel Jawa terpantau lancar, harap pengendara patuhi palang perlintasan.');
          else game.ui.pesan('Radio pos dimatikan.', 2.5);
        }
      },
      {
        p: pPos(-1.45, 0.35, -0.35), r: 0.28,
        label: () => state.bawaApar ? 'Klik / E: Kembalikan Tabung APAR' : 'Klik / E: Cek / Siagakan APAR Pemadam',
        aksi: () => {
          state.bawaApar = !state.bawaApar; UJI.suara.klik(1.0);
          game.ui.pesan(state.bawaApar ? 'APAR diperiksa: tekanan hijau (siap pakai).' : 'APAR dikembalikan.', 3);
        }
      },
      {
        p: pPos(-1.12, 0.28, -0.65), r: 0.26,
        label: () => state.bawaCone ? 'Klik / E: Kembalikan Traffic Cone' : 'Klik / E: Siagakan Traffic Cone Darurat',
        aksi: () => {
          state.bawaCone = !state.bawaCone; UJI.suara.klik(1.0);
          game.ui.pesan(state.bawaCone ? 'Traffic cone siap digunakan.' : 'Traffic cone dikembalikan.', 3);
        }
      },
      {
        p: pPos(1.32, 0.32, -0.15), r: 0.28,
        label: () => 'Klik / E: Istirahat Sejenak di Bangku',
        aksi: () => {
          state.fokus = Math.min(100, state.fokus + 15); UJI.suara.klik(0.8);
          game.ui.pesan(`Istirahat sejenak. Fokus: ${Math.round(state.fokus)}%.`, 3);
        }
      },
      // Unit Genset di samping luar pos
      {
        p: new Vec3(posOrigin.x - 2.25, posOrigin.y + 0.1, posOrigin.z + 0.85), r: 0.5,
        label: () => state.bawaJeriken
          ? `Klik / E: Tuang BBM ke Genset (${Math.round(state.genset.bbm)}%)`
          : state.genset.nyala
            ? `Klik / E: Matikan Genset (BBM ${Math.round(state.genset.bbm)}%, ${Math.round(state.genset.suhu)}°C)`
            : `Klik / E: Nyalakan Starter Genset (BBM ${Math.round(state.genset.bbm)}%)`,
        aksi: () => {
          if (state.bawaJeriken) {
            state.genset.bbm = 100; state.bawaJeriken = false; UJI.suara.klik(1.5);
            game.ui.pesan('BBM Genset berhasil diisi penuh 100%!', 4, 'baik');
            return;
          }
          if (state.genset.nyala) {
            state.genset.nyala = false; aturSuaraGenset(UJI.suara, false); UJI.suara.klik(0.9);
            game.ui.pesan('Genset dimatikan.', 3);
            if (state.gangguan?.tipe === 'pln' && eksPadam) eksPadam.style.display = 'block';
          } else {
            if (state.genset.bbm <= 0) {
              game.ui.pesan('BBM Genset habis! Ambil jeriken di samping genset dulu.', 4, 'buruk');
              return;
            }
            state.genset.nyala = true; aturSuaraGenset(UJI.suara, true); UJI.suara.klik(1.4);
            if (state.gangguan?.tipe === 'pln') {
              state.gangguan = null;
              if (eksPadam) eksPadam.style.display = 'none';
              stats.totalGangguanDiperbaiki++; simpanStats();
              game.skor.bonus = (game.skor.bonus || 0) + 5;
              game.ui.pesan('Genset menyala! Listrik pos kembali hidup (+5 bonus).', 4, 'baik');
            } else {
              game.ui.pesan(`Genset menyala (BBM ${Math.round(state.genset.bbm)}%).`, 3, 'baik');
            }
          }
        }
      },
      // Jeriken BBM di samping genset
      {
        p: new Vec3(posOrigin.x - 2.25, posOrigin.y, posOrigin.z + 1.48), r: 0.36,
        label: () => state.bawaJeriken ? 'Klik / E: Letakkan Jeriken BBM' : 'Klik / E: Ambil Jeriken BBM Solar',
        aksi: () => {
          state.bawaJeriken = !state.bawaJeriken; UJI.suara.klik(1.1);
          game.ui.pesan(state.bawaJeriken ? 'Jeriken BBM diambil. Klik Genset untuk mengisi BBM!' : 'Jeriken BBM diletakkan.', 3.5);
        }
      }
    ];

    // --- Patch game.mulai ---
    const origMulai = game.mulai.bind(game);
    game.mulai = function (idx) {
      if (idx === 'endless') {
        const cfg = state.endlessConfig;
        const kaAwal = [];
        let curT = 85;
        for (let i = 0; i < 3; i++) {
          kaAwal.push(buatDataKA(curT, false).slice(0, 6));
          curT += intervalKA(cfg.frekuensiKA);
        }
        const cuacaAwal = cfg.cuaca === 'dinamis' ? (Math.random() < 0.65 ? 'cerah' : 'hujan') : cfg.cuaca;
        this.bersih();
        const sObj = {
          nama: `Mode Tanpa Akhir (${cfg.frekuensiKA === 'padat' ? 'Padat 6-8 KA/Jam' : 'Normal 3-5 KA/Jam'})`,
          ket: 'Dinas bebas realistis sesuai GAPEKA PT KAI.',
          jam: cfg.jam, cuaca: cuacaAwal, padat: cfg.padat, latih: false, endless: true, ka: kaAwal, mogok: []
        };
        this.S = sObj; this.i = 0; this.t = 0; this.jalan = true; this.akhir = null;
        this.skor = { dapat: 0, maks: 0, potong: 0, bonus: 0, catatan: [] };
        this.sirine = false; this.mulaiTutup = undefined; this.perintah = 'buka';
        this.tTutup = 0; this.telp = null; this.tunggu = 0; this.sabar = -1; this.tBuka = 0; this.aksi = [];
        this.dunia.tulisBuku((this.buku = []));
        this.R = sObj.ka.map(([n, r, i, a, o, s = 0], c) => ({
          id: `endless-${c}-${Date.now()}`, t: n, jenis: r, arah: i, no: a, nama: o, telat: s,
          jamTulis: formatJam(sObj.jam + ((n - s) * 6) / 3600), f: {}, n: { telepon: 0, tutup: 0, buka: 0, sikap: 0, catat: 0 }
        }));
        this.mg = [];
        this.langit.atur(sObj.jam, sObj.cuaca);
        this.lalin.kosongkan(); this.lalin.padat = sObj.padat; this.lalin.isiAwal();
        this.dunia.palang.forEach((e) => { e.sudut = 1.44; e.v = 0; e.vL = e.ay = e.vy = e.vh = 0; });
        this.dunia.tulisJadwal(this.R, sObj.jam);
        this.pemain.awal(); this.bedug = false; this.langit.surya.shadow.needsUpdate = true;
        this.ui.pesan(`Mode Tanpa Akhir dimulai! Kereta pertama pukul ${this.R[0].jamTulis}.`, 6);
        resetStateSesi(true);
        state.nextSpawnT = curT;
        return;
      }
      origMulai(idx);
      resetStateSesi(false);
    };

    const origSelesai = game.selesai.bind(game);
    game.selesai = function () { if (!state.modeEndless) origSelesai(); };

    const origTekan = game.tekan.bind(game);
    game.tekan = function (btn) {
      // JIKA LISTRIK MATI (PLN Padam & Genset Mati): SEMUA TOMBOL PANEL MATI TOTAL!
      if (state.gangguan?.tipe === 'pln' && !state.genset.nyala) {
        this.ui.pesan('LISTRIK MATI TOTAL! Nyalakan Genset 3D di samping pos ATAU atur palang manual di tiang!', 5, 'buruk');
        this.suara.klik(0.25);
        return;
      }
      if (state.gangguan?.tipe === 'palang' && (btn === 'tutup' || btn === 'buka')) {
        this.ui.pesan('Motor palang macet! Keluar ke tiang palang dan tahan Klik/E untuk atur manual!', 5, 'buruk');
        this.suara.klik(0.4);
        return;
      }
      origTekan(btn);
    };

    // --- Reusable vectors (ZERO allocation di render loop!) ---
    const tmpVec = new Vec3();
    const tmpPalPos = new Vec3();
    const origDetak = game.detak.bind(game);

    game.detak = function (dt) {
      origDetak(dt);
      if (!this.jalan || !this.S) return;

      if (peluitCooldown > 0) peluitCooldown -= dt;
      if (state.htCooldown > 0) state.htCooldown -= dt;

      // Update LED HT (hanya sentuh DOM saat state berubah)
      if (state.htBicaraT > 0) state.htBicaraT -= dt;
      const isRx = state.htBicaraT > 0;
      if (isRx !== state.lastHtRx) {
        state.lastHtRx = isRx;
        if (htLedEl) htLedEl.className = isRx ? 'rx' : '';
      }

      // Simulasi Genset Full & Efek Listrik Mati Total (Blackout)
      const listrikMati = state.gangguan?.tipe === 'pln' && !state.genset.nyala;
      if (gensetLedMat) gensetLedMat.emissiveIntensity = state.genset.nyala ? 2.5 : 0;

      if (listrikMati) {
        // Semua mati: sirine mati, lampu pos mati, kipas mati, lampu panel mati, motor palang berhenti!
        if (this.sirine) this.sirine = false;
        if (state.kipasPos) state.kipasPos = false;
        if (this.perintah === 'tutup' || this.perintah === 'buka') this.perintah = 'stop';
        if (UJI.dunia.lampuPos) UJI.dunia.lampuPos.visible = false;
        if (UJI.dunia.lampuPanel) {
          UJI.dunia.lampuPanel.listrik.emissiveIntensity = 0;
          UJI.dunia.lampuPanel.palang.emissiveIntensity = 0;
          UJI.dunia.lampuPanel.barat.emissiveIntensity = 0;
          UJI.dunia.lampuPanel.timur.emissiveIntensity = 0;
        }
      } else {
        if (UJI.dunia.lampuPos) UJI.dunia.lampuPos.visible = state.lampuPos;
        if (UJI.dunia.lampuPanel) UJI.dunia.lampuPanel.listrik.emissiveIntensity = 2.2;
      }

      if (state.genset.nyala) {
        const beban = (state.lampuPos ? 0.4 : 0.25) + (state.kipasPos ? 0.1 : 0);
        state.genset.bbm = Math.max(0, state.genset.bbm - dt * beban);
        state.genset.suhu = Math.min(95, state.genset.suhu + dt * 0.35);
        if (state.genset.bbm <= 0) {
          state.genset.nyala = false;
          aturSuaraGenset(this.suara, false);
          this.ui.pesan('BBM Genset habis! Ambil jeriken di samping genset.', 5, 'buruk');
          if (state.gangguan?.tipe === 'pln' && eksPadam) eksPadam.style.display = 'block';
        }
      } else {
        state.genset.suhu = Math.max(25, state.genset.suhu - dt * 1.0);
      }

      state.fokus = Math.max(15, state.fokus - (state.kipasPos ? 0.12 : 0.24) * dt);

      // Update kereta cepat & hitung statistik
      for (let i = 0; i < this.R.length; i++) {
        const r = this.R[i];
        if (r.cepat && r.k && !r.f.selesai && !r.k.rem && r.k.v < 52) r.k.v = 52;
        if (r.f.lewat && !state.countedIds.has(r.id)) {
          state.countedIds.add(r.id);
          state.kaLewatSesi++;
          stats.totalKereta++;
          if (state.modeEndless && state.kaLewatSesi > stats.rekorEndlessKereta) stats.rekorEndlessKereta = state.kaLewatSesi;
          simpanStats();
        }
      }

      // Deteksi Bidikan 3D (tanpa alokasi objek baru)
      state.target3D = null;
      let bestScore = 1.0;
      for (let i = 0; i < objekPos3D.length; i++) {
        const obj = objekPos3D[i];
        tmpVec.copy(obj.p).sub(cam.position);
        const dist = tmpVec.length();
        if (dist > 2.35) continue;
        const angle = Math.acos(Math.min(1, tmpVec.dot(this.pemain.lihat) / dist));
        const score = angle / (Math.atan(obj.r / dist) + 0.04);
        if (score < bestScore) { bestScore = score; state.target3D = obj; }
      }

      // Cek engkol manual palang saat palang macet ATAU saat listrik mati total!
      if (!state.target3D && (state.gangguan?.tipe === 'palang' || listrikMati)) {
        for (let i = 0; i < this.dunia.palang.length; i++) {
          const pal = this.dunia.palang[i];
          pal.l.getWorldPosition(tmpPalPos);
          if (tmpPalPos.distanceTo(cam.position) < 2.8) {
            state.target3D = {
              isEngkol: true,
              pal,
              label: () => pal.sudut > 0.1
                ? 'Tahan Klik / E: Turunkan Palang Secara Manual'
                : 'Tahan Klik / E: Naikkan Palang Secara Manual'
            };
            break;
          }
        }
      }

      if (state.target3D?.isEngkol && (state.tahanKlik || this.pemain.tahanE)) {
        const pal = state.target3D.pal;
        const adaKA = this.R.some((r) => r.k && !r.f.lewat && r.k.d < 900);
        const targetSudut = adaKA ? 0 : 1.25;
        pal.sudut = Math.max(0, Math.min(1.25, pal.sudut + Math.sign(targetSudut - pal.sudut) * 0.55 * dt));
        pal.l.rotation.z = pal.sudut;
        if (state.gangguan?.tipe === 'palang' && Math.abs(pal.sudut - targetSudut) < 0.05) {
          state.gangguan = null;
          stats.totalGangguanDiperbaiki++; simpanStats();
          this.skor.bonus = (this.skor.bonus || 0) + 6;
          this.ui.pesan('Palang berhasil diatur manual! Motor pulih (+6 bonus).', 4, 'baik');
        }
      }

      // Update label 3D HANYA jika berubah
      const showLbl = !!(state.target3D && !this.pemain.pegang);
      if (showLbl !== state.lastLabelVis) {
        state.lastLabelVis = showLbl;
        eks3dLabel.style.display = showLbl ? 'block' : 'none';
      }
      if (showLbl) {
        const txt = state.target3D.label();
        if (txt !== state.lastLabelText) {
          state.lastLabelText = txt;
          eks3dLabel.textContent = txt;
        }
      }

      // Spawner Mode Endless
      if (state.modeEndless) {
        let belumLewat = 0;
        for (let i = 0; i < this.R.length; i++) if (!this.R[i].f.lewat) belumLewat++;
        if (belumLewat < 3 && this.t + 160 > state.nextSpawnT) {
          tambahKeretaDinamis(this, Math.max(this.t + 90, state.nextSpawnT), Math.random() < 0.12);
          state.nextSpawnT = Math.max(this.t + 90, state.nextSpawnT) + intervalKA(state.endlessConfig.frekuensiKA);
        }
        if (state.endlessConfig.cuaca === 'dinamis' && this.t > state.nextCuacaT) {
          state.nextCuacaT = this.t + 200 + Math.random() * 140;
          const baru = this.langit.hujan > 0.2 ? 'cerah' : 'hujan';
          this.langit.atur(this.jam, baru);
          this.ui.pesan(baru === 'hujan' ? 'Hujan mulai turun.' : 'Hujan mulai reda.', 5);
        }
      }

      // Kejadian Acak Realistis
      if (state.endlessConfig.eventAcak && !state.gangguan && this.t > state.nextGangguanT) {
        state.nextGangguanT = this.t + 180 + Math.random() * 160;
        const roll = Math.random();
        if (roll < 0.35) {
          state.gangguan = { tipe: 'pln', t: 0 };
          if (eksPadam && !state.genset.nyala) eksPadam.style.display = 'block';
          this.ui.pesan('Listrik PLN padam! Keluar ke samping pos untuk menyalakan Genset.', 7, 'buruk');
        } else if (roll < 0.7) {
          state.gangguan = { tipe: 'palang', t: 0 };
          this.ui.pesan('Motor palang macet! Keluar ke tiang palang untuk atur manual.', 7, 'buruk');
        } else if (this.sirine) {
          state.gangguan = { tipe: 'sirine', t: 0 };
          this.sirine = false;
          this.ui.pesan('MCB sirine turun! Klik Panel MCB di dinding pos.', 7, 'buruk');
        }
      }

      if (state.endlessConfig.eventAcak && !state.penerobosAktif && this.sirine && !this.tertutup && this.t > state.nextPenerobosT) {
        const kandidat = this.lalin.k.find((k) => !k.mogok && k.s > -26 && k.s < -9 && (k.j === 'motor' || k.j === 'mpv'));
        if (kandidat) {
          state.nextPenerobosT = this.t + 110 + Math.random() * 90;
          state.penerobosAktif = { k: kandidat, t: 0 };
          kandidat.v = Math.max(kandidat.v, 9.0);
          this.ui.pesan('Pengendara nekat menerobos! Tiup peluit (F)!', 5, 'buruk');
        }
      }
      if (state.penerobosAktif) {
        state.penerobosAktif.t += dt;
        if (!this.lalin.k.includes(state.penerobosAktif.k) || state.penerobosAktif.k.s > 8 || state.penerobosAktif.t > 8) {
          state.penerobosAktif = null;
        }
      }

      // Throttle HUD update (4x per detik & hanya tulis DOM jika berubah!)
      state.hudTimer += dt;
      if (state.hudTimer >= 0.25) {
        state.hudTimer = 0;
        const palStatus = state.gangguan?.tipe === 'palang'
          ? '<span class="eks-badge danger">PALANG MACET (ATUR MANUAL)</span>'
          : this.tertutup ? '<span class="eks-badge ok">PALANG TERTUTUP</span>' : '<span class="eks-badge">PALANG TERBUKA</span>';
        const plnStatus = state.gangguan?.tipe === 'pln' && !state.genset.nyala ? '<span class="eks-badge danger">PLN PADAM (NYALAKAN GENSET)</span>' : '';
        const genStatus = state.genset.nyala ? `<span class="eks-badge ok">GENSET ON (${Math.round(state.genset.bbm)}%)</span>` : '';
        const htStatus = state.htPegang ? '<span class="eks-badge warn">HT AKTIF (Klik Kiri: Panggil PPKA)</span>' : '';
        const kaCounter = `<span class="eks-badge">${hitungPangkat(stats)} · Fokus ${Math.round(state.fokus)}% · KA: ${state.kaLewatSesi}</span>`;
        const html = palStatus + plnStatus + genStatus + htStatus + kaCounter;
        if (html !== state.lastHudHtml) {
          state.lastHudHtml = html;
          eksHud.innerHTML = html;
        }
      }
    };

    // --- Interaksi Klik Kiri & E pada Objek 3D Pos + HT ---
    function picuInteraksi3D() {
      if (!game.jalan) return;
      if (state.htPegang && !game.pemain.pegang) {
        if (state.htCooldown > 0) return;
        state.htCooldown = 2.5;
        const nextKA = game.R.find((r) => !r.f.lewat);
        if (!nextKA) {
          game.radio('PPKA lapor: Jalur aman, belum ada kereta masuk petak jalan. Ganti.');
        } else {
          const sisa = Math.max(0, Math.round(nextKA.t - game.t));
          const arah = nextKA.arah > 0 ? 'Barat' : 'Timur';
          game.radio(`PPKA lapor ke JPL 352: ${nextKA.no} ${nextKA.nama} dari arah ${arah}, estimasi melintas ${sisa} detik lagi. Ganti.`);
        }
        return;
      }
      if (state.target3D && !state.target3D.isEngkol && !game.pemain.pegang) {
        state.target3D.aksi();
      }
    }

    addEventListener('mousedown', (e) => {
      if (e.button === 0 && game.jalan) {
        state.tahanKlik = true;
        picuInteraksi3D();
      }
    });
    addEventListener('mouseup', () => { state.tahanKlik = false; });

    addEventListener('keydown', (e) => {
      if (e.repeat || !game.jalan) return;
      if (e.code === 'KeyE') picuInteraksi3D();

      if (e.code === 'KeyT') {
        state.htPegang = !state.htPegang;
        if (eksHtView) eksHtView.classList.toggle('aktif', state.htPegang);
        UJI.suara.klik(1.1);
        game.ui.pesan(state.htPegang ? 'HT diangkat. Klik kiri untuk memanggil PPKA.' : 'HT disimpan ke saku.', 2.5);
      }

      if (e.code === 'KeyL') {
        state.senterNyala = !state.senterNyala;
        if (eksSenter) eksSenter.style.display = state.senterNyala ? 'block' : 'none';
        UJI.suara.klik(1.0);
      }

      if (e.code === 'KeyF' && peluitCooldown <= 0) {
        peluitCooldown = 0.85;
        bunyikanPeluit(UJI.suara);
        if (state.penerobosAktif) {
          state.penerobosAktif.k.v = 0;
          state.penerobosAktif = null;
          stats.totalPenerobosDicegah++; simpanStats();
          game.skor.bonus = (game.skor.bonus || 0) + 3;
          game.ui.pesan('Pengendara nekat berhenti mendengar peluit! (+3 bonus)', 4, 'baik');
        }
      }
    });

    // --- Menu Mode Tanpa Akhir & Statistik ---
    function tampilkanModalEndless() {
      const cfg = state.endlessConfig;
      menuEl.className = '';
      menuEl.innerHTML = `<div class="kartu">
        <h2>Mode Tanpa Akhir (GAPEKA Realistis)</h2>
        <p class="sub">Dinas bebas sesuai frekuensi kereta asli PT KAI. Semua peralatan pos diklik langsung di 3D.</p>
        <label>Jam Mulai
          <select id="eks-jam">
            <option value="6.5" ${cfg.jam === 6.5 ? 'selected' : ''}>Pagi (06.30)</option>
            <option value="12.0" ${cfg.jam === 12.0 ? 'selected' : ''}>Siang (12.00)</option>
            <option value="17.1" ${cfg.jam === 17.1 ? 'selected' : ''}>Senja (17.06)</option>
            <option value="21.0" ${cfg.jam === 21.0 ? 'selected' : ''}>Malam (21.00)</option>
          </select>
        </label>
        <label>Cuaca
          <select id="eks-cuaca">
            <option value="dinamis" ${cfg.cuaca === 'dinamis' ? 'selected' : ''}>Dinamis</option>
            <option value="cerah" ${cfg.cuaca === 'cerah' ? 'selected' : ''}>Cerah</option>
            <option value="hujan" ${cfg.cuaca === 'hujan' ? 'selected' : ''}>Hujan & Petir</option>
          </select>
        </label>
        <label>Frekuensi Kereta (GAPEKA)
          <select id="eks-freq">
            <option value="normal" ${cfg.frekuensiKA === 'normal' ? 'selected' : ''}>Normal (3–5 KA/jam)</option>
            <option value="padat" ${cfg.frekuensiKA === 'padat' ? 'selected' : ''}>Padat / Mudik (6–8 KA/jam)</option>
          </select>
        </label>
        <label>Kejadian Acak Realistis
          <input type="checkbox" id="eks-acak" ${cfg.eventAcak ? 'checked' : ''}>
        </label>
        <div class="brs">
          <button id="eks-mulai-endless">Mulai Dinas</button>
          <button class="tipis" data-a="kembali">Kembali</button>
        </div>
      </div>`;
      menuEl.querySelector('#eks-mulai-endless').addEventListener('click', () => {
        cfg.jam = parseFloat(menuEl.querySelector('#eks-jam').value);
        cfg.cuaca = menuEl.querySelector('#eks-cuaca').value;
        cfg.frekuensiKA = menuEl.querySelector('#eks-freq').value;
        cfg.eventAcak = menuEl.querySelector('#eks-acak').checked;
        UJI.mulaiShift('endless');
      });
    }

    function tampilkanModalStatistik() {
      menuEl.className = '';
      menuEl.innerHTML = `<div class="kartu">
        <h2>Statistik Dinas JPL 352</h2>
        <p class="sub">Pangkat: <b style="color:#f2b90c">${hitungPangkat(stats)}</b></p>
        <div class="eks-panel-grid">
          <div class="eks-stat-box"><small>Total Kereta Diamankan</small><strong>${stats.totalKereta}</strong></div>
          <div class="eks-stat-box"><small>Rekor Endless (KA)</small><strong>${stats.rekorEndlessKereta}</strong></div>
          <div class="eks-stat-box"><small>Penerobos Dicegah</small><strong>${stats.totalPenerobosDicegah}</strong></div>
          <div class="eks-stat-box"><small>Gangguan & Manual</small><strong>${stats.totalGangguanDiperbaiki}</strong></div>
        </div>
        <div class="brs">
          <button class="tipis" id="eks-toggle-buka">${stats.bukaSemua ? 'Kunci Kembali Shift' : 'Buka Semua Shift'}</button>
          <button class="tipis" data-a="kembali">Kembali</button>
        </div>
      </div>`;
      menuEl.querySelector('#eks-toggle-buka').addEventListener('click', () => {
        stats.bukaSemua = !stats.bukaSemua;
        UJI.A.buka = stats.bukaSemua ? 99 : Object.keys(UJI.A.nilai || {}).length;
        localStorage.setItem('pjl352', JSON.stringify(UJI.A));
        simpanStats();
        tampilkanModalStatistik();
      });
    }

    const injectMenuButtons = () => {
      if (menuEl.hidden) return;
      const kartu = menuEl.querySelector('.kartu');
      if (!kartu || kartu.dataset.eksInjected) return;
      if (menuEl.classList.contains('utama')) {
        kartu.dataset.eksInjected = '1';
        const brs = kartu.querySelector('.brs');
        if (brs) {
          const btnEndless = document.createElement('button');
          btnEndless.className = 'eks-btn-accent';
          btnEndless.textContent = 'Mode Tanpa Akhir';
          btnEndless.addEventListener('click', tampilkanModalEndless);
          const btnStats = document.createElement('button');
          btnStats.className = 'tipis';
          btnStats.textContent = 'Statistik';
          btnStats.addEventListener('click', tampilkanModalStatistik);
          brs.prepend(btnEndless);
          brs.appendChild(btnStats);
        }
      }
    };
    // Hanya observe childList (ringan, tanpa subtree/attributes)
    new MutationObserver(injectMenuButtons).observe(menuEl, { childList: true });
    injectMenuButtons();
  }
})();
