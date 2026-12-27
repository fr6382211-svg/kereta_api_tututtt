(() => {
  'use strict';

  const STORAGE_KEY = 'pjl352_ekspansi_v1';

  const defaultStats = {
    totalKereta: 0,
    totalKLB: 0,
    totalVVIP: 0,
    totalPenerobosDicegah: 0,
    totalGangguanDiperbaiki: 0,
    totalMogokSelesai: 0,
    rekorEndlessKereta: 0,
    rekorEndlessSkor: 0,
    bukaSemua: false
  };

  function hitungPangkat(s) {
    const n = s.totalKereta || 0;
    if (n >= 150) return 'Kepala Pos JPL 352';
    if (n >= 70) return 'Pengawas Perlintasan';
    if (n >= 30) return 'PJL Senior';
    if (n >= 10) return 'PJL Muda';
    return 'PJL Magang';
  }

  let stats = Object.assign({}, defaultStats, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));
  const simpanStats = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));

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

  const KA_SUPER_CEPAT = [
    ['eksekutif', 'KA Cepat Ekspres', 9001, 9012],
    ['eksekutif', 'Argo Kilat Spesial', 9021, 9028],
    ['eksekutif', 'KLB Uji Kecepatan Tinggi', 9091, 9099]
  ];

  const KLB_NAMA = [
    ['eksekutif', 'KLB Inspeksi RailOne'],
    ['lokal', 'KLB Kirim Rangkaian'],
    ['barang', 'KLB Balas & Perawatan Rel'],
    ['ekonomi', 'KLB Tambahan Darurat']
  ];

  const formatJam = (e) => {
    e = ((e % 24) + 24) % 24;
    const t = Math.round(e * 60);
    return `${String((t / 60) | 0).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`;
  };

  // --- Injeksi CSS tambahan untuk HUD & Modal Ekspansi ---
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
      max-width: min(560px, 60vw);
    }
    .eks-badge {
      background: rgba(12, 16, 19, 0.82);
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
      background: rgba(196, 35, 28, 0.88);
      color: #fff;
      animation: eks-blink 0.8s infinite alternate;
    }
    @keyframes eks-blink {
      from { opacity: 0.78; }
      to { opacity: 1; }
    }
    #eks-shortcut {
      position: fixed;
      bottom: 18px;
      right: 24px;
      background: rgba(12, 16, 19, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 4px;
      padding: 6px 10px;
      font-size: 12px;
      color: #c9ccc6;
      pointer-events: none;
      z-index: 5;
      line-height: 1.5;
      text-align: right;
    }
    #eks-shortcut b { color: #f2b90c; }
    .eks-tag-klb {
      background: #c4231c;
      color: #fff;
      font-size: 11px;
      padding: 1px 5px;
      border-radius: 3px;
      margin-left: 4px;
      font-weight: 700;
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
    .eks-stat-box small {
      display: block;
      color: #aeb4b2;
      font-size: 12px;
    }
    .eks-stat-box strong {
      font-size: 24px;
      color: #f2b90c;
      font-variant-numeric: tabular-nums;
    }
    .eks-btn-accent {
      background: #1f6feb !important;
      color: #fff !important;
    }
    .eks-btn-accent:hover {
      background: #388bfd !important;
    }
    .eks-btn-danger {
      background: #c4231c !important;
      color: #fff !important;
    }
    #eks-senter {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 3;
      background: radial-gradient(circle at 50% 50%, rgba(255, 248, 220, 0.22) 0%, rgba(255, 248, 220, 0.08) 22%, rgba(0, 0, 0, 0) 52%);
      mix-blend-mode: screen;
      display: none;
    }
    #eks-padam {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 2;
      background: rgba(5, 8, 12, 0.55);
      display: none;
    }
    #eks-misi {
      position: fixed;
      top: 18px;
      right: 24px;
      background: rgba(12, 16, 19, 0.84);
      border: 1px solid rgba(242, 185, 12, 0.45);
      border-radius: 5px;
      padding: 8px 12px;
      font-size: 13px;
      color: #f1efe7;
      pointer-events: none;
      z-index: 5;
      max-width: 290px;
      line-height: 1.4;
    }
    #eks-misi b { color: #f2b90c; display: block; margin-bottom: 2px; }
    #eks-panel-pos {
      position: fixed;
      inset: 0;
      background: rgba(10, 14, 17, 0.78);
      display: none;
      place-items: center;
      z-index: 12;
      padding: 20px;
    }
    #eks-panel-pos.buka { display: grid; }
    .eks-pos-card {
      background: #151b20;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 8px;
      padding: 22px;
      width: min(560px, 95vw);
      max-height: 90vh;
      overflow-y: auto;
      color: #f1efe7;
    }
    .eks-pos-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 10px;
      margin: 14px 0;
    }
    .eks-pos-btn {
      background: #222a30 !important;
      color: #f1efe7 !important;
      border: 1px solid rgba(255, 255, 255, 0.16) !important;
      padding: 10px !important;
      text-align: left;
      font-size: 13px;
      border-radius: 5px;
      cursor: pointer;
    }
    .eks-pos-btn:hover { background: #2d3740 !important; border-color: #f2b90c !important; }
    .eks-pos-btn.aktif { background: #1c6b3a !important; border-color: #7ee787 !important; }
    .eks-pos-btn small { display: block; opacity: 0.75; font-size: 11px; margin-top: 2px; }
    .eks-bar {
      height: 6px;
      background: #2a3238;
      border-radius: 3px;
      overflow: hidden;
      margin-top: 6px;
    }
    .eks-bar > i {
      display: block;
      height: 100%;
      background: #f2b90c;
      transition: width 0.2s;
    }
  `;
  document.head.appendChild(style);

  // --- Elemen HUD tambahan ---
  const hudEl = document.querySelector('#hud');
  const eksHud = document.createElement('div');
  eksHud.id = 'eks-hud';
  const eksShortcut = document.createElement('div');
  eksShortcut.id = 'eks-shortcut';
  eksShortcut.innerHTML = '<b>I</b> Panel Pos &nbsp;|&nbsp; <b>R</b> Genset &nbsp;|&nbsp; <b>B</b> Isi BBM &nbsp;|&nbsp; <b>C</b> Kopi &nbsp;|&nbsp; <b>F</b> Peluit &nbsp;|&nbsp; <b>G</b> TOA &nbsp;|&nbsp; <b>L</b> Senter &nbsp;|&nbsp; <b>X</b> Cek PPKA';
  const eksSenter = document.createElement('div');
  eksSenter.id = 'eks-senter';
  const eksPadam = document.createElement('div');
  eksPadam.id = 'eks-padam';
  const eksMisi = document.createElement('div');
  eksMisi.id = 'eks-misi';
  const eksPanelPos = document.createElement('div');
  eksPanelPos.id = 'eks-panel-pos';
  if (hudEl) {
    hudEl.appendChild(eksPadam);
    hudEl.appendChild(eksSenter);
    hudEl.appendChild(eksMisi);
    hudEl.appendChild(eksHud);
    hudEl.appendChild(eksShortcut);
  }
  document.body.appendChild(eksPanelPos);

  // --- Suara Peluit Sintetis (WebAudio) ---
  let peluitCooldown = 0;
  function bunyikanPeluit(suara) {
    try {
      const ctx = suara?.c || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(2850, now);
      osc2.frequency.setValueAtTime(3120, now);

      // Efek pea-whistle (trill)
      lfo.frequency.setValueAtTime(36, now);
      lfoGain.gain.setValueAtTime(140, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);

      const vol = ((window.UJI?.A?.vol ?? 90) / 100) * 0.22;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.04);
      gain.gain.setValueAtTime(vol, now + 0.42);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);
      osc1.stop(now + 0.6);
      osc2.stop(now + 0.6);
      lfo.stop(now + 0.6);
    } catch (_) {}
  }

  // --- State Ekspansi ---
  const state = {
    modeEndless: false,
    endlessConfig: {
      jam: 7.0,
      cuaca: 'dinamis', // 'cerah' | 'hujan' | 'dinamis'
      padat: 1.35,
      frekuensiKA: 'padat', // 'normal' (6-8/jam), 'padat' (10-14/jam), 'ekstrem' (16-22/jam)
      eventAcak: true
    },
    nextSpawnT: 90,
    nextKlbT: 140,
    nextGangguanT: 110,
    nextPenerobosT: 75,
    nextCuacaT: 180,
    gangguan: null, // null | { tipe: 'sirine' | 'palang' | 'pln', t: number }
    penerobosAktif: null, // { k, t }
    senterNyala: false,
    toaCooldown: 0,
    // Sistem Genset Full
    genset: {
      nyala: false,
      bbm: 100, // 0 - 100%
      suhu: 25, // 25 - 100 C
      osc: null,
      gain: null
    },
    // Interaksi Benda Pos
    lampuPos: true,
    kipasPos: false,
    kopiSisa: 3,
    fokus: 100, // Stamina / fokus PJL
    // Sistem Anti-Bosan (Combo & Misi Dinamis)
    combo: 0,
    misi: null, // { teks, target, progres, tipe, bonus }
    kaLewatSesi: 0,
    klbSesi: 0,
    penerobosSesi: 0,
    gangguanSesi: 0,
    countedIds: new Set(),
    countedMogok: new Set()
  };

  function buatDataKA(tSec, isKLB = false, isCepat = false, isVVIP = false) {
    const arah = Math.random() < 0.5 ? 1 : -1;
    if (isVVIP) {
      return [tSec, 'eksekutif', arah, 'KA VVIP 01', 'KLB Kepresidenan ★', 0, true, false, true];
    }
    if (isCepat) {
      const [jenis, nama, minNo, maxNo] = KA_SUPER_CEPAT[(Math.random() * KA_SUPER_CEPAT.length) | 0];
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
    const telat = Math.random() < 0.22 ? 20 + ((Math.random() * 40) | 0) : 0;
    return [tSec, jenis, arah, no, nama, telat, false, false, false];
  }

  function intervalKA(freq) {
    // 1 jam in-game = 600 detik nyata
    if (freq === 'ekstrem') return 26 + Math.random() * 22; // ~15-20 KA / jam
    if (freq === 'padat') return 42 + Math.random() * 26;   // ~10-13 KA / jam
    return 72 + Math.random() * 36;                         // ~6-8 KA / jam
  }

  function tambahKeretaDinamis(game, tSec, isKLB = false, isCepat = false, isVVIP = false) {
    const [t, jenis, arah, no, nama, telat] = buatDataKA(tSec, isKLB, isCepat, isVVIP);
    const id = `eks-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const entry = {
      id,
      t,
      jenis,
      arah,
      no,
      nama: isKLB && !isVVIP ? `${nama} [KLB]` : nama,
      telat,
      klb: isKLB,
      cepat: isCepat,
      vvip: isVVIP,
      jamTulis: formatJam(game.S.jam + ((t - telat) * 6) / 3600),
      f: {},
      n: { telepon: 0, tutup: 0, buka: 0, sikap: 0, catat: 0 }
    };
    game.R.push(entry);
    game.R.sort((a, b) => a.t - b.t);
    try {
      game.dunia.tulisJadwal(game.R.slice(-10), game.S.jam);
    } catch (_) {}

    // Peluang mogok acak pada kereta ini (di mode Endless atau Shift Padat)
    if (state.endlessConfig.eventAcak && !isVVIP && Math.random() < 0.24) {
      const tipeMogok = ['motor', 'mpv', 'truk'][(Math.random() * 3) | 0];
      game.mg.push({ r: entry, j: tipeMogok, st: 0 });
    }

    if (isVVIP) {
      game.radio(`PERHATIAN KHUSUS JPL 352! ${entry.no} melintas langsung dari arah ${arah > 0 ? 'barat' : 'timur'}! Tutup palang lebih awal dan petugas wajib sikap sempurna Semboyan 1 di depan pos!`);
      game.ui.pesan(`★ KA VVIP MENDADAK dari ${arah > 0 ? 'Barat' : 'Timur'}! Pengamanan ekstra ketat!`, 7, 'buruk');
    } else if (isKLB) {
      state.klbSesi++;
      stats.totalKLB++;
      simpanStats();
      game.radio(`PERHATIAN JPL 352! Kereta Luar Biasa ${entry.no} (${nama}) dari arah ${arah > 0 ? 'barat' : 'timur'} masuk petak jalan tanpa jadwal! Segera amankan perlintasan!`);
      game.ui.pesan(`KLB MENDADAK: ${entry.no} dari ${arah > 0 ? 'Barat' : 'Timur'}!`, 6, 'buruk');
    }
    return entry;
  }

  // --- Suara Mesin Genset Sintetis (WebAudio) ---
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
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        state.genset.osc = osc;
        state.genset.gain = gain;
      } else if (state.genset.osc) {
        state.genset.osc.stop();
        state.genset.osc.disconnect();
        state.genset.gain?.disconnect();
        state.genset.osc = null;
        state.genset.gain = null;
      }
    } catch (_) {}
  }

  function buatMisiBaru() {
    const daftar = [
      { tipe: 'ka', teks: 'Amankan 3 kereta beruntun', target: 3, progres: 0, bonus: 15 },
      { tipe: 'cepat', teks: 'Amankan 1 Kereta Super Cepat', target: 1, progres: 0, bonus: 20 },
      { tipe: 'cegah', teks: 'Cegah 1 penerobos (Peluit/TOA)', target: 1, progres: 0, bonus: 15 },
      { tipe: 'bbm', teks: 'Isi ulang BBM Genset (B)', target: 1, progres: 0, bonus: 10 },
      { tipe: 'kopi', teks: 'Minum kopi untuk jaga fokus (C)', target: 1, progres: 0, bonus: 10 }
    ];
    state.misi = daftar[(Math.random() * daftar.length) | 0];
  }

  function progresMisi(game, tipe) {
    if (!state.misi || state.misi.tipe !== tipe) return;
    state.misi.progres++;
    if (state.misi.progres >= state.misi.target) {
      const b = state.misi.bonus;
      game.skor.bonus = (game.skor.bonus || 0) + b;
      game.ui.pesan(`MISI SELESAI: ${state.misi.teks}! (+${b} bonus)`, 5, 'baik');
      buatMisiBaru();
    }
  }

  function resetStateSesi(isEndless) {
    state.modeEndless = isEndless;
    state.gangguan = null;
    state.penerobosAktif = null;
    state.senterNyala = false;
    state.toaCooldown = 0;
    state.genset.nyala = false;
    state.genset.bbm = 100;
    state.genset.suhu = 25;
    aturSuaraGenset(window.UJI?.suara, false);
    state.lampuPos = true;
    state.kipasPos = false;
    state.kopiSisa = 3;
    state.fokus = 100;
    state.combo = 0;
    buatMisiBaru();
    if (eksSenter) eksSenter.style.display = 'none';
    if (eksPadam) eksPadam.style.display = 'none';
    if (eksPanelPos) eksPanelPos.classList.remove('buka');
    state.kaLewatSesi = 0;
    state.klbSesi = 0;
    state.penerobosSesi = 0;
    state.gangguanSesi = 0;
    state.countedIds.clear();
    state.countedMogok.clear();
    state.nextSpawnT = isEndless ? 110 : 999999;
    state.nextKlbT = isEndless ? 95 + Math.random() * 60 : 120 + Math.random() * 80;
    state.nextGangguanT = 70 + Math.random() * 65;
    state.nextPenerobosT = 45 + Math.random() * 50;
    state.nextCuacaT = 130 + Math.random() * 90;
  }

  // --- Tunggu sampai window.UJI siap ---
  const waitTimer = setInterval(() => {
    if (!window.UJI || !window.UJI.game || !window.UJI.A) return;
    clearInterval(waitTimer);
    initEkspansi(window.UJI);
  }, 150);

  function initEkspansi(UJI) {
    const game = UJI.game;
    const menuEl = document.querySelector('#menu');

    // 1. Terapkan fitur "Buka Semua Shift" jika aktif
    if (stats.bukaSemua) {
      UJI.A.buka = 99;
    }

    // 2. Patch game.mulai untuk mendukung Endless & Shift Padat + reset state
    const origMulai = game.mulai.bind(game);
    game.mulai = function (idx) {
      if (idx === 'endless') {
        const cfg = state.endlessConfig;
        const kaAwal = [];
        let curT = 75;
        for (let i = 0; i < 4; i++) {
          kaAwal.push(buatDataKA(curT, false).slice(0, 6));
          curT += intervalKA(cfg.frekuensiKA);
        }
        const cuacaAwal = cfg.cuaca === 'dinamis' ? (Math.random() < 0.5 ? 'cerah' : 'hujan') : cfg.cuaca;
        // Buat objek shift virtual
        this.bersih();
        const sObj = {
          nama: `Mode Tanpa Akhir (${cfg.frekuensiKA.toUpperCase()})`,
          ket: 'Dinas bebas tanpa batas waktu dengan kereta padat & kejadian acak.',
          jam: cfg.jam,
          cuaca: cuacaAwal,
          padat: cfg.padat,
          latih: false,
          endless: true,
          ka: kaAwal,
          mogok: []
        };
        this.S = sObj;
        this.i = 0;
        this.t = 0;
        this.jalan = true;
        this.akhir = null;
        this.skor = { dapat: 0, maks: 0, potong: 0, bonus: 0, catatan: [] };
        this.sirine = false;
        this.mulaiTutup = undefined;
        this.perintah = 'buka';
        this.tTutup = 0;
        this.telp = null;
        this.tunggu = 0;
        this.sabar = -1;
        this.tBuka = 0;
        this.aksi = [];
        this.dunia.tulisBuku((this.buku = []));
        this.R = sObj.ka.map(([n, r, i, a, o, s = 0], c) => ({
          id: `endless-${c}-${Date.now()}`,
          t: n,
          jenis: r,
          arah: i,
          no: a,
          nama: o,
          telat: s,
          jamTulis: formatJam(sObj.jam + ((n - s) * 6) / 3600),
          f: {},
          n: { telepon: 0, tutup: 0, buka: 0, sikap: 0, catat: 0 }
        }));
        this.mg = [];
        this.langit.atur(sObj.jam, sObj.cuaca);
        this.lalin.kosongkan();
        this.lalin.padat = sObj.padat;
        this.lalin.isiAwal();
        this.dunia.palang.forEach((e) => {
          e.sudut = 1.44;
          e.v = 0;
          e.vL = e.ay = e.vy = e.vh = 0;
        });
        this.dunia.tulisJadwal(this.R, sObj.jam);
        this.pemain.awal();
        this.bedug = false;
        this.langit.surya.shadow.needsUpdate = true;
        this.ui.pesan(`Mode Tanpa Akhir dimulai! Kereta pertama pukul ${this.R[0].jamTulis}.`, 6);
        resetStateSesi(true);
        state.nextSpawnT = curT;
        return;
      }

      if (idx === 'sibuk1jam') {
        // Shift Khusus: 1 Jam Penuh (600 detik) dengan 14 Kereta + Kejadian Acak!
        const kaPadat = [];
        let curT = 55;
        for (let i = 0; i < 14; i++) {
          const isCepat = i === 2 || i === 6 || i === 10 || i === 13;
          kaPadat.push(buatDataKA(curT, false, isCepat));
          curT += 36 + Math.random() * 14; // 14 kereta dalam ~600 detik (1 jam in-game)
        }
        this.bersih();
        const sObj = {
          nama: 'Shift Ekstrem - 14 Kereta / Jam',
          ket: '1 jam dinas super padat: 14 kereta, KLB mendadak, penerobos & gangguan.',
          jam: 16.5,
          cuaca: 'cerah',
          padat: 1.55,
          latih: false,
          sibuk1jam: true,
          ka: kaPadat,
          mogok: [[3, 'motor'], [7, 'mpv'], [11, 'truk']]
        };
        this.S = sObj;
        this.i = 0;
        this.t = 0;
        this.jalan = true;
        this.akhir = null;
        this.skor = { dapat: 0, maks: 0, potong: 0, bonus: 0, catatan: [] };
        this.sirine = false;
        this.mulaiTutup = undefined;
        this.perintah = 'buka';
        this.tTutup = 0;
        this.telp = null;
        this.tunggu = 0;
        this.sabar = -1;
        this.tBuka = 0;
        this.aksi = [];
        this.dunia.tulisBuku((this.buku = []));
        this.R = sObj.ka.map(([n, r, i, a, o, s = 0, klb = false, cepat = false], c) => ({
          id: `sibuk-${c}-${Date.now()}`,
          t: n,
          jenis: r,
          arah: i,
          no: a,
          nama: o,
          telat: s,
          klb,
          cepat,
          jamTulis: formatJam(sObj.jam + ((n - s) * 6) / 3600),
          f: {},
          n: { telepon: 0, tutup: 0, buka: 0, sikap: 0, catat: 0 }
        }));
        this.mg = sObj.mogok.map(([e, t]) => ({ r: this.R[e], j: t, st: 0 }));
        this.langit.atur(sObj.jam, sObj.cuaca);
        this.lalin.kosongkan();
        this.lalin.padat = sObj.padat;
        this.lalin.isiAwal();
        this.dunia.palang.forEach((e) => {
          e.sudut = 1.44;
          e.v = 0;
          e.vL = e.ay = e.vy = e.vh = 0;
        });
        this.dunia.tulisJadwal(this.R.slice(0, 10), sObj.jam);
        this.pemain.awal();
        this.bedug = false;
        this.langit.surya.shadow.needsUpdate = true;
        this.ui.pesan(`Shift Ekstrem 1 Jam: 14 kereta terjadwal + kejadian acak!`, 6);
        resetStateSesi(false);
        return;
      }

      origMulai(idx);
      resetStateSesi(false);
    };

    // 3. Patch game.selesai agar Endless tidak otomatis berhenti
    const origSelesai = game.selesai.bind(game);
    game.selesai = function () {
      if (state.modeEndless) return; // Endless hanya berhenti kalau pemain akhiri manual atau kecelakaan
      origSelesai();
    };

    // 4. Patch game.tekan untuk gangguan teknis palang/sirine
    const origTekan = game.tekan.bind(game);
    game.tekan = function (btn) {
      if (state.gangguan && state.gangguan.tipe === 'palang' && (btn === 'tutup' || btn === 'buka')) {
        this.ui.pesan('Motor palang sedang macet! Tekan R untuk reset panel listrik!', 4, 'buruk');
        this.suara.klik(0.4);
        return;
      }
      if (state.gangguan && state.gangguan.tipe === 'sirine' && btn === 'sirine') {
        state.gangguan = null;
        state.gangguanSesi++;
        stats.totalGangguanDiperbaiki++;
        simpanStats();
        this.skor.bonus = (this.skor.bonus || 0) + 3;
        this.ui.pesan('Sirine berhasil dinyalakan kembali! (+3 bonus)', 4, 'baik');
      }
      origTekan(btn);
    };

    // 5. Patch game.detak untuk menjalankan semua event acak, endless spawner, statistik, dan HUD
    const origDetak = game.detak.bind(game);
    game.detak = function (dt) {
      origDetak(dt);
      if (!this.jalan || !this.S) return;

      if (peluitCooldown > 0) peluitCooldown -= dt;
      if (state.toaCooldown > 0) state.toaCooldown -= dt;

      // Simulasi Genset Full (BBM, Suhu, & Pemulihan PLN)
      if (state.genset.nyala) {
        const beban = (state.lampuPos ? 0.55 : 0.35) + (state.kipasPos ? 0.15 : 0);
        state.genset.bbm = Math.max(0, state.genset.bbm - dt * beban);
        state.genset.suhu = Math.min(98, state.genset.suhu + dt * 0.45);
        if (state.genset.bbm <= 0) {
          state.genset.nyala = false;
          aturSuaraGenset(this.suara, false);
          this.ui.pesan('BBM GENSET HABIS! Tekan B untuk isi ulang bahan bakar!', 6, 'buruk');
          if (state.gangguan?.tipe === 'pln' && eksPadam) eksPadam.style.display = 'block';
        }
      } else {
        state.genset.suhu = Math.max(25, state.genset.suhu - dt * 1.2);
      }

      // Simulasi Fokus / Stamina PJL (turun pelan, kipas memperlambat)
      const turunFokus = (state.kipasPos ? 0.18 : 0.35) * dt;
      state.fokus = Math.max(10, state.fokus - turunFokus);

      // Update tampilan Misi Dinamis
      if (eksMisi && state.misi) {
        eksMisi.innerHTML = `<b>Misi Dinas (+${state.misi.bonus})</b>${state.misi.teks} (${state.misi.progres}/${state.misi.target})<br><small style="color:#aeb4b2">Combo: x${state.combo} · Fokus: ${Math.round(state.fokus)}% · Genset BBM: ${Math.round(state.genset.bbm)}%</small>`;
      }

      // Efek getaran kamera realistis saat kereta berat / cepat melintas tepat di depan pos
      let getar = 0;
      for (const r of this.R) {
        if (r.k && r.k.diJalan && r.k.v > 5) {
          const distRel = Math.abs(this.pemain.p.z - r.k.z);
          if (distRel < 16) {
            const faktor = (1 - distRel / 16) * (r.cepat ? 0.032 : r.jenis === 'barang' ? 0.022 : 0.012);
            getar = Math.max(getar, faktor);
          }
        }
      }
      if (getar > 0 && UJI.cam) {
        UJI.cam.position.x += (Math.random() - 0.5) * getar;
        UJI.cam.position.y += (Math.random() - 0.5) * getar;
      }

      // Hitung statistik kereta lewat, boost Kereta Super Cepat, KA VVIP, & mogok selesai
      for (const r of this.R) {
        if (r.cepat && r.k && !r.f.selesai) {
          if (!r.f.infoCepat && r.k.d < 1600) {
            r.f.infoCepat = true;
            this.radio(`AWAS JPL 352! ${r.no} ${r.nama.replace(' ⚡', '')} melintas langsung KECEPATAN TINGGI (~210 km/jam) dari arah ${r.arah > 0 ? 'barat' : 'timur'}! Tutup palang SEGERA!`);
            this.ui.pesan(`⚡ KERETA SUPER CEPAT: ${r.no} (~210 km/jam) dari ${r.arah > 0 ? 'Barat' : 'Timur'}!`, 7, 'buruk');
            this.suara.klakson(r.k, 2.2);
          }
          if (!r.k.rem && r.k.v < 60) {
            r.k.v = 60; // ~216 km/jam!
          }
        }
        if (r.f.lewat && !state.countedIds.has(r.id)) {
          state.countedIds.add(r.id);
          state.kaLewatSesi++;
          state.combo++;
          stats.totalKereta++;
          progresMisi(this, 'ka');
          if (r.cepat) progresMisi(this, 'cepat');
          if (state.combo >= 3) {
            this.skor.bonus = (this.skor.bonus || 0) + 2;
          }
          if (r.vvip) {
            stats.totalVVIP = (stats.totalVVIP || 0) + 1;
            this.skor.bonus = (this.skor.bonus || 0) + 10;
            this.ui.pesan('KA VVIP melintas aman! (+10 bonus pengamanan VVIP)', 5, 'baik');
          }
          if (state.modeEndless && state.kaLewatSesi > stats.rekorEndlessKereta) {
            stats.rekorEndlessKereta = state.kaLewatSesi;
          }
          simpanStats();
        }
      }
      for (const m of this.mg) {
        if (m.st === 3 && !state.countedMogok.has(m)) {
          state.countedMogok.add(m);
          stats.totalMogokSelesai++;
          simpanStats();
        }
      }

      // A. Spawner Kereta Mode Endless
      if (state.modeEndless) {
        const belumLewat = this.R.filter((r) => !r.f.lewat).length;
        if (belumLewat < 4 && this.t + 160 > state.nextSpawnT) {
          const isCepat = Math.random() < 0.25;
          tambahKeretaDinamis(this, Math.max(this.t + 88, state.nextSpawnT), false, isCepat);
          state.nextSpawnT = Math.max(this.t + 88, state.nextSpawnT) + intervalKA(state.endlessConfig.frekuensiKA);
        }

        // Cuaca dinamis
        if (state.endlessConfig.cuaca === 'dinamis' && this.t > state.nextCuacaT) {
          state.nextCuacaT = this.t + 140 + Math.random() * 120;
          const sedangHujan = this.langit.hujan > 0.2;
          const cuacaBaru = sedangHujan ? 'cerah' : 'hujan';
          this.langit.atur(this.jam, cuacaBaru);
          this.ui.pesan(cuacaBaru === 'hujan' ? 'Cuaca berubah: hujan mulai turun!' : 'Hujan mulai reda, cuaca kembali cerah.', 5);
        }
      }

      // B. Kejadian Acak: Kereta Luar Biasa (KLB) atau KA VVIP mendadak
      if (state.endlessConfig.eventAcak && this.t > state.nextKlbT) {
        state.nextKlbT = this.t + (state.modeEndless ? 110 + Math.random() * 90 : 170 + Math.random() * 90);
        const targetT = this.t + 82;
        const bentrok = this.R.some((r) => Math.abs(r.t - targetT) < 22);
        if (!bentrok) {
          const isVVIP = Math.random() < 0.25;
          tambahKeretaDinamis(this, targetT, true, false, isVVIP);
        }
      }

      // C. Kejadian Acak: Gangguan Teknis Pos (Sirine padam / Motor palang macet / Listrik PLN Padam)
      if (state.endlessConfig.eventAcak && !state.gangguan && this.t > state.nextGangguanT) {
        state.nextGangguanT = this.t + 95 + Math.random() * 85;
        const roll = Math.random();
        if (roll < 0.32) {
          state.gangguan = { tipe: 'pln', t: 0 };
          if (eksPadam) eksPadam.style.display = 'block';
          this.ui.pesan('LISTRIK PLN PADAM! Tekan R untuk menyalakan genset cadangan pos!', 7, 'buruk');
        } else if (this.sirine && roll < 0.68) {
          state.gangguan = { tipe: 'sirine', t: 0 };
          this.sirine = false;
          this.ui.pesan('GANGGUAN TEKNIS: Sirine mati mendadak! Tekan R untuk reset atau nyalakan lagi!', 7, 'buruk');
        } else {
          state.gangguan = { tipe: 'palang', t: 0 };
          this.ui.pesan('GANGGUAN TEKNIS: Motor palang macet! Tekan R di dekat pos untuk reset panel!', 7, 'buruk');
        }
      }

      if (state.gangguan) {
        state.gangguan.t += dt;
        // Auto-pulih jika terlalu lama (35 detik) agar tidak softlock
        if (state.gangguan.t > 35) {
          state.gangguan = null;
          if (eksPadam) eksPadam.style.display = 'none';
          this.ui.pesan('Sistem listrik pos pulih otomatis.', 4);
        }
      }

      // D. Kejadian Acak: Pengendara Nekat / Menerobos saat sirine menyala
      if (state.endlessConfig.eventAcak && !state.penerobosAktif && this.sirine && !this.tertutup && this.t > state.nextPenerobosT) {
        const kandidat = this.lalin.k.find((k) => !k.mogok && k.s > -28 && k.s < -9 && (k.j === 'motor' || k.j === 'mpv'));
        if (kandidat) {
          state.nextPenerobosT = this.t + 55 + Math.random() * 65;
          state.penerobosAktif = { k: kandidat, t: 0 };
          kandidat.v = Math.max(kandidat.v, 9.5);
          this.ui.pesan('WASPADA! Ada pengendara nekat menerobos! Tekan F untuk tiup peluit!', 5, 'buruk');
        }
      }

      if (state.penerobosAktif) {
        state.penerobosAktif.t += dt;
        const k = state.penerobosAktif.k;
        if (!this.lalin.k.includes(k) || k.s > 8 || state.penerobosAktif.t > 8) {
          state.penerobosAktif = null;
        }
      }

      // E. Update HUD Ekspansi
      updateHUD(this);
    };

    function updateHUD(g) {
      if (!eksHud) return;
      const palangStatus = state.gangguan?.tipe === 'palang'
        ? '<span class="eks-badge danger">PALANG MACET (R)</span>'
        : g.tertutup
          ? '<span class="eks-badge ok">PALANG TERTUTUP</span>'
          : g.perintah === 'tutup'
            ? '<span class="eks-badge warn">MENUTUP PALANG...</span>'
            : '<span class="eks-badge">PALANG TERBUKA</span>';

      const sirineStatus = state.gangguan?.tipe === 'sirine'
        ? '<span class="eks-badge danger">SIRINE MATI (R)</span>'
        : g.sirine
          ? '<span class="eks-badge warn">SIRINE AKTIF</span>'
          : '';

      const telpStatus = g.telp ? '<span class="eks-badge danger">TELEPON BERDERING (E)</span>' : '';
      const penerobosStatus = state.penerobosAktif ? '<span class="eks-badge danger">PENEROBOS! TIUP PELUIT (F)</span>' : '';
      const mogokAktif = g.mg.some((m) => m.st === 2) ? '<span class="eks-badge danger">KENDARAAN MOGOK DI REL!</span>' : '';
      const plnStatus = state.gangguan?.tipe === 'pln' && !state.genset.nyala ? '<span class="eks-badge danger">PLN PADAM! NYALAKAN GENSET (R)</span>' : '';
      const gensetStatus = state.genset.nyala
        ? `<span class="eks-badge ${state.genset.bbm < 20 ? 'danger' : 'ok'}">GENSET ON (${Math.round(state.genset.bbm)}% BBM)</span>`
        : '';
      const vvipAktif = g.R.some((r) => r.vvip && r.k && !r.f.lewat) ? '<span class="eks-badge danger">★ KA VVIP MELINTAS!</span>' : '';
      const cepatAktif = g.R.some((r) => r.cepat && r.k && !r.f.lewat) ? '<span class="eks-badge danger">⚡ KERETA SUPER CEPAT (~210 KM/JAM)</span>' : '';
      const kaCounter = `<span class="eks-badge">${hitungPangkat(stats)} · KA: ${state.kaLewatSesi}${state.modeEndless ? ' (Endless)' : ` / ${g.R.length}`}</span>`;

      eksHud.innerHTML = palangStatus + sirineStatus + plnStatus + gensetStatus + telpStatus + vvipAktif + cepatAktif + penerobosStatus + mogokAktif + kaCounter;
    }

    // --- Aksi Interaktif Semua Benda di Pos ---
    function aksiToggleGenset() {
      if (state.genset.nyala) {
        state.genset.nyala = false;
        aturSuaraGenset(UJI.suara, false);
        UJI.suara.klik(0.9);
        game.ui.pesan('Genset dimatikan.', 3);
        if (state.gangguan?.tipe === 'pln' && eksPadam) eksPadam.style.display = 'block';
        return;
      }
      if (state.genset.bbm <= 0) {
        game.ui.pesan('BBM Genset kosong! Tekan B untuk mengisi ulang bahan bakar dulu.', 4, 'buruk');
        return;
      }
      state.genset.nyala = true;
      aturSuaraGenset(UJI.suara, true);
      UJI.suara.klik(1.3);
      if (state.gangguan?.tipe === 'pln') {
        state.gangguan = null;
        if (eksPadam) eksPadam.style.display = 'none';
        state.gangguanSesi++;
        stats.totalGangguanDiperbaiki++;
        simpanStats();
        game.skor.bonus = (game.skor.bonus || 0) + 5;
        game.ui.pesan('Genset menyala! Listrik pos pulih (+5 bonus).', 4, 'baik');
      } else {
        game.ui.pesan(`Genset dinyalakan (BBM ${Math.round(state.genset.bbm)}%).`, 3, 'baik');
      }
    }

    function aksiIsiBBM() {
      if (state.genset.bbm >= 99) {
        game.ui.pesan('Tangki BBM genset sudah penuh (100%).', 2.5);
        return;
      }
      state.genset.bbm = 100;
      UJI.suara.klik(1.5);
      progresMisi(game, 'bbm');
      game.ui.pesan('BBM Genset berhasil diisi penuh (100%)!', 3.5, 'baik');
    }

    function aksiKopi() {
      if (state.kopiSisa <= 0) {
        game.ui.pesan('Kopi di meja sudah habis untuk shift ini.', 3);
        return;
      }
      state.kopiSisa--;
      state.fokus = 100;
      UJI.suara.klik(1.2);
      progresMisi(game, 'kopi');
      game.ui.pesan(`Menyeruput kopi panas! Fokus kembali 100% (sisa ${state.kopiSisa} cangkir).`, 4, 'baik');
    }

    function aksiLampuPos() {
      state.lampuPos = !state.lampuPos;
      UJI.suara.klik(1.0);
      game.ui.pesan(state.lampuPos ? 'Lampu dalam pos dinyalakan.' : 'Lampu dalam pos dimatikan (hemat BBM genset).', 3);
    }

    function aksiKipasPos() {
      state.kipasPos = !state.kipasPos;
      UJI.suara.klik(1.0);
      game.ui.pesan(state.kipasPos ? 'Kipas angin pos dinyalakan (fokus lebih awet).' : 'Kipas angin pos dimatikan.', 3);
    }

    function aksiGentaManual() {
      const pola = [[0, 1], [0.45, 1], [0.9, 1]];
      try {
        UJI.suara.genta(pola);
        UJI.dunia.pukulGenta(pola);
      } catch (_) {}
      game.ui.pesan('Genta pos dibunyikan secara manual.', 2.5);
    }

    function aksiCekPPKA() {
      const nextKA = game.R.find((r) => !r.f.lewat);
      if (!nextKA) {
        game.radio('Di sini PPKA. Jalur bersih, belum ada kereta berikutnya di petak jalan.');
      } else {
        const sisa = Math.max(0, Math.round(nextKA.t - game.t));
        const arah = nextKA.arah > 0 ? 'Barat' : 'Timur';
        const infoCepat = nextKA.cepat ? ' (KECEPATAN TINGGI!)' : nextKA.vvip ? ' (KA VVIP!)' : '';
        game.radio(`PPKA lapor: ${nextKA.no} ${nextKA.nama}${infoCepat} dari arah ${arah}, estimasi melintas dalam ${sisa} detik.`);
      }
    }

    function renderPanelPos() {
      eksPanelPos.innerHTML = `<div class="eks-pos-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h2 style="margin:0">Panel & Peralatan Pos JPL 352</h2>
          <button class="tipis" id="eks-tutup-pos">Tutup (I)</button>
        </div>
        <p class="kecil" style="margin-top:4px">Semua peralatan di pos dapat digunakan langsung dari sini atau lewat tombol cepat.</p>
        <div class="eks-stat-box" style="margin:10px 0">
          <small>Status Genset: <b style="color:${state.genset.nyala ? '#7ee787' : '#aeb4b2'}">${state.genset.nyala ? 'MENYALA' : 'MATI'}</b> · Suhu: ${Math.round(state.genset.suhu)}°C · BBM: ${Math.round(state.genset.bbm)}%</small>
          <div class="eks-bar"><i style="width:${state.genset.bbm}%;background:${state.genset.bbm < 20 ? '#c4231c' : '#f2b90c'}"></i></div>
        </div>
        <div class="eks-pos-grid">
          <button class="eks-pos-btn ${state.genset.nyala ? 'aktif' : ''}" data-pos="genset">⚡ Genset (R)<small>${state.genset.nyala ? 'Matikan mesin' : 'Nyalakan genset'}</small></button>
          <button class="eks-pos-btn" data-pos="bbm">⛽ Isi BBM (B)<small>Isi tangki ke 100%</small></button>
          <button class="eks-pos-btn ${state.lampuPos ? 'aktif' : ''}" data-pos="lampu">💡 Lampu Pos (K)<small>${state.lampuPos ? 'Menyala' : 'Mati'}</small></button>
          <button class="eks-pos-btn ${state.kipasPos ? 'aktif' : ''}" data-pos="kipas">🌀 Kipas Angin (V)<small>${state.kipasPos ? 'Menyala' : 'Mati'}</small></button>
          <button class="eks-pos-btn" data-pos="kopi">☕ Minum Kopi (C)<small>Sisa ${state.kopiSisa} · Fokus ${Math.round(state.fokus)}%</small></button>
          <button class="eks-pos-btn" data-pos="ppka">📻 Cek PPKA (X)<small>Tanya kereta berikutnya</small></button>
          <button class="eks-pos-btn" data-pos="genta">🔔 Genta Manual (H)<small>Tes bunyi genta pos</small></button>
          <button class="eks-pos-btn" data-pos="toa">📢 Pengeras TOA (G)<small>Imbauan jalan raya</small></button>
          <button class="eks-pos-btn" data-pos="peluit">📯 Tiup Peluit (F)<small>Hentikan penerobos</small></button>
          <button class="eks-pos-btn ${state.senterNyala ? 'aktif' : ''}" data-pos="senter">🔦 Senter Malam (L)<small>${state.senterNyala ? 'Menyala' : 'Mati'}</small></button>
        </div>
      </div>`;

      eksPanelPos.querySelector('#eks-tutup-pos').addEventListener('click', togglePanelPos);
      eksPanelPos.querySelectorAll('[data-pos]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const a = btn.dataset.pos;
          if (a === 'genset') aksiToggleGenset();
          else if (a === 'bbm') aksiIsiBBM();
          else if (a === 'lampu') aksiLampuPos();
          else if (a === 'kipas') aksiKipasPos();
          else if (a === 'kopi') aksiKopi();
          else if (a === 'ppka') aksiCekPPKA();
          else if (a === 'genta') aksiGentaManual();
          else if (a === 'toa') dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG' }));
          else if (a === 'peluit') dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }));
          else if (a === 'senter') dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyL' }));
          renderPanelPos();
        });
      });
    }

    function togglePanelPos() {
      const buka = !eksPanelPos.classList.contains('buka');
      if (buka) {
        document.exitPointerLock?.();
        renderPanelPos();
        eksPanelPos.classList.add('buka');
      } else {
        eksPanelPos.classList.remove('buka');
        try { UJI.r.domElement.requestPointerLock?.()?.catch?.(() => {}); } catch (_) {}
      }
    }

    // 6. Kontrol Keyboard Baru: I (Panel Pos), F (Peluit), G (TOA), L (Senter), R (Genset/Reset), B (BBM), C (Kopi), K (Lampu), V (Kipas), H (Genta), X (PPKA)
    addEventListener('keydown', (e) => {
      if (e.repeat || !game.jalan) return;

      if (e.code === 'KeyI') { togglePanelPos(); return; }
      if (e.code === 'KeyB') { aksiIsiBBM(); return; }
      if (e.code === 'KeyC') { aksiKopi(); return; }
      if (e.code === 'KeyK') { aksiLampuPos(); return; }
      if (e.code === 'KeyV') { aksiKipasPos(); return; }
      if (e.code === 'KeyH') { aksiGentaManual(); return; }
      if (e.code === 'KeyX') { aksiCekPPKA(); return; }

      // F: Peluit Peringatan
      if (e.code === 'KeyF' && peluitCooldown <= 0) {
        peluitCooldown = 0.85;
        bunyikanPeluit(UJI.suara);
        if (state.penerobosAktif) {
          const k = state.penerobosAktif.k;
          k.v = 0;
          state.penerobosAktif = null;
          state.penerobosSesi++;
          stats.totalPenerobosDicegah++;
          simpanStats();
          progresMisi(game, 'cegah');
          game.skor.bonus = (game.skor.bonus || 0) + 3;
          game.ui.pesan('Pengendara nekat berhenti mendengar peluit! (+3 bonus)', 4, 'baik');
        } else {
          game.ui.pesan('Peluit peringatan ditiup.', 2);
        }
      }

      // G: Pengeras Suara Pos (TOA)
      if (e.code === 'KeyG' && state.toaCooldown <= 0) {
        state.toaCooldown = 7;
        game.radio('PERHATIAN! Kereta api segera melintas. Harap seluruh pengendara berhenti di belakang palang pintu!', 0.95);
        for (const k of game.lalin.k) {
          if (!k.mogok && k.s > -32 && k.s < -6) k.v = Math.min(k.v, 2.5);
        }
        if (state.penerobosAktif) {
          state.penerobosAktif.k.v = 0;
          state.penerobosAktif = null;
          state.penerobosSesi++;
          stats.totalPenerobosDicegah++;
          simpanStats();
          progresMisi(game, 'cegah');
          game.skor.bonus = (game.skor.bonus || 0) + 3;
          game.ui.pesan('Pengumuman TOA berhasil menertibkan penerobos! (+3 bonus)', 4, 'baik');
        }
      }

      // L: Senter Dinas Malam
      if (e.code === 'KeyL') {
        state.senterNyala = !state.senterNyala;
        if (eksSenter) eksSenter.style.display = state.senterNyala ? 'block' : 'none';
        UJI.suara.klik(1.1);
        game.ui.pesan(state.senterNyala ? 'Senter dinas dinyalakan.' : 'Senter dinas dimatikan.', 2);
      }

      // R: Reset Panel Listrik / Nyalakan & Matikan Genset Full
      if (e.code === 'KeyR') {
        if (state.gangguan && state.gangguan.tipe !== 'pln') {
          const tipe = state.gangguan.tipe;
          state.gangguan = null;
          state.gangguanSesi++;
          stats.totalGangguanDiperbaiki++;
          simpanStats();
          UJI.suara.klik(1.3);
          if (tipe === 'sirine') game.sirine = true;
          game.skor.bonus = (game.skor.bonus || 0) + 4;
          game.ui.pesan(`Panel berhasil di-reset! Gangguan ${tipe} teratasi (+4 bonus).`, 4, 'baik');
        } else {
          aksiToggleGenset();
        }
      }
    });

    // 7. Helper untuk memulai mode khusus dari menu (pakai UJI.mulaiShift agar state internal uj='main' aktif penuh)
    async function mulaiModeKhusus(modeId) {
      await UJI.mulaiShift(modeId);
    }

    // 8. UI Modal untuk Mode Tanpa Akhir & Statistik Dinas
    function tampilkanModalEndless() {
      const cfg = state.endlessConfig;
      menuEl.className = '';
      menuEl.innerHTML = `<div class="kartu">
        <h2>Mode Tanpa Akhir (Endless)</h2>
        <p class="sub">Atur kondisi dinas bebasmu. Kereta akan terus datang tanpa henti beserta kejadian acak!</p>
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
            <option value="dinamis" ${cfg.cuaca === 'dinamis' ? 'selected' : ''}>Dinamis (Berubah-ubah)</option>
            <option value="cerah" ${cfg.cuaca === 'cerah' ? 'selected' : ''}>Cerah</option>
            <option value="hujan" ${cfg.cuaca === 'hujan' ? 'selected' : ''}>Hujan Deras & Petir</option>
          </select>
        </label>
        <label>Frekuensi Kereta (per Jam)
          <select id="eks-freq">
            <option value="normal" ${cfg.frekuensiKA === 'normal' ? 'selected' : ''}>Normal (6–8 KA/jam)</option>
            <option value="padat" ${cfg.frekuensiKA === 'padat' ? 'selected' : ''}>Padat (10–13 KA/jam)</option>
            <option value="ekstrem" ${cfg.frekuensiKA === 'ekstrem' ? 'selected' : ''}>Ekstrem (15–20 KA/jam!)</option>
          </select>
        </label>
        <label>Kepadatan Lalu Lintas
          <select id="eks-padat">
            <option value="0.9" ${cfg.padat === 0.9 ? 'selected' : ''}>Normal</option>
            <option value="1.35" ${cfg.padat === 1.35 ? 'selected' : ''}>Padat</option>
            <option value="1.75" ${cfg.padat === 1.75 ? 'selected' : ''}>Macet Parah</option>
          </select>
        </label>
        <label>Kejadian Acak (KLB, Penerobos, Gangguan)
          <input type="checkbox" id="eks-acak" ${cfg.eventAcak ? 'checked' : ''}>
        </label>
        <div class="brs">
          <button id="eks-mulai-endless">Mulai Dinas Endless</button>
          <button class="tipis" data-a="kembali">Kembali</button>
        </div>
      </div>`;

      menuEl.querySelector('#eks-mulai-endless').addEventListener('click', () => {
        cfg.jam = parseFloat(menuEl.querySelector('#eks-jam').value);
        cfg.cuaca = menuEl.querySelector('#eks-cuaca').value;
        cfg.frekuensiKA = menuEl.querySelector('#eks-freq').value;
        cfg.padat = parseFloat(menuEl.querySelector('#eks-padat').value);
        cfg.eventAcak = menuEl.querySelector('#eks-acak').checked;
        mulaiModeKhusus('endless');
      });
    }

    function tampilkanModalStatistik() {
      menuEl.className = '';
      menuEl.innerHTML = `<div class="kartu">
        <h2>Statistik Dinas JPL 352</h2>
        <p class="sub">Pangkat Saat Ini: <b style="color:#f2b90c">${hitungPangkat(stats)}</b></p>
        <div class="eks-panel-grid">
          <div class="eks-stat-box"><small>Total Kereta Diamankan</small><strong>${stats.totalKereta}</strong></div>
          <div class="eks-stat-box"><small>Rekor Endless (KA)</small><strong>${stats.rekorEndlessKereta}</strong></div>
          <div class="eks-stat-box"><small>KLB & KA VVIP</small><strong>${(stats.totalKLB || 0) + (stats.totalVVIP || 0)}</strong></div>
          <div class="eks-stat-box"><small>Penerobos Dicegah</small><strong>${stats.totalPenerobosDicegah}</strong></div>
          <div class="eks-stat-box"><small>Gangguan & Genset</small><strong>${stats.totalGangguanDiperbaiki}</strong></div>
          <div class="eks-stat-box"><small>Kendaraan Mogok Aman</small><strong>${stats.totalMogokSelesai}</strong></div>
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

    function tampilkanLaporanEndless() {
      game.jalan = false;
      UJI.suara.sirine(false);
      const skorAkhir = Math.max(0, 100 - (game.skor.potong || 0) + (game.skor.bonus || 0));
      if (skorAkhir > stats.rekorEndlessSkor) {
        stats.rekorEndlessSkor = skorAkhir;
        simpanStats();
      }
      menuEl.className = '';
      menuEl.innerHTML = `<div class="kartu">
        <p class="kecil">${game.S.nama} — Selesai</p>
        <div class="skor"><b>${skorAkhir}</b><span>Laporan Dinas</span></div>
        <table>
          <tr><td>Kereta Diamankan</td><td>${state.kaLewatSesi} KA</td></tr>
          <tr><td>KLB Mendadak</td><td>${state.klbSesi}</td></tr>
          <tr><td>Penerobos Dicegah</td><td>${state.penerobosSesi}</td></tr>
          <tr><td>Gangguan Diperbaiki</td><td>${state.gangguanSesi}</td></tr>
          <tr><td>Bonus Poin</td><td>+${game.skor.bonus || 0}</td></tr>
          <tr><td>Penalti</td><td>-${game.skor.potong || 0}</td></tr>
        </table>
        <div class="brs">
          <button id="eks-ulang-endless">Main Endless Lagi</button>
          <button class="tipis" data-a="menu">Menu Utama</button>
        </div>
      </div>`;
      menuEl.querySelector('#eks-ulang-endless').addEventListener('click', () => mulaiModeKhusus('endless'));
    }

    // 9. Observasi #menu untuk menyisipkan tombol-tombol baru di Menu Utama & Menu Jeda
    const injectMenuButtons = () => {
      if (menuEl.hidden) return;
      const kartu = menuEl.querySelector('.kartu');
      if (!kartu || kartu.dataset.eksInjected) return;

      // Menu Utama
      if (menuEl.classList.contains('utama')) {
        kartu.dataset.eksInjected = '1';
        const ol = kartu.querySelector('ol.shift');
        if (ol) {
          const liSibuk = document.createElement('li');
          liSibuk.innerHTML = `<button id="eks-btn-sibuk"><b>Shift Ekstrem - 14 Kereta / Jam</b><span>1 jam dinas super padat: 14 kereta, KLB mendadak, penerobos & gangguan.</span><i>★</i></button>`;
          ol.appendChild(liSibuk);
          liSibuk.querySelector('button').addEventListener('click', () => mulaiModeKhusus('sibuk1jam'));
        }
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

      // Menu Jeda saat Mode Endless
      const h2 = kartu.querySelector('h2');
      if (h2 && h2.textContent.trim() === 'Jeda' && state.modeEndless) {
        kartu.dataset.eksInjected = '1';
        const brs = kartu.querySelector('.brs');
        if (brs) {
          const btnAkhiri = document.createElement('button');
          btnAkhiri.className = 'eks-btn-danger';
          btnAkhiri.textContent = 'Akhiri Dinas & Laporan';
          btnAkhiri.addEventListener('click', tampilkanLaporanEndless);
          brs.appendChild(btnAkhiri);
        }
      }
    };

    const obs = new MutationObserver(injectMenuButtons);
    obs.observe(menuEl, { childList: true, subtree: true, attributes: true });
    injectMenuButtons();

    console.log('[JPL 352 Ekspansi] Modul fitur berhasil dimuat!');
  }
})();
