/**
 * 立方体挑战 —— 评分内核单测（零依赖，直接 node 跑）
 *
 *   node test/score.test.js
 *
 * 做法：从 ../index.html 里把 CORE-START / CORE-END 两个标记之间那段纯函数
 * 抽出来，扔进 vm 沙箱执行，然后像用库一样调 CubeCore。
 * 这样「网页里跑的评分」和「被测的评分」永远是同一份代码，不会漂移。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const HTML = path.join(__dirname, '..', 'index.html');
const SRC = fs.readFileSync(HTML, 'utf8');

const START = '/* ==CORE-START== */';
const END = '/* ==CORE-END== */';
const i0 = SRC.indexOf(START);
const i1 = SRC.indexOf(END);
if (i0 < 0 || i1 < 0 || i1 <= i0) {
  console.error('\n✗ 抽不到内核代码：index.html 里的 ==CORE-START== / ==CORE-END== 标记没了？');
  process.exit(1);
}
const CORE_SRC = SRC.slice(i0 + START.length, i1);

const sandbox = { console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(CORE_SRC, sandbox, { filename: 'index.html#cube-core' });

const C = sandbox.CubeCore;
if (!C || typeof C.score !== 'function') {
  console.error('\n✗ 内核没导出 CubeCore.score');
  process.exit(1);
}

// ------------------------------------------------------------------ 测试框架
let passed = 0, failed = 0;
const failures = [];

function ok(name, cond, detail) {
  if (cond) { passed++; console.log('  ✓ ' + name); }
  else {
    failed++;
    failures.push(name + (detail ? '  → ' + detail : ''));
    console.log('  ✗ ' + name + (detail ? '  → ' + detail : ''));
  }
}
function near(a, b, eps) { return Math.abs(a - b) <= eps; }
function group(title) { console.log('\n' + title); }

const W = 800, H = 600;              // 任何尺寸都行：几何是归一化后再定焦的
const SEEDS = [1, 7, 42, 1234, 99991, 20260917];
const SEEDS_ALL = SEEDS.concat([2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);

// ------------------------------------------------------------------ 夹具
// 「完美作答」= 把标准答案的 12 条棱原样交上去
function perfect(cube) {
  return C.idealStrokes(cube).map(s => ({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 }));
}
// 按顶点索引生成 12 条棱，端点可以用 mapFn 改造（用来故意画错）
function edgesWith(cube, mapFn) {
  return cube.edges.map(e => {
    const a = mapFn(cube.screen[e.i], e.i, e.family);
    const b = mapFn(cube.screen[e.j], e.j, e.family);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, family: e.family };
  });
}
function rotateSeg(s, deg) {
  const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2;
  return rotateAbout(s, { x: mx, y: my }, deg);   // 注意：传角度，不是弧度
}
// 绕指定点旋转（用来把方向故意拧歪）
function rotateAbout(s, c, deg) {
  const t = deg * Math.PI / 180;
  const rot = (x, y) => {
    const dx = x - c.x, dy = y - c.y;
    return { x: c.x + dx * Math.cos(t) - dy * Math.sin(t), y: c.y + dx * Math.sin(t) + dy * Math.cos(t) };
  };
  const a = rot(s.x1, s.y1), b = rot(s.x2, s.y2);
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
}

// ================================================================== 1
group('1) 出题质量：任何种子都要给出「有唯一合理答案」的题');
let cubeCount = 0;
for (const seed of SEEDS_ALL) {
  const p = C.makeParams(seed, W, H);
  const cube = C.buildCube(p, W, H);
  if (!cube) { ok('seed ' + seed + ' 能出题', false, 'buildCube 返回 null'); continue; }
  cubeCount++;
  const famCount = [0, 0, 0];
  cube.edges.forEach(e => famCount[e.family]++);
  const famOk = famCount.every(n => n === 4);
  const safeOk = cube.camDirs.every(d => Math.abs(d[2]) >= 0.42);
  const vpOk = cube.families.every(f => isFinite(f.vp.x) && isFinite(f.vp.y) && Math.hypot(f.vp.x - cube.cx, f.vp.y - cube.cy) < 1e6);
  const ratioOk = cube.farRatio > 0.15 && cube.farRatio < 0.80;
  const areaOk = cube.nearFace.area > 0 && cube.farFace.area > 0 && cube.farFace.area < cube.nearFace.area;
  if (!(famOk && safeOk && vpOk && ratioOk && areaOk)) {
    ok('seed ' + seed + ' 题面合法', false,
      JSON.stringify({ famCount, safeOk, vpOk, ratioOk, areaOk, farRatio: cube.farRatio }));
  }
}
ok('20 个种子全部出题成功且几何合法（3 家族 × 4 棱 / 无退化视点 / 远面确实更小）',
  cubeCount === SEEDS_ALL.length, '成功 ' + cubeCount + '/' + SEEDS_ALL.length);

// ================================================================== 2
group('2) 固定种子必须复现同一题（Daily 依赖它）');
{
  const a = C.makeParams(20260917, W, H);
  const b = C.makeParams(20260917, W, H);
  const ca = C.buildCube(a, W, H), cb = C.buildCube(b, W, H);
  const same = a.yaw === b.yaw && a.pitch === b.pitch && a.roll === b.roll && a.dist === b.dist;
  const sameGeom = JSON.stringify(C.idealStrokes(ca)) === JSON.stringify(C.idealStrokes(cb));
  ok('同种子 → 同姿态参数', same);
  ok('同种子 → 12 条棱的屏幕坐标逐字节相同', sameGeom);
  const other = C.buildCube(C.makeParams(20260918, W, H), W, H);
  ok('不同种子 → 不同题', JSON.stringify(C.idealStrokes(ca)) !== JSON.stringify(C.idealStrokes(other)));
  // 换画布尺寸：题目必须还是同一题（屏幕坐标只差一次 f 缩放 + 画布中心平移）
  const c2 = C.buildCube(a, 1400, 700);
  const norm = (cu) => C.idealStrokes(cu).map(s => [(s.x1 - cu.cx) / cu.f, (s.y1 - cu.cy) / cu.f]);
  const flat = (arr) => arr.reduce((m, v) => m.concat(v), []);
  const n1 = flat(norm(ca)), n2 = flat(norm(c2));
  const maxDiff = Math.max(...n1.map((v, i) => Math.abs(v - n2[i])));
  ok('换分辨率后题目不变（只差 f 缩放），最大偏差 ' + maxDiff.toExponential(1) + ' < 1e-12', maxDiff < 1e-12);
}

// ================================================================== 3
group('3) 消失点拟合 fitVP 的基本正确性');
{
  const P = { x: 137.5, y: -420.25 };
  const lines = [];
  for (let k = 0; k < 5; k++) {
    const ang = -1.2 + k * 0.35;
    const d = { x: Math.cos(ang), y: Math.sin(ang) };
    const start = { x: 100 + k * 40, y: 300 - k * 25 };
    lines.push({ x1: start.x, y1: start.y, x2: P.x + d.x * 50, y2: P.y + d.y * 50 });
  }
  // 让每条线都真正穿过 P
  const through = lines.map(l => {
    const d = { x: P.x - l.x1, y: P.y - l.y1 };
    const L = Math.hypot(d.x, d.y);
    return { x1: l.x1, y1: l.y1, x2: P.x, y2: P.y };
  });
  const fit = C.fitVP(through);
  ok('5 条共点直线 → 交点误差 < 1e-6 px',
    !!fit && Math.hypot(fit.x - P.x, fit.y - P.y) < 1e-6,
    fit ? '实测偏差 ' + Math.hypot(fit.x - P.x, fit.y - P.y).toExponential(2) : 'fitVP 返回 null');
  ok('近平行的 4 条线 → 返回 null（没有有意义的交点）',
    C.fitVP([{ x1: 0, y1: 0, x2: 100, y2: 0.2 }, { x1: 0, y1: 50, x2: 100, y2: 50.3 },
             { x1: 0, y1: 90, x2: 100, y2: 90.1 }, { x1: 0, y1: 140, x2: 100, y2: 140.2 }]) === null);
}

// ================================================================== 4
group('4) 空作答 / 垃圾输入');
{
  const cube = C.buildCube(C.makeParams(42, W, H), W, H);
  const e = C.score([], cube, {});
  ok('空笔迹 → 总分 0', e.total === 0 && e.family === 0 && e.farFace === 0 && e.closure === 0);
  const junk = C.score([null, { x1: 'a', y1: 0, x2: 1, y2: 1 }, { x1: 0, y1: 0, x2: 0.5, y2: 0.5 }], cube, {});
  ok('垃圾/过短笔迹被丢掉 → 仍是 0 分不报错', junk.total === 0);
  const noCube = C.score([{ x1: 0, y1: 0, x2: 10, y2: 10 }], null, {});
  ok('cube 缺失不抛异常', noCube.total === 0);
  ok('分数永远落在 0..100', e.total >= 0 && e.total <= 100 && junk.total >= 0 && junk.total <= 100);
}

// ================================================================== 5
group('5) 验收样例 A：完美作答 ≈ 满分');
{
  let minTotal = 101, minFam = 101, minFar = 101, minClo = 101;
  for (const seed of SEEDS) {
    const cube = C.buildCube(C.makeParams(seed, W, H), W, H);
    const r = C.score(perfect(cube), cube, {});
    minTotal = Math.min(minTotal, r.total);
    minFam = Math.min(minFam, r.family);
    minFar = Math.min(minFar, r.farFace);
    minClo = Math.min(minClo, r.closure);
  }
  ok('6 个种子：总分 ≥ 97', minTotal >= 97, '最低 ' + minTotal);
  ok('家族收敛分 ≥ 99（拟合出的消失点与标准消失点同向）', minFam >= 99, '最低 ' + minFam.toFixed(3));
  ok('远面比例分 = 100', minFar >= 99.9, '最低 ' + minFar.toFixed(3));
  ok('角点闭合分 = 100（端点严格重合）', minClo >= 99.9, '最低 ' + minClo.toFixed(3));
}

// ================================================================== 6
group('6) 验收样例 B：深处的棱乱指 → 家族收敛分显著下降');
{
  let drops = [];
  for (const seed of SEEDS) {
    const cube = C.buildCube(C.makeParams(seed, W, H), W, H);
    const base = C.score(perfect(cube), cube, {});
    // 只把「纵深家族」的那 4 条棱各自绕自身中点转 40°：方向家族散掉
    const bad = perfect(cube).map((s, i) => (cube.edges[i].family === cube.depthFamily ? rotateSeg(s, 40) : s));
    const r = C.score(bad, cube, {});
    drops.push({ seed, famDrop: base.family - r.family, totalDrop: base.total - r.total });
    ok('seed ' + seed + '：家族分下降 ≥ 20 且总分下降 ≥ 10',
      (base.family - r.family) >= 20 && (base.total - r.total) >= 10,
      '家族 ' + base.family.toFixed(1) + '→' + r.family.toFixed(1) +
      '，总分 ' + base.total + '→' + r.total);
  }
  ok('乱指被稳定识别（6/6 种子命中）', drops.every(d => d.famDrop >= 20));
}

// ================================================================== 7
group('7) 验收样例 C：远面画大 → 远面比例分扣分');
{
  for (const seed of SEEDS) {
    const cube = C.buildCube(C.makeParams(seed, W, H), W, H);
    const base = C.score(perfect(cube), cube, {});
    // 把远面 4 个角点从远面中心往外推 1.8 倍（远面没缩小反而变大）
    const farSet = new Set(cube.farFace.idx);
    const fc = C.centroid(cube.farFace.quad);
    const segs = edgesWith(cube, (p, idx) => farSet.has(idx)
      ? { x: fc.x + (p.x - fc.x) * 1.8, y: fc.y + (p.y - fc.y) * 1.8 }
      : p);
    const r = C.score(segs, cube, {});
    ok('seed ' + seed + '：远面比例分 ' + Math.round(base.farFace) + ' → ' + Math.round(r.farFace),
      r.farFace <= 30 && base.farFace - r.farFace >= 60, '实测扣了 ' + Math.round(base.farFace - r.farFace));
    ok('seed ' + seed + '：总分也随之下跌', r.total < base.total, r.total + ' vs ' + base.total);
  }
}

// ================================================================== 8
group('8) 验收样例 D：只画一个面 / 只画几条线 → 不能骗到高分');
{
  const cube = C.buildCube(C.makeParams(7, W, H), W, H);
  // 只把给定的那个面描了一遍（4 条棱）—— 这是最典型的偷懒答法
  const nearSet = new Set(cube.nearFace.idx);
  const onlyFace = [];
  cube.edges.forEach(e => {
    if (nearSet.has(e.i) && nearSet.has(e.j)) {
      const a = cube.screen[e.i], b = cube.screen[e.j];
      onlyFace.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
  });
  const r = C.score(onlyFace, cube, {});
  ok('只描近面 4 条棱（' + onlyFace.length + ' 条）→ 总分 < 50', onlyFace.length === 4 && r.total < 50, '实得 ' + r.total);
  ok('其中远面比例分为 0（根本没有纵深棱）', r.farFace === 0, '实得 ' + r.farFace);
  ok('总分仍非负且在范围内', r.total >= 0 && r.total <= 100);
}

// ================================================================== 9
group('9) 分数与结构约定');
{
  const cube = C.buildCube(C.makeParams(1234, W, H), W, H);
  const r = C.score(perfect(cube), cube, {});
  ok('返回 {total, family, farFace, closure, worst}', ['total', 'family', 'farFace', 'closure', 'worst'].every(k => k in r));
  ok('worst 只会是 family / farFace / closure', ['family', 'farFace', 'closure'].includes(r.worst), r.worst);
  ok('worst 指向三项里最低的那项', r[r.worst] === Math.min(r.family, r.farFace, r.closure));
  // 只弄坏一项时，worst 必须点名那一项
  // (a) 只坏闭合：把某条近面棱的一个端点挪走 20px（该角点接不上了）
  const idxNear = cube.edges.findIndex(e => e.family !== cube.depthFamily &&
    cube.nearFace.idx.includes(e.i) && cube.nearFace.idx.includes(e.j));
  const loose = perfect(cube).slice();
  loose[idxNear] = { x1: loose[idxNear].x1 + 20, y1: loose[idxNear].y1 + 20, x2: loose[idxNear].x2, y2: loose[idxNear].y2 };
  const rLoose = C.score(loose, cube, {});
  ok('只弄松一个角点 → worst === "closure"',
    rLoose.worst === 'closure' && rLoose.closure < rLoose.family && rLoose.closure < rLoose.farFace,
    'worst=' + rLoose.worst + ' 三项 ' + [rLoose.family, rLoose.farFace, rLoose.closure].map(Math.round).join('/'));

  // (b) 只坏远面：远面四角推出去 1.8 倍
  const farSet = new Set(cube.farFace.idx), fc = C.centroid(cube.farFace.quad);
  const bigFar = C.score(edgesWith(cube, (p, i2) => farSet.has(i2)
    ? { x: fc.x + (p.x - fc.x) * 1.8, y: fc.y + (p.y - fc.y) * 1.8 } : p), cube, {});
  ok('只把远面画大 → worst === "farFace"', bigFar.worst === 'farFace', bigFar.worst);

  const adv = C.adviceFor(bigFar, 1234);
  ok('adviceFor 给出中文人话建议且非空', typeof adv.text === 'string' && adv.text.length > 6 && adv.key === 'farFace', adv.text);
  ok('adviceFor 对三项都能给出建议',
    ['family', 'farFace', 'closure'].every(k => {
      const t = C.adviceFor({ worst: k }, 3).text;
      return typeof t === 'string' && t.length > 6;
    }));
  ok('三项分全为 0..100 的有限数', [r.family, r.farFace, r.closure].every(v => isFinite(v) && v >= 0 && v <= 100));

  const cAdv = C.buildCube(C.makeParams(SEEDS[0], W, H), W, H);
  const pAdv = C.adviceFor(C.score(perfect(cAdv), cAdv, {}), 7);
  ok('满分答案不再被编一个「最该修的错」（曾经说「三组棱没有各自收敛到一点」）',
    pAdv.key === 'good' && pAdv.text.length > 6, pAdv.key + ' / ' + pAdv.text);
  const fixable = C.adviceFor({ worst: 'closure', family: 100, farFace: 100, closure: 75 }, 7);
  ok('只有三项都过了 90 才说「没问题」，75 分那项仍然照直说', fixable.key === 'closure', fixable.key);
}

// ================================================================== 10
group('10) 手抖容差：真实的手绘不可能像素级精确');
{
  const jit = (cube, amp) => perfect(cube).map(s => ({
    x1: s.x1 + (Math.random() * 2 - 1) * amp, y1: s.y1 + (Math.random() * 2 - 1) * amp,
    x2: s.x2 + (Math.random() * 2 - 1) * amp, y2: s.y2 + (Math.random() * 2 - 1) * amp
  }));
  let minT = 101;
  for (let k = 0; k < 40; k++) {
    const cube = C.buildCube(C.makeParams(100 + k, W, H), W, H);
    minT = Math.min(minT, C.score(jit(cube, 3), cube, {}).total);
  }
  ok('每条线端点随机抖动 ±3px（40 题）→ 总分仍 ≥ 85', minT >= 85, '最低 ' + minT);
  let sumT = 0;
  for (let k = 0; k < 40; k++) {
    const cube = C.buildCube(C.makeParams(200 + k, W, H), W, H);
    sumT += C.score(jit(cube, 3), cube, {}).total;
  }
  ok('抖动后平均分 ≥ 95（不该把手抖当成错误）', sumT / 40 >= 95, '平均 ' + (sumT / 40).toFixed(1));
}

// ================================================================== 11
// 回归：闭合分曾经完全不看「有没有贴住屏幕上那个给定的面」——
// 整幅画平移 30px 甚至绕中心转 8°，闭合分都恒为 100，总分还有 97。
// 因为方向夹角、面积比、端点彼此接近度全都是平移不变的，三个分项谁都没在管位置。
group('11) 回归：整幅画没贴住给定面 → 必须扣分（闭合分曾经恒为 100）');
{
  const shift = (cube, dx, dy) => perfect(cube).map(s => ({
    x1: s.x1 + dx, y1: s.y1 + dy, x2: s.x2 + dx, y2: s.y2 + dy
  }));

  const c1 = C.buildCube(C.makeParams(SEEDS[0], W, H), W, H);
  const base = C.score(perfect(c1), c1, {});
  const s30 = C.score(shift(c1, 30, 0), c1, {});
  ok('完美答案本身闭合分仍是满分（新加的贴面项不该误伤）', base.closure >= 99, base.closure.toFixed(1));
  ok('整幅平移 30px → 闭合分明显掉（曾经恒 100）', s30.closure < 30,
    base.closure.toFixed(1) + ' → ' + s30.closure.toFixed(1));
  ok('整幅平移 30px → 最该修的那项是「角点闭合」', s30.worst === 'closure', s30.worst);
  ok('整幅平移没改远端/近端比例 → 远面分不该被冤枉', s30.farFace >= 99, '远面 ' + s30.farFace.toFixed(1));
  ok('整幅平移 30px → 总分该掉下来', s30.total <= 88, '总分 ' + s30.total);

  // 整幅绕画布中心转 8°：方向也变了，但每个角点都离开了给定的面
  const c2 = C.buildCube(C.makeParams(SEEDS[0], W, H), W, H);
  const t8 = 8 * Math.PI / 180, co = Math.cos(t8), si = Math.sin(t8), ox = c2.cx, oy = c2.cy;
  const rot = perfect(c2).map(s => {
    const P = (x, y) => ({ x: ox + (x - ox) * co - (y - oy) * si, y: oy + (x - ox) * si + (y - oy) * co });
    const a = P(s.x1, s.y1), b = P(s.x2, s.y2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  });
  const r8 = C.score(rot, c2, {});
  ok('整幅绕中心转 8° → 闭合分明显掉（曾经恒 100）', r8.closure < 70, '闭合 ' + r8.closure.toFixed(1));
  ok('整幅绕中心转 8° → 总分掉到 88 以下', r8.total <= 88, '总分 ' + r8.total);
}

// ================================================================== 12
// 回归：fitVP 曾经是纯最小二乘。4 条完美线里混进 1 条歪 20° 的线，
// 拟合出的消失点就被拽走 800~1400px，于是「你画歪了一笔」被算成
// 「这一族整个不收敛」，分项分乱跳（实测同一种错法能差 13 分）。
// REQUIREMENTS 几何备忘要的就是「同族多条线共同决定的稳定解」。
group('12) 回归：消失点拟合要抗离群线（曾经被一条乱线拽走上千像素）');
{
  const rotMid = (s, deg) => {
    const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2;
    const t = deg * Math.PI / 180, co = Math.cos(t), si = Math.sin(t);
    const P = (x, y) => ({ x: mx + (x - mx) * co - (y - my) * si, y: my + (x - mx) * si + (y - my) * co });
    const a = P(s.x1, s.y1), b = P(s.x2, s.y2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };

  let drift = 0, inlOk = true, cases = 0;
  for (const sd of SEEDS) {
    const cube = C.buildCube(C.makeParams(sd, W, H), W, H);
    const fam0 = C.idealStrokes(cube).filter(s => s.family === 0);
    const vp = cube.families[0].vp;
    for (const bad of [20, 40, 60]) {
      const segs = fam0.slice(0, 3).concat([rotMid(fam0[3], bad)]);
      const fit = C.fitVP(segs);
      cases++;
      if (!fit) { inlOk = false; continue; }
      drift = Math.max(drift, Math.hypot(fit.x - vp.x, fit.y - vp.y));
      if (fit.inliers !== 3) inlOk = false;      // 3 条好的认可，歪的那条不认可
    }
  }
  ok('4 条完美线 + 1 条歪 20/40/60° 的线 → 拟合点仍钉在真实消失点上',
    drift < 20, cases + ' 组里最大偏移 ' + drift.toFixed(1) + 'px（曾经 800~1400px）');
  ok('歪掉的那条线不被算作「认可」这个消失点', inlOk, 'inliers 应恒为 3');
}

// ================================================================== 13
// 回归：远面分曾经拿「给定的近面面积」当分母，等于把整幅缩放的误差
// 混进了远面分 —— 整体放大 8% 会让远面分从 100 掉到 78，然后结果卡
// 告诉用户「远面画小了」，而真正的问题是他整幅都没贴住给定面。
group('13) 回归：远面分比的是「远端/近端」，整幅缩放不该算进远面分');
{
  const scaleAll = (cube, k) => perfect(cube).map(s => ({
    x1: cube.cx + (s.x1 - cube.cx) * k, y1: cube.cy + (s.y1 - cube.cy) * k,
    x2: cube.cx + (s.x2 - cube.cx) * k, y2: cube.cy + (s.y2 - cube.cy) * k
  }));
  let minFar = 101, maxTotal = 0;
  for (const sd of SEEDS) {
    const cube = C.buildCube(C.makeParams(sd, W, H), W, H);
    const r = C.score(scaleAll(cube, 1.08), cube, {});
    minFar = Math.min(minFar, r.farFace);
    maxTotal = Math.max(maxTotal, r.total);
  }
  ok('整幅放大 8% → 远端/近端比例没变，远面分不该掉（曾经被冤枉成 78）',
    minFar >= 99, '最低远面分 ' + minFar.toFixed(1));
  ok('但整幅放大 8% 确实没贴住给定面，总分不该还是满分', maxTotal <= 99, '最高总分 ' + maxTotal);
}

// ------------------------------------------------------------------ 收尾
console.log('\n' + '─'.repeat(56));
console.log(failed === 0
  ? `全部通过：${passed} 项 ✓`
  : `通过 ${passed} 项，失败 ${failed} 项 ✗\n  - ` + failures.join('\n  - '));
console.log('─'.repeat(56));
process.exitCode = failed === 0 ? 0 : 1;
