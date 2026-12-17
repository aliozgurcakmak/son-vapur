// GTA tarzı mini harita: sağ üstte, oyuncu ortada, harita kamera yönüyle döner.
// M tuşu veya düğmeyle büyük (kuzey yukarıda, dönmeyen) haritaya geçer.

const COL = {
  water: '#06141c', land: '#2a2a26', pier: '#5a4530', room: '#3a2f25', wall: '#c8b89a', block: '#151210',
  amber: '#C89B5E', moss: '#7fa69c', paper: '#E7DCC4', exit: '#7fd0b0', objective: '#f0c27e', rust: '#c46a5a'
};

export function drawMinimap(canvas, data, { big = false, scaleM = 9, time = 0 } = {}) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth, H = canvas.clientHeight;
  if (!W || !H) return;
  if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  if (!data) return;

  const cx = W / 2, cy = H / 2;
  // Ölçek: küçük haritada sabit (scaleM metre yarıçap), büyük haritada bütün yürünebilir alanı sığdır
  let s, ox, oz, rot;
  if (big) {
    const xs = data.walk.flatMap((w) => [w.minX, w.maxX]), zs = data.walk.flatMap((w) => [w.minZ, w.maxZ]);
    const minX = Math.min(...xs) - 3, maxX = Math.max(...xs) + 3, minZ = Math.min(...zs) - 3, maxZ = Math.max(...zs) + 3;
    s = Math.min((W - 40) / (maxX - minX), (H - 60) / (maxZ - minZ));
    ox = (minX + maxX) / 2; oz = (minZ + maxZ) / 2; rot = 0;
  } else {
    s = Math.min(W, H) / 2 / scaleM;
    ox = data.player.x; oz = data.player.z; rot = data.yaw; // kamera ileri = yukarı
  }

  g.save();
  if (!big) { g.beginPath(); g.arc(cx, cy, Math.min(W, H) / 2 - 2, 0, Math.PI * 2); g.clip(); }
  g.fillStyle = COL.water; g.fillRect(0, 0, W, H);
  // su dokusu çizgileri
  g.strokeStyle = 'rgba(120,160,170,.08)'; g.lineWidth = 1;
  for (let y = -H; y < H * 2; y += 7) { g.beginPath(); g.moveTo(0, y + Math.sin(time + y) * 2); g.lineTo(W, y + 10 + Math.sin(time + y) * 2); g.stroke(); }

  g.translate(cx, cy);
  g.rotate(rot);
  g.scale(s, s);
  g.translate(-ox, -oz);

  // yürünebilir alanlar
  for (const w of data.walk) {
    const isPier = (w.maxX - w.minX) < 3.2;
    g.fillStyle = isPier ? COL.pier : COL.land;
    g.fillRect(w.minX - 0.3, w.minZ - 0.3, w.maxX - w.minX + 0.6, w.maxZ - w.minZ + 0.6);
  }
  // odalar
  for (const r of data.rooms) {
    g.fillStyle = COL.room; g.fillRect(r.minX, r.minZ, r.maxX - r.minX, r.maxZ - r.minZ);
  }
  // engeller
  g.fillStyle = COL.block;
  for (const c of data.colliders) g.fillRect(c.x - c.w / 2, c.z - c.d / 2, c.w, c.d);
  // lamba ışığı (güvenli bölgeler)
  g.fillStyle = 'rgba(240,194,126,.22)';
  for (const z of data.safe || []) { g.beginPath(); g.arc(z.x, z.z, z.r, 0, Math.PI * 2); g.fill(); }
  // GPS rotası (GTA tarzı): oyuncudan göreve en kısa yol
  if (data.route && data.route.length > 1) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = (big ? 6 : 7) / s;
    g.beginPath(); data.route.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke();
    g.strokeStyle = '#f2c46a'; g.lineWidth = (big ? 3.5 : 4) / s;
    g.beginPath(); data.route.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke();
  }
  // duvar çizgileri
  g.strokeStyle = COL.wall; g.lineWidth = 0.18;
  for (const r of data.rooms) {
    g.beginPath();
    const d = r.door;
    // kuzey
    g.moveTo(r.minX, r.minZ); g.lineTo(r.maxX, r.minZ);
    g.moveTo(r.minX, r.minZ); g.lineTo(r.minX, r.maxZ);
    g.moveTo(r.maxX, r.minZ); g.lineTo(r.maxX, r.maxZ);
    if (d && d.side === 's') { g.moveTo(r.minX, r.maxZ); g.lineTo(d.from, r.maxZ); g.moveTo(d.to, r.maxZ); g.lineTo(r.maxX, r.maxZ); }
    else { g.moveTo(r.minX, r.maxZ); g.lineTo(r.maxX, r.maxZ); }
    g.stroke();
  }
  // vapur (iskele sahnelerinde)
  if (data.kind === 'pier' || data.kind === 'city') {
    g.fillStyle = '#d8d2c2'; g.beginPath();
    g.moveTo(-7.5, 13.4); g.lineTo(6, 13.4); g.quadraticCurveTo(8.5, 15.4, 6, 17.4); g.lineTo(-7.5, 17.4); g.closePath(); g.fill();
    g.fillStyle = '#8A443B'; g.fillRect(-2.6, 15, 0.8, 0.8);
  }
  g.restore();

  // Nesneler ve oyuncu ekran koordinatında (dönmesin diye)
  const toScreen = (x, z) => {
    const dx = (x - ox) * s, dz = (z - oz) * s;
    const c = Math.cos(rot), sn = Math.sin(rot);
    return [cx + dx * c - dz * sn, cy + dx * sn + dz * c];
  };
  const R = Math.min(W, H) / 2 - 10;
  const clampEdge = (p) => {
    if (big) return [p, false];
    const dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy);
    if (d <= R) return [p, false];
    return [[cx + dx / d * R, cy + dy / d * R], true];
  };

  for (const o of data.objects) {
    const isObj = o.id === data.objective;
    let [p, edge] = clampEdge(toScreen(o.x, o.z));
    if (edge && !isObj) continue;
    g.save();
    g.translate(p[0], p[1]);
    if (o.kind === 'exit') {
      g.fillStyle = COL.exit; g.strokeStyle = '#06141c'; g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, big ? 9 : 7, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#06141c'; g.font = `bold ${big ? 10 : 8}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('V', 0, 0.5);
    } else {
      const r = big ? 5 : 4;
      g.fillStyle = o.seen ? COL.moss : COL.amber; g.strokeStyle = '#06141c'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); g.fill(); g.stroke();
    }
    if (isObj) {
      const pulse = 1 + Math.sin(time * 4) * 0.2;
      g.strokeStyle = COL.objective; g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, (big ? 13 : 10) * pulse, 0, Math.PI * 2); g.stroke();
    }
    if (big) {
      g.fillStyle = COL.paper; g.font = '11px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(o.kind === 'exit' ? (o.label || 'Çıkış') : o.label, 12, 0);
    }
    g.restore();
  }

  // Silinmişler (kırmızı): yakındakiler küçük haritada, hepsi büyük haritada
  for (const e of data.enemies || []) {
    let [p, edge] = clampEdge(toScreen(e.x, e.z));
    if (edge && !e.chase) continue;
    const pulse = e.chase ? 1 + Math.sin(time * 10) * 0.25 : 1;
    g.fillStyle = e.chase ? '#ff4a32' : 'rgba(196,80,64,.75)'; g.strokeStyle = '#06141c'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(p[0], p[1], (big ? 6 : 5) * pulse, 0, Math.PI * 2); g.fill(); g.stroke();
  }

  // Oyuncu oku
  const [px, py] = toScreen(data.player.x, data.player.z);
  g.save();
  g.translate(px, py);
  // player.ry: 0 = +z yönüne bakıyor. Ekranda: dünya açısı + harita dönüşü
  const fwdX = Math.sin(data.player.ry), fwdZ = Math.cos(data.player.ry);
  const c = Math.cos(rot), sn = Math.sin(rot);
  const ang = Math.atan2(fwdX * sn + fwdZ * c, fwdX * c - fwdZ * sn);
  g.rotate(ang + Math.PI / 2);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#06141c'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.stroke(); g.fill();
  g.restore();

  // Çerçeve ve kuzey işareti
  if (!big) {
    g.strokeStyle = 'rgba(200,155,94,.85)'; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, Math.min(W, H) / 2 - 2, 0, Math.PI * 2); g.stroke();
    // Kuzey = -z
    const north = toScreenDir(0, -1, rot);
    const kx = cx + north[0] * (R + 2), ky = cy + north[1] * (R + 2);
    g.fillStyle = '#07131C'; g.beginPath(); g.arc(kx, ky, 8, 0, Math.PI * 2); g.fill();
    g.strokeStyle = COL.amber; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = COL.paper; g.font = 'bold 9px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('K', kx, ky + 0.5);
  } else {
    g.fillStyle = COL.paper; g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'left';
    g.fillText('▲ K (kuzey)', 12, 18);
  }
}

function toScreenDir(dx, dz, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [dx * c - dz * s, dx * s + dz * c];
}
