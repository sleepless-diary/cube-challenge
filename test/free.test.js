/**
 * 立方体挑战 —— 自由模式（无基准面）单测
 *
 *   node test/free.test.js
 *
 * 自由模式没有给定的面，「对/错」本身没定义，所以分数只能是**自洽性**：
 * 先反推一个最接近笔迹的立方体，再拿它当标准答案量笔迹离它多远。
 *
 * 因此这里测四件事：
 *   1. fitCube 反推得准不准 —— 拿 buildCube 造一个已知立方体，把它的 12 条理想棱
 *      喂进去，拟合出来的 A/k/ox/oy 与真实值（A=f/dist, k=1/dist, ox=cx, oy=cy）一致。
 *   2. 自洽性打分的底线不变量 —— score(idealStrokes(fittedCube), fittedCube) ≈ 满分
 *      （拟合「对了」不等于打分「对了」，这条守住底座）。
 *   3. 区分度 —— 立方体 ≈ 高分；压扁的长方体 / 四边形 / 乱线 → 形状契合分明显低。
 *   4. 尺度与位置不变 —— 同一个立方体平移或缩放后画，分数不该塌。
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
if (!C || typeof C.scoreFree !== 'function') {
  console.error('\n✗ 内核没导出 CubeCore.scoreFree');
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
function group(t) { console.log('\n' + t); }
const W = 800, H = 600;

// ------------------------------------------------------------------ 工具
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// 造一个已知立方体，并算出它在自由模式参数下的「真值」
function truth(seed, w, h) {
  w = w || W; h = h || H;
  const p = C.makeParams(seed, w, h);
  const cube = C.buildCube(p, w, h);
  if (!cube) return null;
  return {
    params: p, cube,
    segs: C.idealStrokes(cube).map(s => ({ x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 })),
    // buildCube: screen.x = cx + f·u_x/(u_z+dist) = cx + (f/dist)·u_x/(1 + (1/dist)·u_z)
    pose: { yaw: p.yaw, pitch: p.pitch, roll: p.roll, A: cube.f / p.dist, k: 1 / p.dist, ox: cube.cx, oy: cube.cy }
  };
}
const xf = (segs, f) => segs.map(s => ({ x1: f(s.x1, s.y1).x, y1: f(s.x1, s.y1).y, x2: f(s.x2, s.y2).x, y2: f(s.x2, s.y2).y }));
const shift = (segs, dx, dy) => xf(segs, (x, y) => ({ x: x + dx, y: y + dy }));
function scaleAbout(segs, c, k) {
  return xf(segs, (x, y) => ({ x: c.x + (x - c.x) * k, y: c.y + (y - c.y) * k }));
}
function centroidOf(segs) {
  let sx = 0, sy = 0, n = 0;
  segs.forEach(s => { sx += s.x1 + s.x2; sy += s.y1 + s.y2; n += 2; });
  return { x: sx / n, y: sy / n };
}
function jitter(segs, amp, seed) {
  const r = mulberry(seed);
  const j = (v) => v + (r() * 2 - 1) * amp;
  return segs.map(s => ({ x1: j(s.x1), y1: j(s.y1), x2: j(s.x2), y2: j(s.y2) }));
}
const SEEDS = [1, 7, 42, 1234, 99991, 20260917];

// ================================================================== 1
group('1) fitCube 反推得准不准（拿已知立方体当输入）');
{
  const TS = SEEDS.map(s => truth(s)).filter(Boolean);
  ok('6 个种子都造得出已知立方体', TS.length === 6, 'got ' + TS.length);

  let worstA = 0, worstO = 0, worstK = 0, allOk = true, why = '';
  TS.forEach(t => {
    const fit = C.fitCube(t.segs, W, H, {});
    if (!fit.ok) { allOk = false; why = fit.reason; return; }
    const dA = Math.abs(fit.A - t.pose.A) / t.pose.A;
    const dK = Math.abs(fit.k - t.pose.k);
    const dO = Math.hypot(fit.pose.ox - t.pose.ox, fit.pose.oy - t.pose.oy);
    worstA = Math.max(worstA, dA);
    worstK = Math.max(worstK, dK);
    worstO = Math.max(worstO, dO);
  });
  ok('每个种子的笔迹都能反推出一个立方体', allOk, why);
  ok('反推出的 A（缩放）与真值误差 < 3%', worstA < 0.03, (worstA * 100).toFixed(2) + '%');
  ok('反推出的 k（透视强弱）与真值误差 < 0.01', worstK < 0.01, worstK.toFixed(4));
  ok('反推出的中心 ox/oy 与真值误差 < 3px', worstO < 3, worstO.toFixed(2) + 'px');
}

// ================================================================== 1b
group('1b) buildCubePose 必须与 buildCube 画出一模一样的立方体');
{
  // 自由模式的模型是 screen = ox + A·u_x/(1+k·u_z)，buildCube 是 cx + f·cam_x/cam_z。
  // 二者是同一件事（A=f/dist, k=1/dist, ox=cx, oy=cy）—— 这个等式是整套自由模式的基石，
  // 也是曾经漏掉 camDirs 里的 k、导致消失点不随 k 变的那个 bug 的守门人。
  let maxErr = 0, which = '';
  SEEDS.forEach(s => {
    const t = truth(s);
    const viaPose = C.buildCubePose(t.pose, W, H);
    if (!viaPose) { maxErr = Infinity; which = 'buildCubePose 返回 null seed ' + s; return; }
    const a = C.idealStrokes(t.cube), b = C.idealStrokes(viaPose);
    for (let i = 0; i < a.length; i++) {
      const d = Math.max(
        Math.hypot(a[i].x1 - b[i].x1, a[i].y1 - b[i].y1),
        Math.hypot(a[i].x2 - b[i].x2, a[i].y2 - b[i].y2));
      if (d > maxErr) { maxErr = d; which = 'seed ' + s + ' 第 ' + i + ' 条棱'; }
    }
  });
  ok('6 个种子的 12 条棱屏幕坐标与 buildCube 一致（误差 < 1e-6 px）',
    maxErr < 1e-6, maxErr + ' @ ' + which);
}

// ================================================================== 2
group('2) 自洽性打分的底线：拟合出来的立方体拿理想棱去打分必须≈满分');
{
  let minTotal = 101, minFam = 101, bad = '';
  SEEDS.forEach(s => {
    const t = truth(s);
    if (!t) return;
    const fit = C.fitCube(t.segs, W, H, {});
    if (!fit.ok) { bad = 'fit failed ' + fit.reason; return; }
    const check = C.score(C.idealStrokes(fit.cube), fit.cube, {});
    if (check.total < minTotal) minTotal = check.total;
    if (check.family < minFam) minFam = check.family;
  });
  ok('score(idealStrokes(fittedCube), fittedCube).total ≥ 97', minTotal >= 97, 'min ' + minTotal);
  ok('其中家族收敛分 ≥ 99（三个消失点自洽）', minFam >= 99, 'min ' + minFam.toFixed(1));
}

// ================================================================== 3
group('3) 区分度：立方体得高分，不像立方体的东西得低分');
{
  let minCube = 101, minFit = 101;
  SEEDS.forEach(s => {
    const r = C.scoreFree(truth(s).segs, W, H, {});
    minCube = Math.min(minCube, r.total);
    minFit = Math.min(minFit, r.fit);
  });
  ok('6 个种子的标准立方体 → 总分 ≥ 90', minCube >= 90, 'min ' + minCube);
  ok('6 个种子的标准立方体 → 形状契合 ≥ 90', minFit >= 90, 'min ' + minFit.toFixed(1));

  // 压扁的长方体（不是立方体）：沿一个轴压到 0.45
  const t0 = truth(42);
  const squash = xf(t0.segs, (x, y) => {
    const c = centroidOf(t0.segs);
    return { x: x, y: c.y + (y - c.y) * 0.45 };
  });
  const rs = C.scoreFree(squash, W, H, {});
  ok('高度压扁到 45% 的长方体 → 形状契合分明显低于真立方体',
    rs.fit < minFit - 8 || rs.total < minCube - 8,
    'fit ' + rs.fit.toFixed(1) + ' total ' + rs.total);

  // 两个互不相连的正方形（8 条线）—— 这是「近面 + 远面」但一个纵深棱都没画，
  // 不是立方体。注意不能拿「四条线的四边形」当反例：那只会撞上 tooFew 的门。
  const sq = (x, y, s) => ([
    { x1: x, y1: y, x2: x + s, y2: y },
    { x1: x + s, y1: y, x2: x + s, y2: y + s },
    { x1: x + s, y1: y + s, x2: x, y2: y + s },
    { x1: x, y1: y + s, x2: x, y2: y }
  ]);
  const twoSq = sq(230, 170, 240).concat(sq(300, 230, 240));
  const rq = C.scoreFree(twoSq, W, H, {});
  ok('两个不相连的正方形（没有纵深棱）→ 总分明显低于真立方体',
    rq.total < minCube - 15, 'total ' + rq.total + ' vs cube ' + minCube);

  // 完全乱的线
  const rnd = mulberry(5);
  const mess = [];
  for (let i = 0; i < 12; i++) {
    const x = rnd() * W, y = rnd() * H;
    mess.push({ x1: x, y1: y, x2: x + (rnd() * 2 - 1) * 160, y2: y + (rnd() * 2 - 1) * 160 });
  }
  const rm = C.scoreFree(mess, W, H, {});
  ok('12 条乱线 → 总分明显低于真立方体', rm.total < minCube - 15, 'total ' + rm.total + ' vs cube ' + minCube);
}

// ================================================================== 4
group('4) 尺度与位置不变：同一个立方体平移/缩放后画，分数不该塌');
{
  let worstShift = 101, worstScale = 101, gated = 0;
  SEEDS.forEach(s => {
    const t = truth(s);
    const base = C.scoreFree(t.segs, W, H, {});
    if (base.total < 90) return;
    gated++;
    const moved = C.scoreFree(shift(t.segs, 40, -25), W, H, {});
    worstShift = Math.min(worstShift, moved.total);
    const c = centroidOf(t.segs);
    const scaled = C.scoreFree(scaleAbout(t.segs, c, 0.6), W, H, {});
    worstScale = Math.min(worstScale, scaled.total);
  });
  // 防空洞通过：门槛筛掉太多种子时，下面两条断言其实什么都没测（曾经全被跳过还报 ✓）
  ok('基线够高的种子占多数（否则本组只是空跑）', gated >= Math.ceil(SEEDS.length * 0.8),
    gated + '/' + SEEDS.length);
  ok('整幅平移 (40,-25)px → 总分仍 ≥ 85（自由模式本来就不知道你画在哪）', worstShift >= 85, 'min ' + worstShift);
  ok('整体缩到 60% → 总分仍 ≥ 85（大小也是你自己挑的）', worstScale >= 85, 'min ' + worstScale);
}

// ================================================================== 5
group('5) 输入边界与确定性');
{
  const t = truth(7);
  const init = C.fitCube([], W, H, {});
  ok('空笔迹 → ok=false 且 reason="empty"', init.ok === false && init.reason === 'empty', init.reason);

  const few = C.fitCube(t.segs.slice(0, 4), W, H, {});
  ok('只有 4 条笔迹 → ok=false 且 reason="tooFew"', few.ok === false && few.reason === 'tooFew', few.reason);

  const r = C.scoreFree([], W, H, {});
  ok('空笔迹 scoreFree → 总分 0 且 worst="draw"，不抛异常', r.total === 0 && r.worst === 'draw' && r.ok === false, r.worst);

  const a = C.scoreFree(t.segs, W, H, {});
  const b = C.scoreFree(t.segs, W, H, {});
  ok('同样输入两次 → 完全一样（没有随机数）',
    a.total === b.total && a.fit === b.fit && a.pose.yaw === b.pose.yaw,
    a.total + ' vs ' + b.total);

  const junk = C.scoreFree([{ x1: NaN, y1: 0, x2: 1, y2: 1 }, null, { x1: 0, y1: 0, x2: 1, y2: 1 }], W, H, {});
  ok('垃圾笔迹不抛异常且不产生非法分数', isFinite(junk.total) && junk.total === 0, String(junk.total));

  const all = [a, C.scoreFree(t.segs.slice(0, 8), W, H, {})];
  ok('返回 {ok, fit, total, family, farFace, closure, worst, pose, cube}',
    typeof a.ok === 'boolean' && typeof a.fit === 'number' && typeof a.total === 'number' &&
    typeof a.family === 'number' && typeof a.farFace === 'number' && typeof a.closure === 'number' &&
    typeof a.worst === 'string' && a.pose && a.cube);
  ok('worst 只会是 fit / family / farFace / closure / draw',
    ['fit', 'family', 'farFace', 'closure', 'draw'].indexOf(a.worst) >= 0, a.worst);
  ok('四项分都在 0..100', [a.fit, a.family, a.farFace, a.closure].every(v => v >= 0 && v <= 100),
    [a.fit, a.family, a.farFace, a.closure].map(v => v.toFixed(1)).join(','));
}

// ================================================================== 6
group('6) 手抖容差与 assign 下标映射');
{
  const t = truth(1234);
  let minTotal = 101, minFit = 101;
  for (let s = 1; s <= 6; s++) {
    const r = C.scoreFree(jitter(t.segs, 3, s), W, H, {});
    minTotal = Math.min(minTotal, r.total);
    minFit = Math.min(minFit, r.fit);
  }
  ok('端点 ±3px 手抖（6 次）→ 总分仍 ≥ 85', minTotal >= 85, 'min ' + minTotal);
  ok('端点 ±3px 手抖（6 次）→ 形状契合仍 ≥ 85', minFit >= 85, 'min ' + minFit.toFixed(1));

  // assign 必须与原始 strokes 等长（drawStrokes 按原始下标取色）
  const withJunk = t.segs.concat([{ x1: 10, y1: 10, x2: 10, y2: 10 }]);   // 最后一条过短会被丢掉
  const rj = C.scoreFree(withJunk, W, H, {});
  ok('assign 与原始笔迹数组等长（含被丢掉的短笔迹占位）',
    rj.assign.length === withJunk.length, rj.assign.length + ' vs ' + withJunk.length);
  ok('被丢掉的短笔迹在 assign 里是 undefined（不会被乱上色）',
    rj.assign[rj.assign.length - 1] === undefined, String(rj.assign[rj.assign.length - 1]));
  ok('segIdx 里的下标都落在原始数组范围内',
    rj.segIdx.every(i => i >= 0 && i < withJunk.length), JSON.stringify(rj.segIdx));
}

// ================================================================== 7
group('7) 建议文案：自由模式的两个新分项也有人话可说');
{
  const t = truth(42);
  const good = C.scoreFree(t.segs, W, H, {});
  const advGood = C.adviceFor(good, 7);
  ok('完美立方体 → 建议非空且 key 是 good', !!advGood.text && advGood.key === 'good', advGood.key);

  const empt = C.scoreFree([], W, H, {});
  const advDraw = C.adviceFor({ worst: 'draw', family: 0, farFace: 0, closure: 0, fit: 0 }, 7);
  ok('worst="draw" → 有对应的中文建议', !!advDraw.text && advDraw.text.length > 4, advDraw.text);
  ok('worst="draw" 的建议不会被误判成 good', advDraw.key !== 'good', advDraw.key);

  const advFit = C.adviceFor({ worst: 'fit', family: 90, farFace: 90, closure: 90, fit: 40 }, 7);
  ok('worst="fit" → 有对应的中文建议', !!advFit.text && advFit.text.indexOf('立方体') >= 0, advFit.text);
  ok('fit=40 时不会说「没问题」', advFit.key !== 'good', advFit.key);
  void empt;
}

// ------------------------------------------------------------------ 汇总
console.log('\n' + '─'.repeat(56));
if (failed === 0) {
  console.log('全部通过：' + passed + ' 项 ✓');
  console.log('─'.repeat(56));
  process.exit(0);
} else {
  console.log('通过 ' + passed + ' 项，失败 ' + failed + ' 项 ✗');
  failures.forEach(f => console.log('  · ' + f));
  console.log('─'.repeat(56));
  process.exit(1);
}
