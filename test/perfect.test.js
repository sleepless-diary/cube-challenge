'use strict';
/**
 * test/perfect.test.js —— 零依赖
 *
 *   node test/perfect.test.js
 *
 * ★ 这条测试守的是一个**真被人踩到的坑**：
 *   把标准答案自己的 12 条棱交给 score()，必然应该是满分。可旧代码在透视最强的档位
 *   偶尔只给 75~86 分 —— 用户画对了却被扣分。
 *
 * 根因（已修）：找「纵深棱」用的是绝对阈值 ——
 *   「端点离近面角点 < CTOL(34px) 就算在近面上」。
 *   透视强时（strong 档 dist≈2.5）投影出的纵深棱本身可能只有几十像素，
 *   远面角点于是也落进近面角点的 34px 圈里 ⇒ 那条纵深棱被判成「两端都在近面」而丢掉
 *   ⇒ depthCount 从 4 掉到 3，远面分被乘 3/4；同时 back 少一个点、远面四边形面积也错。
 *   实测 strong 档 20000 道里 113 道（0.56%）中招。
 *
 * 修法：改成「近面角点集 vs 远面角点集，谁近算谁」—— 尺度无关，深纵深浅纵深都成立。
 *
 * 这里的断言就是那句大实话：**标准答案必须满分**，三个档位、每个档位上万道题都不许有例外。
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
// 档位跟界面 PERSP_LEVELS 保持一致（弱/中/强），再乘上 cubeLock 的两种取值。
// cubeLock 必须两种都测：允许长方体（界面默认）时会摇三条棱长，走的是另一条代码路径。
const LEVELS = [['weak', 9.0, 13.0, 0.90], ['mid', 4.2, 8.8, 0.80], ['strong', 2.5, 4.2, 0.80]];
const N = 6000;

console.log('\n— 标准答案必须满分（这才是「画对了就该 100」的硬保证）');

LEVELS.forEach(function (L) {
  const label = L[0];
  const lo = L[1], hi = L[2], farMax = L[3];
  [true, false].forEach(function (lock) {
    let checked = 0, worst = 100, worstSeed = 0, bad = 0;
    let worstFar = 100, worstDepth = 0;
    for (let seed = 1; seed <= N; seed++) {
      const p = C.makeParams(seed, W, H, { distRange: [lo, hi], farMax: farMax, cubeLock: lock });
      const cube = C.buildCube(p, W, H);
      if (!cube) continue;
      checked++;
      const r = C.score(C.idealStrokes(cube), cube, {});
      if (r.total < worst) { worst = r.total; worstSeed = seed; }
      if (r.farFace < worstFar) { worstFar = r.farFace; worstDepth = r.depthCount; }
      if (r.total < 99.5) bad++;
    }
    ok(`${label} / ${lock ? '锁定正方体' : '允许长方体'}：${checked} 道标准答案全部满分`,
      bad === 0 && checked > N * 0.5,
      bad ? `${bad} 道不满分！最差 seed=${worstSeed} total=${worst.toFixed(1)} far=${worstFar.toFixed(1)} depthCount=${worstDepth}`
          : `最差 ${worst.toFixed(2)} 分`);
  });
});

// 纵深棱的识别必须是「尺度无关」的：把同一个立方体整体缩小一半，
// 标准答案的 farFace 分不该变（旧代码用绝对 34px 阈值时会变差）。
console.log('\n— 纵深棱识别与尺度无关（同一个立方体缩小后分数不变）');
(function () {
  let diffs = 0, worst = 0, n = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const p = C.makeParams(seed, W, H, { distRange: [2.5, 4.2], farMax: 0.80, cubeLock: true });
    const big = C.buildCube(p, W, H);
    if (!big) continue;
    // 造一个「只有一半大」的画布：参数一样 ⇒ 同一个立方体，只是投影尺度变小
    const small = C.buildCube(p, W / 2, H / 2);
    if (!small) continue;
    const rb = C.score(C.idealStrokes(big), big, {}).farFace;
    const rs = C.score(C.idealStrokes(small), small, {}).farFace;
    n++;
    const d = Math.abs(rb - rs);
    if (d > 0.5) diffs++;
    if (d > worst) worst = d;
  }
  ok(`${n} 组大小画布的 farFace 分一致`, diffs === 0, `最大差 ${worst.toFixed(3)} 分`);
})();

// 纵深棱的「配对」还得抗平移：把一幅满分作答整体挪走 30px（= 一点没贴住给定的面），
// 远面分必须照样满分 —— 掉下来的只能是「角点闭合」，评语才会点名「没贴住给定的面」。
// 旧毛病（2026-09-19）：透视强时某个给定远角离一个**近面**顶点比离它自己的真实远端点
// 还近（实测 26.7px vs 30px），纯「最近优先」的配对会把这一对角整个对调 ⇒
// 纵深棱数错（4→5）、back 里混进近面点 ⇒ 远面分被冤枉 ⇒ 评语跑去怪「远面」。
// 实测改前 1500 题里 5.4%~13% 中招，改后 0/3000。
console.log('\n— 纵深棱配对抗平移（整幅挪 30px 也不许冤枉「远面」）');
LEVELS.forEach(function (L) {
  [true, false].forEach(function (lock) {
    let n = 0, badFar = 0, badWorst = 0, worstFar = 100;
    for (let seed = 1; seed <= 1500; seed++) {
      const p = C.makeParams(seed, W, H, { distRange: [L[1], L[2]], farMax: L[3], cubeLock: lock });
      const cube = C.buildCube(p, W, H);
      if (!cube) continue;
      n++;
      const segs = C.idealStrokes(cube).map(s => ({
        x1: s.x1 + 30, y1: s.y1, x2: s.x2 + 30, y2: s.y2
      }));
      const r = C.score(segs, cube, {});
      if (r.farFace < 99.9) badFar++;
      if (r.worst !== 'closure') badWorst++;
      worstFar = Math.min(worstFar, r.farFace);
    }
    ok(`${L[0]} / ${lock ? '锁定正方体' : '允许长方体'}：${n} 道平移 30px 的满分作答仍拿满远面分、且点名「闭合」`,
      badFar === 0 && badWorst === 0 && n > 700,
      (badFar || badWorst)
        ? `远面被冤枉 ${badFar} 道、没点名闭合 ${badWorst} 道（最低远面 ${worstFar.toFixed(1)}）`
        : `最低远面 ${worstFar.toFixed(1)} 分`);
  });
});

// 长方体模式（界面「不限 · 可以画成长方体」）下，纵深画多长是用户自己的判断 ——
// 题面那一版纵深只是「参考」。所以打分要按「你的笔迹最像哪个长方体」来判：
// 把题面立方体按 t 倍纵深重画一遍（近面一个像素不动）交给 score({depthFit:true})，
// 远面分必须照样满分，而且反推出来的 t 要跟画的一致。
console.log('\n— 长方体模式纵深最优匹配：纵深画成 t 倍也必须满分（不能因为「跟题面不一样」扣分）');
const TS = [0.5, 0.8, 1.0, 1.5, 2.5];
LEVELS.forEach(function (L) {
  let n = 0, badFar = 0, badT = 0, missFit = 0, worstFar = 100, worstT = 0;
  for (let seed = 1; seed <= 130; seed++) {
    const p = C.makeParams(seed, W, H, { distRange: [L[1], L[2]], farMax: L[3], cubeLock: false });
    const cube = C.buildCube(p, W, H);
    if (!cube) continue;
    TS.forEach(function (t) {
      const c2 = C.depthCube(cube, t);
      if (!c2) return;
      n++;
      const r = C.score(C.idealStrokes(c2), cube, { depthFit: true });
      const rel = r.depthT ? Math.abs(r.depthT - t) / t : 1;
      if (r.farFace < 99) badFar++;
      if (!r.depthT) missFit++;
      else if (rel > 0.02) badT++;
      worstFar = Math.min(worstFar, r.farFace);
      worstT = Math.max(worstT, rel);
    });
  }
  ok(`${L[0]} / 允许长方体：${n} 道「纵深画成别的长度」的满分作答仍拿满远面分`,
    badFar === 0 && n > 400,
    (badFar ? `远面被冤枉 ${badFar} 道` : `最低远面 ${worstFar.toFixed(1)} 分`) +
    `；反推纵深偏差 >2% 的 ${badT} 道、没反推出来的 ${missFit} 道（最大偏差 ${(worstT * 100).toFixed(1)}%）`);
});

// 同一个「纵深最优匹配」还得对整幅平移/缩放/旋转免疫：用户把整个盒子挪 40px、
// 放大 8%、转 8°，反推出来的纵深不该变，远面分也不该掉。
console.log('\n— 长方体模式纵深最优匹配：整幅平移/缩放/旋转不许污染纵深与远面分');
(function () {
  let n = 0, badFar = 0, badT = 0, worstFar = 100;
  const L = LEVELS[2];
  for (let seed = 1; seed <= 60; seed++) {
    const p = C.makeParams(seed, W, H, { distRange: [L[1], L[2]], farMax: L[3], cubeLock: false });
    const cube = C.buildCube(p, W, H);
    if (!cube) continue;
    const base = C.idealStrokes(C.depthCube(cube, 1.6));
    const th = 8 * Math.PI / 180, cx = W / 2, cy = H / 2;
    const variants = [
      base.map(s => ({ x1: s.x1 + 40, y1: s.y1 - 25, x2: s.x2 + 40, y2: s.y2 - 25 })),
      base.map(s => ({
        x1: cx + (s.x1 - cx) * 1.08, y1: cy + (s.y1 - cy) * 1.08,
        x2: cx + (s.x2 - cx) * 1.08, y2: cy + (s.y2 - cy) * 1.08
      })),
      base.map(s => {
        const f = (x, y) => ({
          x: cx + (x - cx) * Math.cos(th) - (y - cy) * Math.sin(th),
          y: cy + (x - cx) * Math.sin(th) + (y - cy) * Math.cos(th)
        });
        const A = f(s.x1, s.y1), B = f(s.x2, s.y2);
        return { x1: A.x, y1: A.y, x2: B.x, y2: B.y };
      })
    ];
    variants.forEach(function (segs) {
      n++;
      const r = C.score(segs, cube, { depthFit: true });
      if (r.farFace < 99.9) badFar++;
      if (!r.depthT || Math.abs(r.depthT - 1.6) / 1.6 > 0.02) badT++;
      worstFar = Math.min(worstFar, r.farFace);
    });
  }
  ok(`${n} 道「纵深 1.6 倍 + 整幅平移/放大/旋转」仍拿满远面分且纵深不变`,
    badFar === 0 && badT === 0 && n > 150,
    `最低远面 ${worstFar.toFixed(1)}；远面被冤枉 ${badFar} 道、纵深跑偏 ${badT} 道`);
})();

// 反过来：远面本身画错（比如四条纵深棱缩得不一样多、远面没缩小反而放大）必须照样扣分 ——
// 「纵深自由」不等于「远面随便画」。
console.log('\n— 长方体模式也不放过「远面本身画错」：远面放大 1.8 倍必须扣分');
LEVELS.forEach(function (L) {
  let n = 0, worst = 100, maxFar = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const p = C.makeParams(seed, W, H, { distRange: [L[1], L[2]], farMax: L[3], cubeLock: false });
    const cube = C.buildCube(p, W, H);
    if (!cube) continue;
    const farSet = new Set(cube.farFace.idx);
    const fc = C.centroid(cube.farFace.quad);
    const segs = C.idealStrokes(cube).map(function (s, i) {
      const e = cube.edges[i];
      const P = j => {
        const q = cube.screen[j];
        if (!farSet.has(j)) return { x: q.x, y: q.y };
        return { x: fc.x + (q.x - fc.x) * 1.8, y: fc.y + (q.y - fc.y) * 1.8 };
      };
      const A = P(e.i), B = P(e.j);
      return { x1: A.x, y1: A.y, x2: B.x, y2: B.y };
    });
    n++;
    const r = C.score(segs, cube, { depthFit: true });
    worst = Math.min(worst, r.farFace);
    maxFar = Math.max(maxFar, r.farFace);
  }
  ok(`${L[0]}：${n} 道「远面放大 1.8 倍」远面分 ≤ 30`,
    maxFar <= 30 && n > 20, `最高 ${maxFar.toFixed(1)} 分（最低 ${worst.toFixed(1)}）`);
});

// 答案叠加用的那一版立方体：近面必须一个像素都不动（题面就是近面），纵深才动。
console.log('\n— 最优匹配出来的立方体：近面不动、t=1 逐位还原题面');
(function () {
  const cube = C.buildCube(C.makeParams(7, W, H, { distRange: [2.5, 4.2], farMax: 0.8, cubeLock: false }), W, H);
  const one = C.depthCube(cube, 1);
  let same = 0;
  for (let i = 0; i < 8; i++) {
    if (Math.abs(one.screen[i].x - cube.screen[i].x) < 1e-9 &&
      Math.abs(one.screen[i].y - cube.screen[i].y) < 1e-9) same++;
  }
  ok('depthCube(cube, 1) 与题面逐位一致（8 个顶点）', same === 8, same + '/8');
  const deep = C.depthCube(cube, 2);
  const nearSame = cube.nearFace.idx.every(function (i) {
    return Math.abs(deep.screen[i].x - cube.screen[i].x) < 1e-9 &&
      Math.abs(deep.screen[i].y - cube.screen[i].y) < 1e-9;
  });
  ok('depthCube(cube, 2)：近面 4 个顶点一个像素不动', nearSame);
  ok('depthCube(cube, 2)：远面确实变小了（越深越收）', deep.farFace.area < cube.farFace.area,
    cube.farFace.area.toFixed(0) + ' → ' + deep.farFace.area.toFixed(0));
})();

console.log('\n' + '─'.repeat(56));
if (fail === 0) console.log(`全部通过：${pass} 项 ✓`);
else console.log(`通过 ${pass} 项，失败 ${fail} 项 ✗`);
console.log('─'.repeat(56) + '\n');
process.exit(fail === 0 ? 0 : 1);
