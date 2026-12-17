// 3D sahne yerleşimleri (metre). Metinler story.js'te; burada yalnızca konumlar ve yapı var.
// x: sağ, z: ileri(-) / geri(+), y: yukarı. objects[].id story.js'teki hotspot id'leriyle eşleşir.

export const MAPS = {
  iskele: {
    kind: 'city', fog: 0.04, rain: true,
    // Oyun şehrin içinden, iskeleye inen yağmurlu caddede başlar
    spawn: { x: 0, z: -40, yaw: Math.PI },
    walk: [{ minX: -1.3, maxX: 1.3, minZ: 1.5, maxZ: 11.8 }, { minX: -26, maxX: 26, minZ: -46, maxZ: 2 }],
    village: { seed: 7, ground: 0x23272a, city: true, bounds: { minX: -26, maxX: 26, minZ: -46, maxZ: 2 }, cross: [-20, -33],
      lamps: [[2.8, -14], [-2.8, -22], [2.8, -30], [-2.8, -38], [2.8, -44], [12, -19.4], [-12, -20.6], [16, -32.4], [-16, -33.6]],
      patrol: [[0, -20], [0, -33], [12, -20], [-12, -20], [18, -33], [-18, -33]],
      spawn: [[-22, -44], [22, -44], [-22, -10], [22, -10]] },
    props: [
      { t: 'ground', minX: -10, maxX: 10, minZ: -13, maxZ: 2, color: 0x23272a },
      { t: 'sign', x: 0, z: 1.2, text: 'ADALAR — SON SEFER', w: 4.4, ry: Math.PI },
      { t: 'booth', x: -5.5, z: -6.5 },
      { t: 'machine', x: 3.5, z: -2 },
      { t: 'payphone', x: 6.5, z: -1 },
      { t: 'bench', x: -6, z: 0.6, r: Math.PI },
      { t: 'note', x: -6, z: 0.35, y: 0.5 },
      { t: 'house', x: 6.5, z: -8.2, w: 4, d: 3, h: 4.6, color: 0x24201c, window: true },
      { t: 'house', x: -1.5, z: -11.5, w: 7, d: 2.5, h: 5.6, color: 0x1f1b18, window: true },
      { t: 'lampPost', x: -2.6, z: -1 }, { t: 'lampPost', x: 1.6, z: 6.5 }, { t: 'lampPost', x: 4.2, z: -5.2 }
    ],
    colliders: [{ x: -5.5, z: -6.5, w: 3.2, d: 2.2 }, { x: 3.5, z: -2, w: 0.8, d: 0.8 }, { x: 6.5, z: -1, w: 0.6, d: 0.6 },
      { x: -6, z: 0.6, w: 2.1, d: 0.6 }, { x: 6.5, z: -8.2, w: 4.1, d: 3.1 }, { x: -2.2, z: 1.2, w: 0.3, d: 0.3 }, { x: 2.2, z: 1.2, w: 0.3, d: 0.3 }],
    objects: {
      sign: { x: 0, z: 0.4, y: 1.2 }, machine: { x: 4.0, z: -2, y: 1.1 }, phone: { x: 6.5, z: -0.6, y: 1.3 },
      booth: { x: -5.5, z: -5.1, y: 1.4 }, note: { x: -6, z: 0.0, y: 0.55 }
    },
    watcher: { x: -8.4, z: -8.7 },
    exits: [{ id: 'exit', x: 0, z: 11.5, label: 'Vapura bin' }]
  },

  // v6: İstanbul vapuru gibi iki katlı vapur. Alt salon (kırk sandalye, büfe), orta merdiven,
  // üst salon (Bizans eşyaları vitrini, eski fotoğraflar, kaptan köşkü kapısı), açık kıç güverte.
  salon: {
    kind: 'ferry', decks: true, fog: 0.03, rain: true, ambient: 0.75,
    spawn: { x: -2.6, z: 8.75, yaw: 0 },
    walk: [
      { minX: -4.0, maxX: 4.0, minZ: -11.8, maxZ: 12.0, y: 0, lvl: 0 },
      { minX: -4.6, maxX: -4.0, minZ: 8.0, maxZ: 9.5, y: 0, lvl: 0 },
      { minX: -0.8, maxX: 0.8, minZ: -10, maxZ: -5, ramp: { z0: -5, y0: 0, z1: -10, y1: 2.9 }, lvl: 'both' },
      { minX: -4.0, maxX: -0.9, minZ: -11.8, maxZ: 12.0, y: 2.9, lvl: 1 },
      { minX: 0.9, maxX: 4.0, minZ: -11.8, maxZ: 12.0, y: 2.9, lvl: 1 },
      { minX: -0.9, maxX: 0.9, minZ: -11.8, maxZ: -10, y: 2.9, lvl: 1 },
      { minX: -0.9, maxX: 0.9, minZ: -5, maxZ: 12.0, y: 2.9, lvl: 1 }
    ],
    props: [
      { t: 'footprints', from: [-1.2, 7.5], to: [1.6, -9.6] }
    ],
    colliders: [],
    objects: {
      envelope: { x: 2.4, z: -10.45, y: 1.15 }, returnTicket: { x: -3.6, z: -10.7, y: 1.2 },
      chairs: { x: -1.95, z: 1.6, y: 0.8 }, phone: { x: -2.1, z: 4.3, y: 0.55 },
      captainDoor: { x: 2.6, z: -11.6, y: 4.3 }, relics: { x: -2.8, z: -8.9, y: 3.95 },
      photos: { x: -3.9, z: -10.9, y: 4.5 }, deck: { x: 0, z: 11.6, y: 3.9 }
    },
    exits: [{ id: 'exit', x: -4.3, z: 8.75, y: 0.6, label: 'İskele kapısı' }]
  },

  kinali: {
    kind: 'pier', fog: 0.045, rain: true, rainTint: 0xc08a7a,
    spawn: { x: 0, z: 9.5, rot: 0 },
    walk: [{ minX: -1.3, maxX: 1.3, minZ: 1.5, maxZ: 11.8 }, { minX: -24, maxX: 24, minZ: -34, maxZ: 2 }],
    props: [
      { t: 'ground', minX: -10, maxX: 10, minZ: -9, maxZ: 2, color: 0x2a1c16 },
      { t: 'booth', x: 0, z: -3.2 },
      { t: 'board', x: -3.2, z: -2.2 },
      { t: 'house', x: 4.5, z: -4.2, w: 3, d: 3, h: 3.2, color: 0x2b1f1a, window: true },
      { t: 'lampPost', x: -1.6, z: 6 }, { t: 'lampPost', x: 2.6, z: -0.6 },
     
      ,{ t: 'bench', x: -14, z: -13.3, r: 0 }, { t: 'note', x: -14, z: -13.350000000000001, y: 0.5 }
    ],
    colliders: [{ x: -14, z: -13.3, w: 2.1, d: 0.6 }, { x: 0, z: -3.2, w: 3.2, d: 2.2 }, { x: 4.5, z: -4.2, w: 3.1, d: 3.1 }, { x: -3.2, z: -2.2, w: 1.4, d: 0.3 }],
    objects: { note: { x: -14, z: -12.55, y: 0.55 },
      glass: { x: -0.6, z: -1.9, y: 1.5 }, bell: { x: 0.9, z: -1.9, y: 1.1 },
      timetable: { x: -3.2, z: -1.8, y: 1.5 }, curtain: { x: 4.5, z: -2.4, y: 1.7 }
    },
    scarePoint: { x: 4.5, z: -2.4, y: 1.3 },
    stalkers: 1,
    village: { seed: 41, ground: 0x2a1c16, bounds: { minX: -24, maxX: 24, minZ: -34, maxZ: 2 }, cross: [-16, -27],
      reserve: [...[], { minX: -16, maxX: -12, minZ: -14.8, maxZ: -11.5 }],
      lamps: [[2.8, -12.5], [-2.8, -21], [2.8, -30.5], [10, -18.6], [-10, -13.4], [19, -29.4], [-19, -24.6], [-20, -8], [20, -8]],
      patrol: [[0, -16], [0, -27], [12, -16], [-12, -16], [18, -27], [-18, -27], [0, -33], [8, -27], [-8, -27], [-21, -10], [21, -10], [14, -5], [-14, -5]],
      spawn: [[-21, -31], [21, -31], [0, -33], [-22, -16], [22, -16], [-21, -5], [21, -5]] },
    exits: [{ id: 'exit', x: 0, z: 11.5, label: 'Vapura dön' }]
  },

  burgaz: {
    kind: 'pier', fog: 0.05, rain: true,
    spawn: { x: 0, z: 9.5, rot: 0 },
    walk: [{ minX: -1.3, maxX: 1.3, minZ: 1.5, maxZ: 11.8 }, { minX: -24, maxX: 24, minZ: -34, maxZ: 2 }],
    props: [
      { t: 'ground', minX: -10, maxX: 10, minZ: -10, maxZ: 2, color: 0x1f2120 },
      { t: 'desk', x: 0, z: -4.6 },
      { t: 'cards', x: 0, z: -4.4 },
      { t: 'clock', x: -3.9, z: -4.5 },
      { t: 'windowPane', x: 3.95, z: -3, side: 'e' },
      { t: 'bench', x: 6.3, z: -3, r: Math.PI / 2, dent: true },
      { t: 'lampPost', x: 7.2, z: -1.4 },
      { t: 'lamp', x: 0, y: 2.0, z: -4.8, color: 0xf0c27e, power: 5, dist: 7 }
      ,{ t: 'bench', x: 16, z: -24.6, r: 0 }, { t: 'note', x: 16, z: -24.650000000000002, y: 0.5 }
    ],
    rooms: [{ minX: -4, maxX: 4, minZ: -7, maxZ: -1, h: 2.8, wall: 0x2e2419, floor: 0x2a1f15, outer: true,
      door: { side: 's', from: -0.8, to: 0.8 } }],
    colliders: [{ x: 16, z: -24.6, w: 2.1, d: 0.6 }, { x: 0, z: -4.6, w: 3.2, d: 1.1 }, { x: 6.3, z: -3, w: 0.6, d: 2 }],
    objects: { note: { x: 16, z: -23.85, y: 0.55 },
      cover: { x: -1.2, z: -3.8, y: 1.0 }, cards: { x: 0, z: -3.8, y: 1.0 }, drawer: { x: 1.2, z: -3.8, y: 0.6 },
      clock: { x: -3.4, z: -4.5, y: 2.0 }, window: { x: 3.4, z: -3, y: 1.6 }
    },
    stalkers: 1,
    village: { seed: 42, ground: 0x1f2120, bounds: { minX: -24, maxX: 24, minZ: -34, maxZ: 2 }, cross: [-16, -27],
      reserve: [...[], { minX: 14, maxX: 18, minZ: -26.1, maxZ: -22.8 }],
      lamps: [[2.8, -12.5], [-2.8, -21], [2.8, -30.5], [10, -18.6], [-10, -13.4], [19, -29.4], [-19, -24.6], [-20, -8], [20, -8]],
      patrol: [[0, -16], [0, -27], [12, -16], [-12, -16], [18, -27], [-18, -27], [0, -33], [8, -27], [-8, -27], [-21, -10], [21, -10], [14, -5], [-14, -5]],
      spawn: [[-21, -31], [21, -31], [0, -33], [-22, -16], [22, -16], [-21, -5], [21, -5]] },
    exits: [{ id: 'exit', x: 0, z: 11.5, label: 'Vapura dön' }]
  },

  heybeli: {
    kind: 'pier', fog: 0.045, rain: true,
    spawn: { x: 0, z: 9.5, rot: 0 },
    walk: [{ minX: -1.3, maxX: 1.3, minZ: 1.5, maxZ: 11.8 }, { minX: -24, maxX: 24, minZ: -34, maxZ: 2 }],
    props: [
      { t: 'ground', minX: -10, maxX: 10, minZ: -16, maxZ: 2, color: 0x1a201c },
      { t: 'pines', minX: -12, maxX: -1, minZ: -15, maxZ: -9.5 },
      { t: 'compass', x: 0, z: -4.6 },
      { t: 'paper', x: -3.95, z: -4, side: 'w' },
      { t: 'plate', x: 3.95, z: -5, side: 'e' },
      { t: 'bigWindow', z: -7.95, minX: -3.5, maxX: 3.5 },
     
      { t: 'lamp', x: 0, y: 2.2, z: -4.6, color: 0xC89B5E, power: 4, dist: 7 }
      ,{ t: 'bench', x: -17, z: -28.6, r: 0 }, { t: 'note', x: -17, z: -28.650000000000002, y: 0.5 }
    ],
    rooms: [{ minX: -4, maxX: 4, minZ: -8, maxZ: -1, h: 3, wall: 0x33261a, floor: 0x2b2016, outer: true,
      door: { side: 's', from: -0.8, to: 0.8 } }],
    colliders: [{ x: -17, z: -28.6, w: 2.1, d: 0.6 }, { x: 0, z: -4.6, w: 1.0, d: 1.0 }],
    objects: { note: { x: -17, z: -27.85, y: 0.55 },
      sketch: { x: -3.4, z: -4, y: 1.6 }, plate: { x: 3.4, z: -5, y: 1.5 },
      window: { x: 1.5, z: -7.3, y: 1.6 }, compass: { x: 0, z: -3.8, y: 1.2 }
    },
    scarePoint: { x: 1.5, z: -8.6, y: 1.5 },
    stalkers: 2,
    village: { seed: 43, ground: 0x1a201c, bounds: { minX: -24, maxX: 24, minZ: -34, maxZ: 2 }, cross: [-16, -27],
      reserve: [...[{ minX: -13, maxX: 0, minZ: -16, maxZ: -9 }], { minX: -19, maxX: -15, minZ: -30.1, maxZ: -26.8 }],
      lamps: [[2.8, -12.5], [-2.8, -21], [2.8, -30.5], [10, -18.6], [-10, -13.4], [19, -29.4], [-19, -24.6], [-20, -8], [20, -8]],
      patrol: [[0, -16], [0, -27], [12, -16], [-12, -16], [18, -27], [-18, -27], [0, -33], [8, -27], [-8, -27], [-21, -10], [21, -10], [14, -5], [-14, -5]],
      spawn: [[-21, -31], [21, -31], [0, -33], [-22, -16], [22, -16], [-21, -5], [21, -5]] },
    exits: [{ id: 'exit', x: 0, z: 11.5, label: 'Vapura dön' }]
  },

  buyuk: {
    kind: 'pier', fog: 0.05, rain: true,
    spawn: { x: 0, z: 9.5, rot: 0 },
    walk: [{ minX: -1.3, maxX: 1.3, minZ: 1.5, maxZ: 11.8 }, { minX: -24, maxX: 24, minZ: -34, maxZ: 2 }],
    props: [
      { t: 'ground', minX: -10, maxX: 10, minZ: -11, maxZ: 2, color: 0x201c18 },
      { t: 'longTable', x: 0, z: -5 },
      { t: 'ledger', x: 0, z: -4.9 }, { t: 'routeStrip', x: -1.4, z: -4.6 }, { t: 'deskPlate', x: 1.2, z: -4.6 },
      { t: 'chest', x: 3.6, z: -5.6 },
     
      { t: 'tags', minX: -4.5, maxX: 4.5, minZ: -8.5, maxZ: -1.5, count: 320 },
      { t: 'lamp', x: 0, y: 2.4, z: -5, color: 0xC89B5E, power: 5, dist: 8 }
      ,{ t: 'bench', x: 12, z: -18.9, r: 0 }, { t: 'note', x: 12, z: -18.95, y: 0.5 }
    ],
    rooms: [{ minX: -5, maxX: 5, minZ: -9, maxZ: -1, h: 3.4, wall: 0x2a231b, floor: 0x241a12, outer: true,
      door: { side: 's', from: -0.9, to: 0.9 } }],
    colliders: [{ x: 12, z: -18.9, w: 2.1, d: 0.6 }, { x: 0, z: -5, w: 4.2, d: 1.3 }, { x: 3.6, z: -5.6, w: 1.3, d: 0.9 }],
    objects: { note: { x: 12, z: -18.15, y: 0.55 },
      plate: { x: 1.2, z: -4.1, y: 1.0 }, route: { x: -1.4, z: -4.1, y: 1.0 }, ledgerBook: { x: 0, z: -4.1, y: 1.0 },
      tags: { x: -3.5, z: -7, y: 2.2 }, chest: { x: 3.6, z: -4.8, y: 0.8 }
    },
    scarePoint: { x: 0, z: -6.6, y: 0 },
    stalkers: 2,
    village: { seed: 44, ground: 0x201c18, bounds: { minX: -24, maxX: 24, minZ: -34, maxZ: 2 }, cross: [-16, -27],
      reserve: [...[], { minX: 10, maxX: 14, minZ: -20.4, maxZ: -17.099999999999998 }],
      lamps: [[2.8, -12.5], [-2.8, -21], [2.8, -30.5], [10, -18.6], [-10, -13.4], [19, -29.4], [-19, -24.6], [-20, -8], [20, -8]],
      patrol: [[0, -16], [0, -27], [12, -16], [-12, -16], [18, -27], [-18, -27], [0, -33], [8, -27], [-8, -27], [-21, -10], [21, -10], [14, -5], [-14, -5]],
      spawn: [[-21, -31], [21, -31], [0, -33], [-22, -16], [22, -16], [-21, -5], [21, -5]] },
    exits: [{ id: 'exit', x: 0, z: 11.5, label: 'Vapura dön' }]
  },

  // Büyükada, Aya Yorgi yokuşu (gerçek bir yer; buradaki her şeyin yerleşimi ve efsane kurmacadır)
  final: {
    kind: 'hill', fog: 0.05, rain: true,
    spawn: { x: 0, z: 8, rot: 0 },
    slope: { fromZ: 6, toZ: -38, rise: 9 },
    walk: [{ minX: -2.1, maxX: 2.1, minZ: -40, maxZ: 10 }, { minX: -9, maxX: 9, minZ: -57, maxZ: -38 }],
    props: [
      { t: 'hill' },
      { t: 'slotTable', x: 0, z: -44 },
      { t: 'church', x: 0, z: -53 }
    ],
    colliders: [{ x: 0, z: -44, w: 2.0, d: 0.9 }, { x: 0, z: -53.5, w: 9, d: 6 }],
    objects: { sign: { x: 0, z: -50, y: 10.6 }, table: { x: 0, z: -43, y: 10 } },
    lamps: [[2.4, 2], [-2.4, -4], [2.4, -10], [-2.4, -16], [2.4, -22], [-2.4, -28], [2.4, -34], [-2.4, -39], [-6, -45], [6, -45]],
    patrol: [[0, -4], [0, -14], [0, -24], [0, -33], [-5, -42], [5, -42]],
    spawnPts: [[0, -34], [-6, -55], [6, -55], [0, -20]],
    stalkers: 1,
    exits: []
  }
};

// v5: adalar büyük, serbest dolaşılabilir köyler. Ana cadde güneye uzar, dört ara sokak,
// lambalar kavşaklarda; köyün uzak köşesinde sisli bir mezarlık.
const BIG = { minX: -36, maxX: 36, minZ: -56, maxZ: 2 };
['kinali', 'burgaz', 'heybeli', 'buyuk'].forEach((id, n) => {
  const m = MAPS[id], v = m.village;
  const side = n % 2 ? 1 : -1;
  v.bounds = { ...BIG };
  m.walk = m.walk.map((w) => (w.minX <= -20 ? { ...BIG } : w));
  v.cross = [-16, -27, -38, -49];
  const gy = { x: side * 25, z: -45 };
  v.graveyard = gy;
  v.reserve = [...(v.reserve || []), { minX: gy.x - 8, maxX: gy.x + 8, minZ: gy.z - 6.5, maxZ: gy.z + 6.5 }];
  v.lamps = [...v.lamps, [2.8, -41], [-2.8, -51], [14, -38.6], [-14, -38.6], [27, -26.4], [-27, -27.6], [30, -15.4], [-30, -16.6], [-side * 22, -49.4], [side * 12, -48.6], [side * 25, -37.6]];
  v.patrol = [...v.patrol, [0, -38], [0, -49], [16, -38], [-16, -38], [30, -38], [-30, -38], [side * 16, -49], [-side * 28, -49], [31, -27], [-31, -27], [32, -16], [-32, -16], [gy.x, gy.z + 5]];
  v.spawn = [...v.spawn, [33, -53], [-33, -53], [0, -54], [33, -40], [-33, -40], [gy.x, gy.z]];
  m.stalkers = (m.stalkers || 1) + 1;
});
// Büyükada: ana caddenin güney ucundan Aya Yorgi yokuşu başlar
MAPS.buyuk.exits = [...(MAPS.buyuk.exits || []), { id: 'hill', x: 0, z: -54.5, label: 'Aya Yorgi yokuşu' }];
