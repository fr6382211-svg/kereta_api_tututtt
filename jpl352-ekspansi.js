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
  const simpanStats = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));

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

  // --- CSS HUD & Efek ---
  const style = document.createElement('style');
  style.textContent = `
    #eks-hud {
      position: fixed;
      bottom: 18px;
      left: 24px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      pointer-events: none;
      z-index: 5;
      max-width: min(620px, 65vw);
    }
    .eks-badge {
      background: rgba(12, 16, 19, 0.84);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 4px;
      padding: 5px 10px;
      font-size: 13px;
      font-weight: 600;
      color: #f1efe7;
      display: flex;
      align-items: center;
      gap: 6px;
      backdrop-filter: blur(4px);
    }
    .eks-badge.ok { border-color: #2ea043; color: #7ee787; }
    .eks-badge.warn { border-color: #f2b90c; color: #f2b90c; }
    .eks-badge.danger {
      border-color: #f85149;
      background: rgba(196, 35, 28, 0.9);
      color: #fff;
      animation: eks-blink 0.8s infinite alternate;
    }
    @keyframes eks-blink { from { opacity: 0.78; } to { opacity: 1; } }
    #eks-shortcut {
      position: fixed;
      bottom: 18px;
      right: 24px;
      background: rgba(12, 16, 19, 0.76);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 4px;
      padding: 6px 10px;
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
      background: radial-gradient(circle at 50% 50%, rgba(255, 248, 220, 0.24) 0%, rgba(255, 248, 220, 0.08) 22%, rgba(0, 0, 0, 0) 52%);
      mix-blend-mode: screen;
      display: none;
    }
    #eks-padam {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 2;
      background: rgba(5, 8, 12, 0.56);
      display: none;
    }
    #eks-3d-label {
      position: fixed;
      top: calc(50% + 44px);
      left: 50%;
      transform: translateX(-50%);
      background: rgba(12, 16, 19, 0.86);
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
    .eks-panel-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin: 14px 0;
    }
    .eks-stat-box {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 5px;
      padding: 10px 12px;
    }
    .eks-stat-box small { display: block; color: #aeb4b2; font-size: 12px; }
    .eks-stat-box strong { font-size: 24px; color: #f2b90c; font-variant-numeric: tabular-nums; }
    .eks-btn-accent { background: #1f6feb !important; color: #fff !important; }
    .eks-btn-danger { background: #c4231c !important; color: #fff !important; }
  `;
  document.head.appendChild(style);

  const hudEl = document.querySelector('#hud');
  const eksHud = document.createElement('div');
  eksHud.id = 'eks-hud';
  const eksShortcut = document.createElement('div');
  eksShortcut.id = 'eks-shortcut';
  // Keyboard HANYA alat yang dibawa di badan petugas!
  eksShortcut.innerHTML = 'Alat Petugas: <b>T</b> 3D HT &nbsp;|&nbsp; <b>Q</b> Semboyan 3 &nbsp;|&nbsp; <b>F</b> Peluit &nbsp;|&nbsp; <b>L</b> Senter &nbsp;|&nbsp; <b>Tab</b> Jadwal';
  const eksSenter = document.createElement('div');
  eksSenter.id = 'eks-senter';
  const eksPadam = document.createElement('div');
  eksPadam.id = 'eks-padam';
  const eks3dLabel = document.createElement('div');
  eks3dLabel.id = 'eks-3d-label';
  if (hudEl) {
    hudEl.appendChild(eksPadam);
    hudEl.appendChild(eksSenter);
    hudEl.appendChild(eks3dLabel);
    hudEl.appendChild(eksHud);
    hudEl.appendChild(eksShortcut);
  }

  // --- Audio Sintetis (Peluit, Radio HT Static/Beep, Genset, Radio Musik) ---
  let peluitCooldown = 0;
  function bunyikanPeluit(suara) {
    try {
      const ctx = suara?.c || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator(), osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator(), lfoGain = ctx.createGain(), gain = ctx.createGain();
      osc1.type = 'sine'; osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(2850, now); osc2.frequency.setValueAtTime(3120, now);
      lfo.frequency.setValueAtTime(36, now); lfoGain.gain.setValueAtTime(140, now);
      lfo.connect(lfoGain); lfoGain.connect(osc1.frequency); lfoGain.connect(osc2.frequency);
      const vol = ((window.UJI?.A?.vol ?? 90) / 100) * 0.22;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.04);
      gain.gain.setValueAtTime(vol, now + 0.42);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc1.connect(gain); osc2.connect(gain); gain.connect(ctx.destination);
      osc1.start(now); osc2.start(now); lfo.start(now);
      osc1.stop(now + 0.6); osc2.stop(now + 0.6); lfo.stop(now + 0.6);
    } catch (_) {}
  }

  function bunyiRadioHT(suara, roger = false) {
    try {
      const ctx = suara?.c || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const vol = ((window.UJI?.A?.vol ?? 90) / 100) * 0.14;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(roger ? 1480 : 980, now);
      if (roger) osc.frequency.setValueAtTime(1860, now + 0.07);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.17);
    } catch (_) {}
  }

  function aturSuaraGenset(suara, nyala) {
    try {
      if (nyala) {
        if (state.genset.osc) return;
        const ctx = suara?.c || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(52, ctx.currentTime);
        const vol = ((window.UJI?.A?.vol ?? 90) / 100) * 0.045;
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
      padat: 1.15,
      frekuensiKA: 'normal', // 'normal' (3-5 KA/jam) | 'padat' (6-8 KA/jam)
      eventAcak: true
    },
    nextSpawnT: 120,
    nextKlbT: 240,
    nextGangguanT: 190,
    nextPenerobosT: 110,
    nextCuacaT: 220,
    gangguan: null, // null | { tipe: 'sirine' | 'palang' | 'pln', t: number }
    penerobosAktif: null,
    // Alat di badan petugas
    senterNyala: false,
    htPegang: false,
    htBicaraT: 0,
    pakaiRompi: false,
    pakaiTopi: false,
    pakaiBoot: false,
    bawaJeriken: false,
    bawaApar: false,
    bawaCone: false,
    duduk: false,
    // Benda di dalam pos
    lampuPos: true,
    kipasPos: false,
    radioMusik: false,
    fokus: 100,
    genset: { nyala: false, bbm: 100, suhu: 25, osc: null, gain: null },
    // Target bidikan 3D saat ini
    target3D: null,
    tahanKlik: false,
    // Sesi
    kaLewatSesi: 0,
    klbSesi: 0,
    penerobosSesi: 0,
    gangguanSesi: 0,
    countedIds: new Set(),
    countedMogok: new Set()
  };

  function buatDataKA(tSec, isKLB = false, isCepat = false, isVVIP = false) {
    const arah = Math.random() < 0.5 ? 1 : -1;
    if (isVVIP) return [tSec, 'eksekutif', arah, 'KA VVIP 01', 'KLB Kepresidenan', 0, true, false, true];
    if (isCepat) {
      const [jenis, nama, minNo, maxNo] = KA_CEPAT_KHUSUS[(Math.random() * KA_CEPAT_KHUSUS.length) | 0];
      const no = `KA ${minNo + ((Math.random() * (maxNo - minNo + 1)) | 0)}`;
      return [tSec, jenis, arah, no, `${nama} ⚡`, 0, false, true, false];
    }
    if (isKLB) {
      const [jenis, nama] = KLB_NAMA[(Math.random() * KLB_NAMA.length) | 0];
      const no = `KLB ${101 + ((Math.random() * 89) | 0)}`;
      return [tSec, jenis, arah, no, nama, 0, true, false, false];
    }
    const [jenis, nama, minNo, maxNo] = NAMA_KA[(Math.random() * NAMA_KA.length) | 0];
    const no = `KA ${minNo + ((Math.random() * (maxNo - minNo + 1)) | 0)}`;
    const telat = Math.random() < 0.18 ? 20 + ((Math.random() * 35) | 0) : 0;
    return [tSec, jenis, arah, no, nama, telat, false, false, false];
  }

  // Realistis GAPEKA PT KAI (1 jam in-game = 600 detik nyata)
  function intervalKA(freq) {
    if (freq === 'padat') return 75 + Math.random() * 35;  // ~6–8 KA/jam (Arus Mudik / Jam Sibuk)
    return 125 + Math.random() * 65;                       // ~3–5 KA/jam (Lintas Normal Jawa)
  }

  function tambahKeretaDinamis(game, tSec, isKLB = false, isCepat = false, isVVIP = false) {
    const [t, jenis, arah, no, nama, telat] = buatDataKA(tSec, isKLB, isCepat, isVVIP);
    const id = `eks-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const entry = {
      id, t, jenis, arah, no,
      nama: isKLB && !isVVIP ? `${nama} [KLB]` : nama,
      telat, klb: isKLB, cepat: isCepat, vvip: isVVIP,
      jamTulis: formatJam(game.S.jam + ((t - telat) * 6) / 3600),
      f: {}, n: { telepon: 0, tutup: 0, buka: 0, sikap: 0, catat: 0 }
    };
    game.R.push(entry);
    game.R.sort((a, b) => a.t - b.t);
    try { game.dunia.tulisJadwal(game.R.slice(-10), game.S.jam); } catch (_) {}

    if (state.endlessConfig.eventAcak && !isVVIP && Math.random() < 0.16) {
      const tipeMogok = ['motor', 'mpv', 'truk'][(Math.random() * 3) | 0];
      game.mg.push({ r: entry, j: tipeMogok, st: 0 });
    }

    if (isVVIP) {
      game.radio(`PERHATIAN KHUSUS JPL 352! ${entry.no} melintas langsung dari arah ${arah > 0 ? 'barat' : 'timur'}. Amankan perlintasan lebih awal.`);
    } else if (isKLB) {
      state.klbSesi++; stats.totalKLB++; simpanStats();
      game.radio(`JPL 352, informasi KLB ${entry.no} (${nama}) berangkat dari arah ${arah > 0 ? 'barat' : 'timur'}.`);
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
    state.bawaJeriken = false;
    state.bawaApar = false;
    state.bawaCone = false;
    state.duduk = false;
    state.lampuPos = true;
    state.kipasPos = false;
    state.fokus = 100;
    state.genset.nyala = false;
    state.genset.bbm = 100;
    state.genset.suhu = 25;
    aturSuaraGenset(window.UJI?.suara, false);
    state.kaLewatSesi = 0; state.klbSesi = 0; state.penerobosSesi = 0; state.gangguanSesi = 0;
    state.countedIds.clear(); state.countedMogok.clear();
    state.nextSpawnT = isEndless ? 130 : 999999;
    state.nextKlbT = 220 + Math.random() * 140;
    state.nextGangguanT = 170 + Math.random() * 140;
    state.nextPenerobosT = 95 + Math.random() * 90;
    state.nextCuacaT = 210 + Math.random() * 150;
    if (eksSenter) eksSenter.style.display = 'none';
    if (eksPadam) eksPadam.style.display = 'none';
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
    const posOrigin = UJI.dunia.g.position; // (8.3, 0.362, -7.35)

    if (stats.bukaSemua) UJI.A.buka = 99;

    // --- 1. Buat Model 3D HT di Saku/Tangan (menempel di kamera) ---
    let htMesh = null, htLedMat = null;
    try {
      const Vec3 = cam.position.constructor;
      // Cari konstruktor Mesh, BoxGeometry, MeshStandardMaterial dari objek yang ada di scene
      let sampleMesh = null;
      UJI.scene.traverse((o) => { if (!sampleMesh && o.isMesh && o.material?.isMeshStandardMaterial) sampleMesh = o; });
      if (sampleMesh) {
        const MeshCtor = sampleMesh.constructor;
        const MatCtor = sampleMesh.material.constructor;
        const GroupCtor = UJI.dunia.g.constructor;
        // Clone kotak sederhana dari geometri yang ada atau buat skala dari box
        let boxGeo = null;
        UJI.scene.traverse((o) => { if (!boxGeo && o.isMesh && o.geometry?.type === 'BoxGeometry') boxGeo = o.geometry; });
        if (boxGeo) {
          htMesh = new GroupCtor();
          const bodyMat = new MatCtor({ color: 0x1e2226, roughness: 0.55 });
          const screenMat = new MatCtor({ color: 0x1b3a2b, emissive: 0x2ea043, emissiveIntensity: 0.4 });
          htLedMat = new MatCtor({ color: 0x222222, emissive: 0x00ff44, emissiveIntensity: 0 });

          const body = new MeshCtor(boxGeo, bodyMat);
          body.scale.set(0.06, 0.14, 0.032);
          const ant = new MeshCtor(boxGeo, bodyMat);
          ant.scale.set(0.008, 0.11, 0.008);
          ant.position.set(0.02, 0.12, 0);
          const screen = new MeshCtor(boxGeo, screenMat);
          screen.scale.set(0.044, 0.036, 0.004);
          screen.position.set(0, 0.025, 0.016);
          const led = new MeshCtor(boxGeo, htLedMat);
          led.scale.set(0.01, 0.01, 0.006);
          led.position.set(-0.018, 0.062, 0.016);

          htMesh.add(body, ant, screen, led);
          htMesh.position.set(0.22, -0.22, -0.36);
          htMesh.rotation.set(0.15, -0.35, 0.08);
          htMesh.visible = false;
          cam.add(htMesh);

          // --- 2. Tambahkan Unit Genset 3D + Jeriken BBM di samping luar pos ---
          const gensetGrp = new GroupCtor();
          const gBody = new MeshCtor(boxGeo, new MatCtor({ color: 0xb8860b, roughness: 0.5, metalness: 0.3 }));
          gBody.scale.set(0.75, 0.58, 0.52);
          gBody.position.set(0, 0.29, 0);
          const gFrame = new MeshCtor(boxGeo, new MatCtor({ color: 0x22262a, roughness: 0.7 }));
          gFrame.scale.set(0.8, 0.08, 0.58);
          gFrame.position.set(0, 0.04, 0);
          gensetGrp.add(gBody, gFrame);
          gensetGrp.position.set(posOrigin.x - 2.35, posOrigin.y - 0.36, posOrigin.z + 0.85);
          UJI.scene.add(gensetGrp);

          const jeriken = new MeshCtor(boxGeo, new MatCtor({ color: 0xc4231c, roughness: 0.4 }));
          jeriken.scale.set(0.24, 0.34, 0.16);
          jeriken.position.set(posOrigin.x - 2.35, posOrigin.y - 0.19, posOrigin.z + 1.48);
          UJI.scene.add(jeriken);
        }
      }
    } catch (_) {}

    // --- 3. Patch game.radio agar 3D HT di saku/tangan berkedip & bersuara radio PPKA ---
    const origRadio = game.radio.bind(game);
    game.radio = function (teks, rate = 0.92) {
      bunyiRadioHT(UJI.suara, false);
      state.htBicaraT = Math.max(3.5, teks.length * 0.075);
      origRadio(teks, rate);
      setTimeout(() => { if (game.jalan) bunyiRadioHT(UJI.suara, true); }, Math.min(6000, teks.length * 65));
    };

    // --- 4. Daftar SEMUA Objek 3D Interaktif di Dalam & Luar Pos ---
    const Vec3 = cam.position.constructor;
    const pPos = (lx, ly, lz) => new Vec3(posOrigin.x + lx, posOrigin.y + ly, posOrigin.z + lz);

    const objekPos3D = [
      {
        p: pPos(-1.35, 1.48, -1.32), r: 0.26,
        label: () => state.gangguan?.tipe === 'sirine' ? 'Klik / E: Reset Panel MCB (Perbaiki Sirine)' : 'Klik / E: Cek Panel MCB Listrik',
        aksi: () => {
          UJI.suara.klik(1.2);
          if (state.gangguan?.tipe === 'sirine') {
            state.gangguan = null; game.sirine = true;
            state.gangguanSesi++; stats.totalGangguanDiperbaiki++; simpanStats();
            game.skor.bonus = (game.skor.bonus || 0) + 4;
            game.ui.pesan('MCB di-reset! Sirine kembali normal (+4 bonus).', 4, 'baik');
          } else if (state.gangguan?.tipe === 'pln') {
            game.ui.pesan('PLN sedang padam! Keluar ke samping pos untuk menyalakan Genset 3D.', 5, 'buruk');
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
          game.ui.pesan(state.pakaiTopi ? 'Topi dinas PJL dipakai. Siap bertugas!' : 'Topi dinas diletakkan kembali.', 3, 'baik');
        }
      },
      {
        p: pPos(-0.98, 1.38, -1.36), r: 0.24,
        label: () => 'Klik / E: Gunakan Kotak P3K',
        aksi: () => {
          state.fokus = Math.min(100, state.fokus + 25); UJI.suara.klik(1.1);
          game.ui.pesan(`Kotak P3K diperiksa & digunakan. Kondisi segar (Fokus ${Math.round(state.fokus)}%).`, 3.5, 'baik');
        }
      },
      {
        p: pPos(-0.66, 1.25, -1.34), r: 0.28,
        label: () => state.pakaiRompi ? 'Klik / E: Gantung Rompi Keselamatan' : 'Klik / E: Pakai Rompi Keselamatan Oranye',
        aksi: () => {
          state.pakaiRompi = !state.pakaiRompi; UJI.suara.klik(1.0);
          game.ui.pesan(state.pakaiRompi ? 'Rompi keselamatan oranye dipakai! Aman mengatur di luar pos.' : 'Rompi keselamatan digantung kembali.', 3.5, 'baik');
        }
      },
      {
        p: pPos(-0.72, 0.28, -1.18), r: 0.28,
        label: () => state.pakaiBoot ? 'Klik / E: Lepas Sepatu Boot' : 'Klik / E: Pakai Sepatu Boot / Sapu Pos',
        aksi: () => {
          state.pakaiBoot = !state.pakaiBoot; UJI.suara.klik(0.9);
          game.ui.pesan(state.pakaiBoot ? 'Sepatu boot dinas dipakai (siap kondisi hujan).' : 'Sepatu boot diletakkan rapi.', 3);
        }
      },
      {
        p: pPos(-0.18, 2.02, -1.36), r: 0.28,
        label: () => state.kipasPos ? 'Klik / E: Matikan Kipas Angin Dinding' : 'Klik / E: Nyalakan Kipas Angin Dinding',
        aksi: () => {
          state.kipasPos = !state.kipasPos; UJI.suara.klik(1.1);
          game.ui.pesan(state.kipasPos ? 'Kipas angin menyala. Udara pos lebih sejuk!' : 'Kipas angin dimatikan.', 3);
        }
      },
      {
        p: pPos(-0.20, 0.85, -1.18), r: 0.28,
        label: () => 'Klik / E: Minum Air dari Dispenser',
        aksi: () => {
          state.fokus = Math.min(100, state.fokus + 35); UJI.suara.klik(1.3);
          game.ui.pesan(`Minum air segar dari dispenser! Fokus naik ke ${Math.round(state.fokus)}%.`, 3.5, 'baik');
        }
      },
      {
        p: pPos(0.62, 0.88, -1.18), r: 0.34,
        label: () => 'Klik / E: Seduh Kopi / Makan Mi Kuah (Pantry)',
        aksi: () => {
          state.fokus = 100; UJI.suara.klik(1.4);
          game.ui.pesan('Menikmati kopi panas & mi kuah dari termos! Fokus kembali 100%.', 4, 'baik');
        }
      },
      {
        p: pPos(1.36, 1.50, -1.36), r: 0.22,
        label: () => state.lampuPos ? 'Klik / E: Matikan Saklar Lampu Pos' : 'Klik / E: Nyalakan Saklar Lampu Pos',
        aksi: () => {
          state.lampuPos = !state.lampuPos; UJI.suara.klik(1.0);
          if (UJI.dunia.lampuPos) UJI.dunia.lampuPos.visible = state.lampuPos;
          game.ui.pesan(state.lampuPos ? 'Lampu neon pos dinyalakan.' : 'Lampu neon pos dimatikan (hemat daya genset).', 3);
        }
      },
      {
        p: pPos(1.36, 1.05, -0.95), r: 0.26,
        label: () => state.radioMusik ? 'Klik / E: Matikan Radio Pos' : 'Klik / E: Nyalakan Radio Berita Lokal',
        aksi: () => {
          state.radioMusik = !state.radioMusik; UJI.suara.klik(1.1);
          if (state.radioMusik) game.radio('Radio RRI Lokal: Kondisi lintas rel Jawa hari ini terpantau lancar, harap pengendara patuhi palang perlintasan.');
          else game.ui.pesan('Radio pos dimatikan.', 2.5);
        }
      },
      {
        p: pPos(-1.45, 0.35, -0.35), r: 0.28,
        label: () => state.bawaApar ? 'Klik / E: Kembalikan Tabung APAR' : 'Klik / E: Cek / Siagakan APAR Pemadam',
        aksi: () => {
          state.bawaApar = !state.bawaApar; UJI.suara.klik(1.0);
          game.ui.pesan(state.bawaApar ? 'APAR diperiksa: tekanan hijau (siap pakai).' : 'APAR dikembalikan ke tempatnya.', 3);
        }
      },
      {
        p: pPos(-1.12, 0.28, -0.65), r: 0.26,
        label: () => state.bawaCone ? 'Klik / E: Kembalikan Traffic Cone' : 'Klik / E: Siagakan Traffic Cone Darurat',
        aksi: () => {
          state.bawaCone = !state.bawaCone; UJI.suara.klik(1.0);
          game.ui.pesan(state.bawaCone ? 'Traffic cone siap digunakan untuk pengamanan jalur.' : 'Traffic cone dikembalikan.', 3);
        }
      },
      {
        p: pPos(1.32, 0.32, -0.15), r: 0.28,
        label: () => 'Klik / E: Istirahat Sejenak di Bangku',
        aksi: () => {
          state.fokus = Math.min(100, state.fokus + 15); UJI.suara.klik(0.8);
          game.ui.pesan(`Istirahat sejenak di bangku pos. Fokus: ${Math.round(state.fokus)}%.`, 3);
        }
      },
      // Unit Genset 3D di luar pos
      {
        p: new Vec3(posOrigin.x - 2.35, posOrigin.y, posOrigin.z + 0.85), r: 0.45,
        label: () => state.bawaJeriken
          ? `Klik / E: Tuang BBM Jeriken ke Genset (BBM ${Math.round(state.genset.bbm)}%)`
          : state.genset.nyala
            ? `Klik / E: Matikan Genset (BBM ${Math.round(state.genset.bbm)}%, ${Math.round(state.genset.suhu)}°C)`
            : `Klik / E: Nyalakan Starter Genset (BBM ${Math.round(state.genset.bbm)}%)`,
        aksi: () => {
          if (state.bawaJeriken) {
            state.genset.bbm = 100;
            state.bawaJeriken = false;
            UJI.suara.klik(1.5);
            game.ui.pesan('BBM Genset berhasil diisi penuh 100% dari jeriken!', 4, 'baik');
            return;
          }
          if (state.genset.nyala) {
            state.genset.nyala = false;
            aturSuaraGenset(UJI.suara, false);
            UJI.suara.klik(0.9);
            game.ui.pesan('Genset dimatikan.', 3);
            if (state.gangguan?.tipe === 'pln' && eksPadam) eksPadam.style.display = 'block';
          } else {
            if (state.genset.bbm <= 0) {
              game.ui.pesan('BBM Genset habis! Ambil jeriken merah di samping genset dulu.', 4, 'buruk');
              return;
            }
            state.genset.nyala = true;
            aturSuaraGenset(UJI.suara, true);
            UJI.suara.klik(1.4);
            if (state.gangguan?.tipe === 'pln') {
              state.gangguan = null;
              if (eksPadam) eksPadam.style.display = 'none';
              state.gangguanSesi++; stats.totalGangguanDiperbaiki++; simpanStats();
              game.skor.bonus = (game.skor.bonus || 0) + 5;
              game.ui.pesan('Genset menyala! Listrik pos & panel kembali hidup (+5 bonus).', 4, 'baik');
            } else {
              game.ui.pesan(`Genset menyala (BBM ${Math.round(state.genset.bbm)}%).`, 3, 'baik');
            }
          }
        }
      },
      // Jeriken BBM di samping genset
      {
        p: new Vec3(posOrigin.x - 2.35, posOrigin.y - 0.1, posOrigin.z + 1.48), r: 0.32,
        label: () => state.bawaJeriken ? 'Klik / E: Letakkan Jeriken BBM' : 'Klik / E: Ambil Jeriken BBM Solar',
        aksi: () => {
          state.bawaJeriken = !state.bawaJeriken; UJI.suara.klik(1.1);
          game.ui.pesan(state.bawaJeriken ? 'Jeriken BBM diambil. Klik unit Genset untuk mengisi bahan bakar!' : 'Jeriken BBM diletakkan kembali.', 3.5);
        }
      }
    ];

    // --- 5. Patch game.mulai (Endless Realistis & Shift Padat Realistis 6-8 KA/jam) ---
    const origMulai = game.mulai.bind(game);
    game.mulai = function (idx) {
      if (idx === 'endless') {
        const cfg = state.endlessConfig;
        const kaAwal = [];
        let curT = 85;
        for (let i = 0; i < 3; i++) {
          kaAwal.push(buatDataKA(curT, false, false, false).slice(0, 6));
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
    game.selesai = function () {
      if (state.modeEndless) return;
      origSelesai();
    };

    // --- 6. Patch game.tekan: Jika motor palang macet, HARUS diatur manual di tiang palang! ---
    const origTekan = game.tekan.bind(game);
    game.tekan = function (btn) {
      if (state.gangguan?.tipe === 'pln' && !state.genset.nyala) {
        this.ui.pesan('Listrik padam! Keluar pos dan nyalakan Genset 3D di samping pos!', 4, 'buruk');
        this.suara.klik(0.3);
        return;
      }
      if (state.gangguan?.tipe === 'palang' && (btn === 'tutup' || btn === 'buka')) {
        this.ui.pesan('Motor palang macet! Keluar ke tiang palang dan tahan Klik/E untuk atur manual!', 5, 'buruk');
        this.suara.klik(0.4);
        return;
      }
      origTekan(btn);
    };

    // --- 7. Patch game.detak ---
    const origDetak = game.detak.bind(game);
    const tmpVec = new Vec3();
    game.detak = function (dt) {
      origDetak(dt);
      if (!this.jalan || !this.S) return;

      if (peluitCooldown > 0) peluitCooldown -= dt;

      // Update 3D HT di tangan/saku
      if (htMesh) {
        htMesh.visible = state.htPegang && !this.pemain.pegang;
        if (state.htBicaraT > 0) {
          state.htBicaraT -= dt;
          if (htLedMat) htLedMat.emissiveIntensity = Math.sin(this.t * 18) > 0 ? 3.0 : 0.4;
        } else if (htLedMat) {
          htLedMat.emissiveIntensity = 0;
        }
      }

      // Simulasi Genset Full
      if (state.genset.nyala) {
        const beban = (state.lampuPos ? 0.4 : 0.25) + (state.kipasPos ? 0.1 : 0);
        state.genset.bbm = Math.max(0, state.genset.bbm - dt * beban);
        state.genset.suhu = Math.min(95, state.genset.suhu + dt * 0.35);
        if (state.genset.bbm <= 0) {
          state.genset.nyala = false;
          aturSuaraGenset(this.suara, false);
          this.ui.pesan('BBM Genset habis! Ambil jeriken di samping genset untuk isi ulang.', 6, 'buruk');
          if (state.gangguan?.tipe === 'pln' && eksPadam) eksPadam.style.display = 'block';
        }
      } else {
        state.genset.suhu = Math.max(25, state.genset.suhu - dt * 1.0);
      }

      state.fokus = Math.max(15, state.fokus - (state.kipasPos ? 0.12 : 0.24) * dt);

      // Efek getaran halus saat kereta berat / cepat melintas
      let getar = 0;
      for (const r of this.R) {
        if (r.cepat && r.k && !r.f.selesai && !r.k.rem && r.k.v < 52) r.k.v = 52; // ~187 km/jam (uji kecepatan tinggi)
        if (r.k && r.k.diJalan && r.k.v > 5) {
          const distRel = Math.abs(this.pemain.p.z - r.k.z);
          if (distRel < 16) {
            getar = Math.max(getar, (1 - distRel / 16) * (r.cepat ? 0.028 : r.jenis === 'barang' ? 0.02 : 0.01));
          }
        }
        if (r.f.lewat && !state.countedIds.has(r.id)) {
          state.countedIds.add(r.id);
          state.kaLewatSesi++;
          stats.totalKereta++;
          if (state.modeEndless && state.kaLewatSesi > stats.rekorEndlessKereta) stats.rekorEndlessKereta = state.kaLewatSesi;
          simpanStats();
        }
      }
      if (getar > 0 && cam) {
        cam.position.x += (Math.random() - 0.5) * getar;
        cam.position.y += (Math.random() - 0.5) * getar;
      }

      // Deteksi Bidikan 3D untuk SEMUA Objek Pos & Engkol Manual Palang
      state.target3D = null;
      let bestScore = 1.0;
      for (const obj of objekPos3D) {
        tmpVec.copy(obj.p).sub(cam.position);
        const dist = tmpVec.length();
        if (dist > 2.35) continue;
        const angle = Math.acos(Math.min(1, tmpVec.dot(this.pemain.lihat) / dist));
        const score = angle / (Math.atan(obj.r / dist) + 0.04);
        if (score < bestScore) { bestScore = score; state.target3D = obj; }
      }

      // Cek apakah pemain berada di dekat tiang palang saat palang MACET (pengaturan manual!)
      if (!state.target3D && state.gangguan?.tipe === 'palang') {
        for (const pal of this.dunia.palang) {
          const palPos = pal.l.getWorldPosition(new Vec3());
          const dist = palPos.distanceTo(cam.position);
          if (dist < 2.8) {
            state.target3D = {
              isEngkol: true,
              pal,
              label: () => pal.sudut > 0.1
                ? 'Tahan Klik / E: Turunkan Palang Secara Manual'
                : 'Tahan Klik / E: Naikkan Palang Secara Manual (Selesai Macet)'
            };
            break;
          }
        }
      }

      // Proses engkol manual palang saat ditahan
      if (state.target3D?.isEngkol && (state.tahanKlik || this.pemain.tahanE)) {
        const pal = state.target3D.pal;
        const adaKA = this.R.some((r) => r.k && !r.f.lewat && r.k.d < 900);
        const targetSudut = adaKA ? 0 : 1.25;
        const arah = Math.sign(targetSudut - pal.sudut);
        pal.sudut = Math.max(0, Math.min(1.25, pal.sudut + arah * 0.55 * dt));
        pal.l.rotation.z = pal.sudut;
        if (Math.abs(pal.sudut - targetSudut) < 0.05) {
          state.gangguan = null;
          state.gangguanSesi++; stats.totalGangguanDiperbaiki++; simpanStats();
          this.skor.bonus = (this.skor.bonus || 0) + 6;
          this.ui.pesan('Palang berhasil diatur secara manual! Motor kembali normal (+6 bonus).', 4, 'baik');
        }
      }

      if (eks3dLabel) {
        if (state.target3D && !this.pemain.pegang) {
          eks3dLabel.textContent = state.target3D.label();
          eks3dLabel.style.display = 'block';
        } else {
          eks3dLabel.style.display = 'none';
        }
      }

      // Spawner Mode Endless (Realistis GAPEKA)
      if (state.modeEndless) {
        const belumLewat = this.R.filter((r) => !r.f.lewat).length;
        if (belumLewat < 3 && this.t + 160 > state.nextSpawnT) {
          const isCepat = Math.random() < 0.12;
          tambahKeretaDinamis(this, Math.max(this.t + 90, state.nextSpawnT), false, isCepat, false);
          state.nextSpawnT = Math.max(this.t + 90, state.nextSpawnT) + intervalKA(state.endlessConfig.frekuensiKA);
        }
        if (state.endlessConfig.cuaca === 'dinamis' && this.t > state.nextCuacaT) {
          state.nextCuacaT = this.t + 200 + Math.random() * 140;
          const baru = this.langit.hujan > 0.2 ? 'cerah' : 'hujan';
          this.langit.atur(this.jam, baru);
          this.ui.pesan(baru === 'hujan' ? 'Hujan mulai turun di sekitar JPL 352.' : 'Hujan mulai reda.', 5);
        }
      }

      // Kejadian Acak Realistis (tidak berlebihan)
      if (state.endlessConfig.eventAcak && !state.gangguan && this.t > state.nextGangguanT) {
        state.nextGangguanT = this.t + 180 + Math.random() * 160;
        const roll = Math.random();
        if (roll < 0.35) {
          state.gangguan = { tipe: 'pln', t: 0 };
          if (eksPadam && !state.genset.nyala) eksPadam.style.display = 'block';
          this.ui.pesan('Listrik PLN padam! Keluar ke samping pos untuk menyalakan Genset 3D.', 7, 'buruk');
        } else if (roll < 0.7) {
          state.gangguan = { tipe: 'palang', t: 0 };
          this.ui.pesan('Motor palang macet! Keluar ke tiang palang untuk mengatur secara manual.', 7, 'buruk');
        } else if (this.sirine) {
          state.gangguan = { tipe: 'sirine', t: 0 };
          this.sirine = false;
          this.ui.pesan('MCB sirine turun! Klik Panel MCB di dinding pos untuk reset.', 7, 'buruk');
        }
      }

      if (state.endlessConfig.eventAcak && !state.penerobosAktif && this.sirine && !this.tertutup && this.t > state.nextPenerobosT) {
        const kandidat = this.lalin.k.find((k) => !k.mogok && k.s > -26 && k.s < -9 && (k.j === 'motor' || k.j === 'mpv'));
        if (kandidat) {
          state.nextPenerobosT = this.t + 110 + Math.random() * 90;
          state.penerobosAktif = { k: kandidat, t: 0 };
          kandidat.v = Math.max(kandidat.v, 9.0);
          this.ui.pesan('Ada pengendara nekat menerobos! Tiup peluit (F) untuk menghentikannya!', 5, 'buruk');
        }
      }
      if (state.penerobosAktif) {
        state.penerobosAktif.t += dt;
        if (!this.lalin.k.includes(state.penerobosAktif.k) || state.penerobosAktif.k.s > 8 || state.penerobosAktif.t > 8) {
          state.penerobosAktif = null;
        }
      }

      // Update HUD ringkas
      const palStatus = state.gangguan?.tipe === 'palang'
        ? '<span class="eks-badge danger">PALANG MACET (ATUR MANUAL DI TIANG)</span>'
        : this.tertutup ? '<span class="eks-badge ok">PALANG TERTUTUP</span>' : '<span class="eks-badge">PALANG TERBUKA</span>';
      const plnStatus = state.gangguan?.tipe === 'pln' && !state.genset.nyala ? '<span class="eks-badge danger">PLN PADAM (NYALAKAN GENSET)</span>' : '';
      const genStatus = state.genset.nyala ? `<span class="eks-badge ok">GENSET ON (${Math.round(state.genset.bbm)}%)</span>` : '';
      const htStatus = state.htPegang ? '<span class="eks-badge warn">HT AKTIF (Klik Kiri: Panggil PPKA)</span>' : '';
      const kaCounter = `<span class="eks-badge">${hitungPangkat(stats)} · Fokus ${Math.round(state.fokus)}% · KA: ${state.kaLewatSesi}</span>`;
      eksHud.innerHTML = palStatus + plnStatus + genStatus + htStatus + kaCounter;
    };

    // --- 8. Interaksi Klik Kiri & E pada Objek 3D Pos + HT di Tangan ---
    function picuInteraksi3D() {
      if (!game.jalan) return;
      // Jika sedang memegang 3D HT di tangan → panggil PPKA!
      if (state.htPegang && !game.pemain.pegang) {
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

    // Keyboard HANYA untuk alat di badan petugas (T: 3D HT, F: Peluit, L: Senter, E: Interaksi 3D)
    addEventListener('keydown', (e) => {
      if (e.repeat || !game.jalan) return;
      if (e.code === 'KeyE') picuInteraksi3D();

      if (e.code === 'KeyT') {
        state.htPegang = !state.htPegang;
        UJI.suara.klik(1.1);
        game.ui.pesan(state.htPegang ? '3D HT diangkat dari saku. Klik kiri untuk menghubungi PPKA.' : 'HT disimpan kembali ke saku.', 3);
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
          state.penerobosSesi++; stats.totalPenerobosDicegah++; simpanStats();
          game.skor.bonus = (game.skor.bonus || 0) + 3;
          game.ui.pesan('Pengendara nekat berhenti mendengar peluit! (+3 bonus)', 4, 'baik');
        }
      }
    });

    // --- 9. Menu Mode Tanpa Akhir & Statistik ---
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
    new MutationObserver(injectMenuButtons).observe(menuEl, { childList: true, subtree: true, attributes: true });
    injectMenuButtons();
  }
})();
