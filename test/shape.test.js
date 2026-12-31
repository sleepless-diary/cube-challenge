'use strict';
/**
 * test/shape.test.js —— 零依赖
 *
 *   node test/shape.test.js
 *
 * 这条测试守的是新需求：「给的那个面」不只会是正方形，可以是任意长宽比的矩形。
 *
 * 注意兼容性：几何核心默认还是旧版路径；只有显式传 faceRect:true 才走新采样。
 * 旧日志没有这个字段，log-report.js 继续用旧路径重建，不被新题型影响。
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
function group(t) { console.log('\n' + t); }

const W = 840, H = 590;
const MAX_ASPECT = 2.5;

// 给定近面（实际 cube.depthFamily 决定它是哪一条轴）的长宽比
function nearAspect(p, cube) {
  const near = cube.depthFamily;
  const oth = [0, 1, 2].filter(function (i) { return i !== near; });
  const x = p.edges[oth[0]], y = p.edges[oth[1]];
  return { aspect: Math.max(x, y) / Math.min(x, y), near: near, oth: oth, x: x, y: y };
}
function closeArray(a, b, eps) {
  if (!a || !b || a.length !== 3 || b.length !== 3) return false;
  for (let i = 0; i < 3; i++) if (!(Math.abs(a[i] - b[i]) <= (eps || 1e-6))) return false;
  return true;
}
function endsOf(segs) {
  const pts = [];
  for (let i = 0; i < segs.length; i++) {
    pts.push({ x: segs[i].x1, y: segs[i].y1 });
    pts.push({ x: segs[i].x2, y: segs[i].y2 });
  }
  return pts;
}

// ==================================================================
group('1) 旧路径不能被新题型改掉（旧日志可重建）');
{
  // 2026-12-15 改形状前抓下来的旧值。旧日志的 seed 必须还能复原出同样的棱长。
  const old42 = C.makeParams(42, W, H, { cubeLock: false, angle: 'std' }).edges;
  const old2026 = C.makeParams(20261215, W, H, { cubeLock: false, angle: 'std' }).edges;
  ok('不传 faceRect 时，seed 42 仍出旧版三条棱',
    closeArray(old42, [1, 0.945767, 0.771225], 5e-6), JSON.stringify(old42.map(function (v) { return +v.toFixed(6); })));
  ok('不传 faceRect 时，seed 20261215 仍出旧版三条棱',
    closeArray(old2026, [0.974718, 0.949408, 1], 5e-6), JSON.stringify(old2026.map(function (v) { return +v.toFixed(6); })));

  let same = true;
  [1, 7, 42, 20260918].forEach(function (s) {
    const p0 = C.makeParams(s, W, H, { cubeLock: false });
    const p1 = C.makeParams(s, W, H, { cubeLock: false, faceRect: false });
    if (JSON.stringify(p0) !== JSON.stringify(p1)) same = false;
  });
  ok('faceRect:false 与完全不传逐位一致', same);
}

// ==================================================================
group('2) faceRect:true —— 近面是能到 1:2.5 的任意矩形');
{
  let checked = 0, minA = 99, maxA = 0, over2 = 0;
  const longAxis = {};
  for (let seed = 1; seed <= 800; seed++) {
    const p = C.makeParams(seed, W, H, { cubeLock: false, faceRect: true, angle: 'std' });
    const cube = C.buildCube(p, W, H);
    if (!cube) continue;
    checked++;
    const na = nearAspect(p, cube);
    minA = Math.min(minA, na.aspect);
    maxA = Math.max(maxA, na.aspect);
    if (na.aspect > 2) over2++;
    const ax = p.edges[na.oth[0]] > p.edges[na.oth[1]] ? na.oth[0] : na.oth[1];
    longAxis[ax] = (longAxis[ax] || 0) + 1;
  }
  ok('800 道新题全部合法，近面长宽比落在 1:1 ~ 1:2.5',
    checked === 800 && minA >= 1 - 1e-6 && maxA <= MAX_ASPECT + 1e-6,
    'checked=' + checked + ' range=' + minA.toFixed(3) + '~' + maxA.toFixed(3));
  ok('近面确实能长成明显长方形（>2:1），横竖方向都会出现',
    maxA > 2.2 && over2 > 50 && Object.keys(longAxis).length >= 2,
    'max=' + maxA.toFixed(3) + ' >2:1=' + over2 + ' 长边轴=' + JSON.stringify(longAxis));

  let det = true;
  [1, 7, 42, 20261215].forEach(function (s) {
    const x = C.makeParams(s, W, H, { cubeLock: false, faceRect: true });
    const y = C.makeParams(s, W, H, { cubeLock: false, faceRect: true });
    if (JSON.stringify(x) !== JSON.stringify(y)) det = false;
  });
  ok('新题型同一 seed 两次出题完全一致', det);

  let locked = true;
  for (let s = 1; s <= 80; s++) {
    const p = C.makeParams(s, W, H, { cubeLock: true, faceRect: true });
    if (p.edges) locked = false;
  }
  ok('锁定为正方体时 faceRect 不生效（仍然不带 edges）', locked);
}

// ==================================================================
group('3) 新近面的标准答案与闪现对齐仍需满分');
{
  const LEVELS = [['weak', 9, 13, 0.9], ['mid', 4.2, 8.8, 0.8], ['strong', 2.5, 4.2, 0.8]];
  const N = 1000;
  LEVELS.forEach(function (L) {
    let checked = 0, bad = 0, worst = 100;
    for (let seed = 1; seed <= N; seed++) {
      const p = C.makeParams(seed, W, H, {
        distRange: [L[1], L[2]], farMax: L[3],
        cubeLock: false, faceRect: true, angle: 'mix'
      });
      const cube = C.buildCube(p, W, H);
      if (!cube) continue;
      checked++;
      const r = C.score(C.idealStrokes(cube), cube, {});
      if (r.total < 99.5) bad++;
      worst = Math.min(worst, r.total);
    }
    ok(L[0] + '：' + checked + ' 道新近面标准答案全部满分',
      checked === N && bad === 0, bad ? (bad + ' 道不满分') : ('最差 ' + worst.toFixed(2) + ' 分'));
  });

  let fchecked = 0, fbad = 0, fworst = 100, ffit = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const p = C.makeParams(seed, W, H, { cubeLock: false, faceRect: true, angle: 'mix' });
    const cube = C.buildCube(p, W, H);
    if (!cube) continue;
    fchecked++;
    const segs = cube.edges.map(function (e) {
      const A = cube.screen[e.i], B = cube.screen[e.j];
      return { x1: A.x + 210, y1: A.y + 160, x2: B.x + 210, y2: B.y + 160 };
    });
    const fit = C.flashFit(cube, endsOf(segs));
    if (!fit.ok) { ffit++; continue; }
    const r = C.scoreFlash(segs, cube, { depthFit: true });
    if (r.total < 99.5) fbad++;
    fworst = Math.min(fworst, r.total);
  }
  ok('新近面挪到一边后闪现对齐仍全部满分', fchecked === 120 && ffit === 0 && fbad === 0,
    '对不齐 ' + ffit + ' 次 · 不满分 ' + fbad + ' 次 · 最差 ' + fworst.toFixed(2));
}

console.log('\n────────────────────────────────────────────────────────');
if (fail) {
  console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项 ✗');
  process.exitCode = 1;
} else {
  console.log('全部通过：' + pass + ' 项 ✓');
}
