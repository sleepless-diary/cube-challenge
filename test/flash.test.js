'use strict';
/**
 * test/flash.test.js —— 零依赖
 *
 *   node test/flash.test.js
 *
 * ★ 这条测试守的是「闪现模式」（用户 2026-09-21 加的需求）：
 *   「快速闪一个立方体，然后我根据第一印象画出来，位置随意，以我画的位置为准」。
 *
 * 于是对齐必须吸收**平移 + 缩放 + 旋转**这三样「记不住」的动作 ——
 *   它们不该被算成「透视画错了」；剩下的差异才是真本事（消失点往哪收、远面缩多少、角点接没接上）。
 *
 * 实测的手抖/整幅平移在 score() 层面早就有覆盖（perfect.test.js），这里专门盯对齐本身：
 *   ① 把标准答案整体挪走 / 放大 / 转个角度，flashFit 必须把 s、θ 原样还原，分数仍是满分；
 *   ② 乱画的点不许被「对齐」成满分（对不齐就得承认对不齐）；
 *   ③ 远面画大（不是任何一个长方体能画出来的）必须扣分；
 *   ④ 长方体模式下纵深随意 —— 深盒子照样满分，锁成正方体才扣。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// ------------------------------------------------------------ 抽内核
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const START = '/* ==CORE-START== */', END = '/* ==CORE-END== */';
const a = html.indexOf(START), b = html.indexOf(END);
if (a < 0 || b < 0) {
  console.error('\n✗ 抽不到内核代码：index.html 里的 ==CORE-START== / ==CORE-END== 标记没了？\n');
  process.exit(1);
}
const sandbox = { console, Math, isFinite, isNaN, Infinity, NaN, parseFloat, parseInt };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(html.slice(a + START.length, b), sandbox);
const C = sandbox.CubeCore;

// ------------------------------------------------------------ 迷你断言器
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name + (extra ? '  [' + extra + ']' : '')); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  [' + extra + ']' : '')); }
}

const W = 840, H = 590;
const LEVELS = [['weak', 9.0, 13.0, 0.90], ['mid', 4.2, 8.8, 0.80], ['strong', 2.5, 4.2, 0.80]];

function mk(seed, L, lock) {
  const p = C.makeParams(seed, W, H, { distRange: [L[1], L[2]], farMax: L[3], cubeLock: !!lock });
  return p ? C.buildCube(p, W, H) : null;
}
function ident(p) { return { x: p.x, y: p.y }; }
// 用 cube.edges 重建这题的理想作答（12 条棱），顶点坐标可以随便改 —— 用来造「画歪/画大」的样本
function strokesOf(cube, map) {
  return cube.edges.map(function (e) {
    const A = map(cube.screen[e.i]), B = map(cube.screen[e.j]);
    return { x1: A.x, y1: A.y, x2: B.x, y2: B.y };
  });
}
// 相似变换：绕 (ox,oy) 转 th、放大 s、再平移 (dx,dy)
function simFun(ox, oy, s, th, dx, dy) {
  const c = Math.cos(th), sn = Math.sin(th);
  return function (p) {
    const ax = p.x - ox, ay = p.y - oy;
    return { x: ox + dx + s * (ax * c - ay * sn), y: oy + dy + s * (ax * sn + ay * c) };
  };
}
function endsOf(segs) {
  const pts = [];
  for (let i = 0; i < segs.length; i++) {
    pts.push({ x: segs[i].x1, y: segs[i].y1 });
    pts.push({ x: segs[i].x2, y: segs[i].y2 });
  }
  return pts;
}
function anglediff(x, y) {          // 弧度差（绕圈取最小）
  let d = (x - y) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d);
}
function mapped(cube, k) {          // 绕图形中心把**远面**那 4 个角放大 k 倍（合法透视画不出来的样子）
  const far = {};
  cube.farFace.idx.forEach(function (i) { far[i] = 1; });
  return function (p, idx) {
    if (!far[idx]) return { x: p.x, y: p.y };
    return { x: cube.cx + k * (p.x - cube.cx), y: cube.cy + k * (p.y - cube.cy) };
  };
}
function strokesWithMap(cube, fn) {
  return cube.edges.map(function (e) {
    const A = fn(cube.screen[e.i], e.i), B = fn(cube.screen[e.j], e.j);
    return { x1: A.x, y1: A.y, x2: B.x, y2: B.y };
  });
}

console.log('\n— ① 平移 / 放大 / 转角度：位置随意，对齐必须吸收掉');
// 直接给「绕 (ox,oy) 转 th、放大 s、再平移 (dx,dy)」的参数 ——
//   期望值就是 s/th 本身，别再从函数返回值里反算（转 15° 时 |cos15°| 会被误当成尺度误差）。
const MOVES = [
  { name: '整幅挪到右下角 +210,+160', s: 1, th: 0, dx: 210, dy: 160 },
  { name: '放大 1.7 倍', s: 1.7, th: 0, dx: 0, dy: 0 },
  { name: '转 15°', s: 1, th: 15 * Math.PI / 180, dx: 0, dy: 0 },
  { name: '挪出画布外面 -600,+420', s: 1, th: 0, dx: -600, dy: 420 },
  { name: '缩小 0.55 倍 + 转 -22° + 挪 +120,-90', s: 0.55, th: -22 * Math.PI / 180, dx: 120, dy: -90 }
];
const N1 = 90;
LEVELS.forEach(function (L) {
  [true, false].forEach(function (lock) {
    let checked = 0, worstTotal = 100, worstFar = 100, worstSeed = 0;
    let badFit = 0, maxSerr = 0, maxTerr = 0, maxRms = 0;
    for (let seed = 1; seed <= N1; seed++) {
      const cube = mk(seed, L, lock);
      if (!cube) continue;
      checked++;
      const cx0 = cube.cx, cy0 = cube.cy;
      MOVES.forEach(function (mv) {
        const fn = simFun(cx0, cy0, mv.s, mv.th, mv.dx, mv.dy);
        const segs = strokesWithMap(cube, function (p) { return fn(p); });
        const fit = C.flashFit(cube, endsOf(segs));
        if (!fit.ok) { badFit++; return; }
        maxSerr = Math.max(maxSerr, Math.abs(fit.s - mv.s));
        maxTerr = Math.max(maxTerr, anglediff(fit.th, mv.th));
        maxRms = Math.max(maxRms, fit.rms);
        const r = C.scoreFlash(segs, cube, { depthFit: lock === false });
        if (r.total < worstTotal) { worstTotal = r.total; worstSeed = seed; }
        if (r.farFace < worstFar) worstFar = r.farFace;
      });
    }
    ok(`${L[0]} / ${lock ? '锁定正方体' : '允许长方体'}：${checked} 题 × ${MOVES.length} 种挪法 —— 全部对齐成功且满分`,
      badFit === 0 && worstTotal >= 99.5 && worstFar >= 99.5 && checked > N1 * 0.5,
      `对不齐 ${badFit} 次 · 最差 total=${worstTotal.toFixed(2)} far=${worstFar.toFixed(2)} (seed ${worstSeed}) · 尺度误差 ${maxSerr.toFixed(4)} · 角度误差 ${(maxTerr * 180 / Math.PI).toFixed(4)}° · 残差 ${maxRms.toFixed(3)}px`);
  });
});

console.log('\n— ② 乱画的点不许被「对齐」成满分');
(function () {
  let rng = 12345;
  function rand() { rng = (rng * 1103515245 + 12345) & 0x7fffffff; return rng / 0x7fffffff; }
  let claimed = 0, checked = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const cube = mk(seed, LEVELS[1], false);
    if (!cube) continue;
    checked++;
    const segs = [];
    for (let i = 0; i < 12; i++) {
      segs.push({ x1: 100 + rand() * 600, y1: 80 + rand() * 420, x2: 100 + rand() * 600, y2: 80 + rand() * 420 });
    }
    const fit = C.flashFit(cube, endsOf(segs));
    // 「对齐上了」必须意味着残差真的很小；乱点凑巧凑出小残差的概率应当为 0
    if (fit.ok && fit.rel < 0.10) claimed++;
  }
  ok(`${checked} 组随机乱线里没有一组被当成「对齐好的立方体」`, claimed === 0, `误判 ${claimed} 组`);
})();

console.log('\n— ③ 远面画大 / 角点散开：分数必须掉下来');
(function () {
  let worst = 100, worstFar = 100, seedAt = 0;
  let n = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const cube = mk(seed, LEVELS[2], false);
    if (!cube) continue;
    n++;
    const segs = strokesWithMap(cube, mapped(cube, 1.8));      // 远面比近面还大 1.8 倍
    const r = C.scoreFlash(segs, cube, {});
    if (r.total < worst) { worst = r.total; seedAt = seed; }
    worstFar = Math.min(worstFar, r.farFace);
  }
  ok(`${n} 道「远面放大 1.8 倍」最高分远超不过 95`, worst < 95, `最高 ${worst.toFixed(1)}（farFace 最高 ${worstFar.toFixed(1)}，seed ${seedAt}）`);
})();

console.log('\n— ④ 长方体模式下纵深随意；锁成正方体才扣');
(function () {
  let n = 0, minFree = 100, maxLocked = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const cube = mk(seed, LEVELS[2], false);
    if (!cube) continue;
    // 画一个明显更深的盒子（纵深 2.2 倍）——「深入画多长」在长方体模式下不该扣分
    const deep = C.depthCube(cube, 2.2);
    if (!deep) continue;
    n++;
    const segs = strokesWithMap(deep, ident);
    const rf = C.scoreFlash(segs, cube, { depthFit: true });
    const rl = C.scoreFlash(segs, cube, {});
    minFree = Math.min(minFree, rf.total);
    maxLocked = Math.max(maxLocked, rl.total);
  }
  ok(`${n} 道「纵深画成 2.2 倍」在长方体模式下全是满分`, minFree >= 99.5, `最差 ${minFree.toFixed(2)}`);
  ok(`${n} 道同样的作答在「锁定正方体」下会被扣分`, maxLocked < 95, `最高 ${maxLocked.toFixed(2)}`);
})();

console.log('\n— ⑤ simCube：答案叠加的整体变换要跟笔迹严丝合缝');
(function () {
  const cube = mk(7, LEVELS[1], false);
  let maxd = 0;
  const s1 = C.simCube(cube, { ok: true, cs: { x: 0, y: 0 }, cd: { x: 0, y: 0 }, m0: 1, m1: 0 });
  for (let i = 0; i < 8; i++) {
    maxd = Math.max(maxd, Math.abs(s1.screen[i].x - cube.screen[i].x), Math.abs(s1.screen[i].y - cube.screen[i].y));
  }
  ok('恒等变换下 8 个顶点一个像素都不动', maxd < 1e-9, `最大偏差 ${maxd}`);

  const c2 = C.simCube(cube, { ok: true, cs: { x: 0, y: 0 }, cd: { x: 10, y: -5 }, m0: 0, m1: 2 });   // s=2, 转 90°
  const ratio = c2.nearFace.area / cube.nearFace.area;
  ok('放大 2 倍 ⇒ 近面面积 ×4', Math.abs(ratio - 4) < 1e-9, `比值 ${ratio.toFixed(6)}`);

  const far2 = C.simCube(cube, { ok: true, cs: { x: 0, y: 0 }, cd: { x: 0, y: 0 }, m0: 1, m1: 0 });
  let same = true;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(far2.families[i].vp.x - cube.families[i].vp.x) > 1e-9) same = false;
  }
  ok('消失点也跟着一起搬（否则答案的构造线会指错地方）', same);
})();

console.log('\n' + (fail ? '✗ ' : '✓ ') + pass + ' 通过 / ' + fail + ' 失败\n');
process.exit(fail ? 1 : 0);
