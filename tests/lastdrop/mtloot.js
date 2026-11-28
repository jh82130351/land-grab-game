// lastdrop-10b 산지 전리품 — 수 · 1km²당 · 무작위 착지 200곳 가장 가까운 총 · 나 첫 총 줍기 · 봇 첫 총 확보 · 프레임 시간
// python3 run.py 9461 "$U?seed=1001" mtloot.js '{"map":"mountain","part":"gen"}'    // 수 · 착지 200곳 · 나(착지 30곳)
// python3 run.py 9461 "$U?seed=1001" mtloot.js '{"map":"mountain","part":"bots"}'   // 봇 15기 실제 낙하 → 첫 총 (자기장 그대로, 그리기 끔)
(async()=>{ window.__err = []; addEventListener('error', e => __err.push(String(e.message)));
  window.requestAnimationFrame = () => 0;
  const t0 = performance.now(); boot(__A.map); const genMs = Math.round(performance.now() - t0);
  if (MAP_ID !== __A.map) return '맵 키가 틀렸다: ' + __A.map + ' → ' + MAP_ID;
  const r1 = (v) => Math.round(v * 10) / 10, q = (a, f) => { const s = a.slice().sort((x, y) => x - y); return s.length ? r1(s[Math.min(s.length - 1, Math.floor(s.length * f))]) : null; };
  const avg = (a) => a.length ? r1(a.reduce((x, y) => x + y, 0) / a.length) : null;
  const km2 = (HALF * 2 / 1000) ** 2, guns = loots.filter(l => l.kind === LOOT.GUN);
  const nearGun = (x, z) => { let d = 1e9; for (const l of guns) if (!l.taken) d = Math.min(d, Math.hypot(l.x - x, l.z - z)); return d; };
  const landPt = (i) => { for (let t = 0; t < 50; t++){ const k = i * 50 + t, x = (rh(k, 1, 4242) * 2 - 1) * HALF * 0.85, z = (rh(k, 2, 4242) * 2 - 1) * HALF * 0.85;
    if (heightAt(x, z) > (hasWater() ? MAP.water + 0.5 : -3) && !nearHouse(x, z, 0.5)) return [x, z]; } return null; };
  const kitOn = typeof MT_KIT !== 'undefined' && MT_KIT;
  if (__A.part === 'kit'){                       // 나 — 낙하산으로 땅에 닿는 프레임에 시작 장비 (산지만)
    const p = me(); p.drop = 'chute'; p.x = 0; p.z = 0; p.y = landFloor(0, 0, 999) + 0.05; p.vy = -FALL.chuteV;
    const r = fallStep(p, 1/60, 0, 0, null);
    return { 맵:MAP_ID, 결과:r, 핫바:p.hot.map(h => h && h.t === 'gun' ? GUNS[h.g.gi].k + ' 장전' + h.g.ld : null), '9mm':p.bag['9mm'], 든총:heldDef(p) ? heldDef(p).k : null };
  }
  if (__A.part === 'gen'){
    const pts = []; for (let i = 0; pts.length < 200; i++){ const p = landPt(i); if (p) pts.push(p); }
    const d = pts.map(([x, z]) => nearGun(x, z));
    // 나 — 착지 30곳에서 가장 가까운(직선) 총으로 길찾기로 뛰어가 줍는다. 시작 장비 권총은 빼고 "주운 총"만
    const p = me(), dt = 1/60; playing = true; p.alive = true; p.hp = 1e9;
    for (const b of ents) if (b.bot){ b.alive = false; b.drop = 'plane'; }
    const meT = [], meFail = [];
    for (let i = 0; i < 30; i++){
      const [x, z] = pts[i * 6];
      p.x = x; p.z = z; p.y = heightAt(x, z); p.vy = 0; p.onGround = true; p.swim = false; p.st = 0; p.drop = 'ground';
      p.hot = [null, null, null, null, null]; p.gb = []; p.sel = 0; p.mpath = null;
      let best = -1, bd = 1e9; loots.forEach((l, j) => { if (l.kind === LOOT.GUN && !l.taken){ const dd = Math.hypot(l.x - x, l.z - z); if (dd < bd){ bd = dd; best = j; } } });
      const l = loots[best]; let t = 0, got = false;
      keys.KeyW = true; keys.ShiftLeft = true; botDt = dt;
      for (; t < 120; t += dt){
        if (Math.hypot(l.x - p.x, l.z - p.z) < 1.5 && Math.abs(l.y - 0.2 - p.y) < 1.3){ got = takeLootBy(p, best) === null; break; }
        const m = nav(p, 'mpath', l.x, l.z, Math.max(heightAt(l.x, l.z), l.y - 0.35));
        yawO.rotation.y = Math.atan2(-m.mx, -m.mz); movePlayer(dt);
      }
      keys.KeyW = false; keys.ShiftLeft = false;
      if (got){ meT.push(t); l.taken = false; showLoot(best); } else meFail.push({ 거리:Math.round(bd), 초:r1(t), 시작:[Math.round(x), Math.round(z)], 총:[r1(l.x), r1(l.y), r1(l.z)], 총땅높이:r1(heightAt(l.x, l.z)), 층:l.fl, 건물안:!!houseAt(l.x, l.z, l.y), 멈춘곳:[r1(p.x), r1(p.y), r1(p.z)], 남은m:r1(Math.hypot(l.x - p.x, l.z - p.z)), 수영:p.swim });
    }
    const kinds = {}; for (const l of loots) kinds[l.kind] = (kinds[l.kind] || 0) + 1;
    return { 맵:MAP_ID, 만드는시간ms:genMs, 시작장비:kitOn, 전리품:loots.length, '1km2당':r1(loots.length / km2), 총:guns.length, '총/km2':r1(guns.length / km2),
      종류별:Object.fromEntries(Object.entries(kinds).map(([k, n]) => [Object.keys(LOOT)[k], n])),
      건물:houses.length, 보충:typeof LOOT_STAT !== 'undefined' ? LOOT_STAT : null, 배치:{ 외딴집:MT_STAT.lone, 빈땅외딴집:MT_STAT.emptyLone, 그중헛간:MT_STAT.emptyBarns },
      착지200곳_가장가까운총m:{ 중간값:q(d, 0.5), 하위10:q(d, 0.9), 최대:q(d, 1) },
      나_첫총줍기초:{ 곳:meT.length, 평균:avg(meT), 중간값:q(meT, 0.5), 하위10:q(meT, 0.9), 실패:meFail }, err:__err };
  }
  // ── 봇 15기 — 실제로 비행기에서 뛰어 내려 첫 총을 주울 때까지 (나는 구석에 숨긴다)
  playing = true;
  if (__A.norender !== 0) renderer.render = () => {};
  const p = me(), FPS = 30; p.drop = 'ground'; p.x = HALF * 0.97; p.z = HALF * 0.97; p.y = heightAt(p.x, p.z);
  const cs = canSee; canSee = (a, b) => b === p ? false : cs(a, b);
  const oh = hurt; hurt = function(e, ...a){ return e === p ? false : oh.call(this, e, ...a); };
  const ot = takeItem; takeItem = function(e, it, ...a){ const r = ot.call(this, e, it, ...a); if (e.bot && r === null && it.kind === LOOT.GUN && e.gunAt === undefined) e.gunAt = elapsed; return r; };
  const bots = ents.filter(e => e.bot);
  let T = performance.now(), simT = 0, errs = 0, lt = 0, lmax = 0, nf = 0, liveAt = null;
  while (simT < (__A.cap || 400)){
    T += 1000 / FPS; simT += 1 / FPS;
    const f0 = performance.now();
    try { frame(T); } catch (e) { if (errs++ < 3) console.error(String(e.stack || e).slice(0, 300)); }
    const ft = performance.now() - f0; lt += ft; nf++; if (ft > lmax) lmax = ft;
    if (liveAt === null && matchState === 'live') liveAt = simT;
    if (bots.every(b => b.gunAt !== undefined || !b.alive)) break;
  }
  const w = bots.filter(b => b.landAt !== undefined && b.gunAt !== undefined).map(b => b.gunAt - b.landAt);
  return { 맵:MAP_ID, 시작장비:kitOn, 잰시간초:Math.round(simT), 전원착지초:liveAt && Math.round(liveAt),
    봇첫총초:{ 주운봇:w.length + '/' + bots.length, 평균:avg(w), 중간값:q(w, 0.5), 하위10:q(w, 0.9), 최대:q(w, 1) },
    시작장비받은봇:bots.filter(b => b.kitT !== undefined).length, 첫총전에죽음:bots.filter(b => b.gunAt === undefined && !b.alive).length, 못주움:bots.filter(b => b.gunAt === undefined && b.alive).length,
    프레임로직ms:{ 평균:Math.round(lt / nf * 100) / 100, 최대:r1(lmax) }, 오류:errs, err:__err };
})()
