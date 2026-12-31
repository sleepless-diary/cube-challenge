/**
 * test/angle.test.js —— 角度难度（常规 / 混合 / 刁钻）的内核测试，零依赖
 *
 *   node test/angle.test.js
 *
 * 守四件事：
 *   ① 常规档必须和加这个功能之前逐位一致（老种子不能变题）；
 *   ② 刁钻档真的硬：400 个种子全落在 HARD_ANGLE 的 pitch / roll 范围里，且立方体合法；
 *   ③ 混合档确实是「约一半刁钻」，不是被过滤成了偶尔来一道；
 *   ④ 刁钻档的题，拿标准答案自己考自己仍然是满分（题变难了，评分口径没变）。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const START = '/* ==CORE-START== */', END = '/* ==CORE-END== */';
const a = html.indexOf(START), b = html.indexOf(END);
if (a < 0 || b < 0 || b <= a) {
  console.error('\n✗ 抽不到内核代码：==CORE-START== / ==CORE-END== 标记没了？');
  process.exit(1);
}
const sandbox = { console, Math, isFinite, isNaN, Infinity, NaN, parseFloat, parseInt };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(html.slice(a + START.length, b), sandbox);
const C = sandbox.CubeCore;

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  ✓ ' + name + (detail ? '  [' + detail + ']' : '')); }
  else {
    fail++;
    failures.push(name + (detail ? '（' + detail + '）' : ''));
    console.log('  ✗ ' + name + (detail ? '  [' + detail + ']' : ''));
  }
}
function group(t) { console.log('\n' + t); }
const W = 840, H = 590;

// ==================================================================
group('1) 档位、确定性与老种子兼容');
{
  ok('内核导出三档角度难度', !!C.ANGLE_LEVELS && C.ANGLE_LEVELS.std && C.ANGLE_LEVELS.mix && C.ANGLE_LEVELS.hard);
  const p0 = C.makeParams(20261214, W, H);
  const p1 = C.makeParams(20261214, W, H, { angle: 'std' });
  const same = JSON.stringify(p0) === JSON.stringify(p1);
  ok('常规档 = 不传 angle（同一个种子逐位同一题，含 edges）', same, 'angle=' + p0.angle + '/' + p1.angle);

  let det = true;
  [1, 7, 42, 20260918].forEach(function (s) {
    const x = C.makeParams(s, W, H, { angle: 'hard' });
    const y = C.makeParams(s, W, H, { angle: 'hard' });
    if (JSON.stringify(x) !== JSON.stringify(y)) det = false;
  });
  ok('刁钻档同种子两次出题完全一致', det);

  let mixDet = true;
  [2, 8, 99, 1234].forEach(function (s) {
    const x = C.makeParams(s, W, H, { angle: 'mix' });
    const y = C.makeParams(s, W, H, { angle: 'mix' });
    if (JSON.stringify(x) !== JSON.stringify(y)) mixDet = false;
  });
  ok('混合档同种子两次出题完全一致', mixDet);

  const bad = C.makeParams(42, W, H, { angle: '不是一档' });
  ok('不认识的档位回落到常规（不抛异常）', bad.angle === 'std');
}

// ==================================================================
group('2) 刁钻档：400 个种子都要真的难画');
{
  const loP = C.deg(C.HARD_ANGLE.pitchMin), hiP = C.deg(C.HARD_ANGLE.pitchMax);
  const loR = C.deg(C.HARD_ANGLE.rollMin), hiR = C.deg(C.HARD_ANGLE.rollMax);
  let bad = 0, notHard = 0, badGeom = 0, outOfRange = 0;
  let minP = 999, maxP = 0, minR = 999, maxR = 0, n = 0;
  [true, false].forEach(function (lock) {
    for (let s = 1; s <= 400; s++) {
      n++;
      const p = C.makeParams(s, W, H, { angle: 'hard', cubeLock: lock });
      const cube = C.buildCube(p, W, H);
      if (p.angle !== 'hard') notHard++;
      if (!cube) { bad++; continue; }
      if (cube.screen.length !== 8 || cube.edges.length !== 12 ||
          !cube.families.every(function (f) { return isFinite(f.vp.x) && isFinite(f.vp.y); })) badGeom++;
      const ap = Math.abs(C.deg(p.pitch)), ar = Math.abs(C.deg(p.roll));
      minP = Math.min(minP, ap); maxP = Math.max(maxP, ap);
      minR = Math.min(minR, ar); maxR = Math.max(maxR, ar);
      if (ap < loP - 1e-6 || ap > hiP + 1e-6 || ar < loR - 1e-6 || ar > hiR + 1e-6) outOfRange++;
    }
  });
  ok('800 题全部标成刁钻档', notHard === 0, '不硬 ' + notHard + ' 题');
  ok('800 题全部造得出合法立方体', bad === 0 && badGeom === 0, '坏题 ' + bad + ' / 坏几何 ' + badGeom);
  ok('俯仰全在 ' + loP.toFixed(0) + '–' + hiP.toFixed(0) + '° 内', outOfRange === 0,
    minP.toFixed(1) + '–' + maxP.toFixed(1) + '°');
  ok('倾斜全在 ' + loR.toFixed(0) + '–' + hiR.toFixed(0) + '° 内', minR >= loR - 1e-6 && maxR <= hiR + 1e-6,
    minR.toFixed(1) + '–' + maxR.toFixed(1) + '°');
  ok('确实有高俯仰 + 高倾斜的题（不是全都压在线边缘）', maxP > 60 && maxR > 50,
    'max pitch ' + maxP.toFixed(1) + ' / max roll ' + maxR.toFixed(1));
}

// ==================================================================
group('3) 混合档：约一半是刁钻，不是偶尔来一道');
{
  let h = 0, total = 1000;
  for (let s = 1; s <= total; s++) {
    if (C.makeParams(s, W, H, { angle: 'mix' }).angle === 'hard') h++;
  }
  ok('1000 个种子里刁钻题占 35%–55%', h / total >= 0.35 && h / total <= 0.55,
    (h / total * 100).toFixed(1) + '%（' + h + '/' + total + '）');
}

// ==================================================================
group('4) 难度变了，评分口径没变：刁钻题的标准答案仍然满分');
{
  const LEVELS = [
    ['weak', 9.0, 13.0, 0.90],
    ['mid', 4.2, 8.8, 0.80],
    ['strong', 2.5, 4.2, 0.80]
  ];
  let worst = 100, checked = 0, invalid = 0;
  LEVELS.forEach(function (L) {
    [true, false].forEach(function (lock) {
      for (let s = 1; s <= 80; s++) {
        const p = C.makeParams(s, W, H, {
          distRange: [L[1], L[2]], farMax: L[3], angle: 'hard', cubeLock: lock
        });
        const cube = C.buildCube(p, W, H);
        if (!cube) { invalid++; continue; }
        const segs = C.idealStrokes(cube).map(function (e) {
          return { x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2 };
        });
        const r = C.score(segs, cube, { depthFit: lock === false });
        checked++;
        if (r.total < worst) worst = r.total;
      }
    });
  });
  ok('三档透视 × 正方体/长方体 × 80 题都能出题', invalid === 0, '失败 ' + invalid + ' 题');
  ok('全部 ' + checked + ' 道刁钻题的标准答案都是满分', checked === 480 && worst >= 99.999,
    '最低 ' + worst.toFixed(2) + ' 分');
}

// ------------------------------------------------------------------ 汇总
console.log('\n' + '─'.repeat(56));
if (fail === 0) {
  console.log('全部通过：' + pass + ' 项 ✓');
  console.log('─'.repeat(56));
  process.exit(0);
} else {
  console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项 ✗');
  failures.forEach(function (f) { console.log('  · ' + f); });
  console.log('─'.repeat(56));
  process.exit(1);
}
