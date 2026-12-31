// dragline.test.js：从 index.html 里抽出真实的 fitDragLine 跑数学验证（不是复制一份，避免测到副本）。
// 为什么单独测它：稳定器是纯几何函数，退化输入（手指绕圈、点一下就走）处理错了会画出「看着很确信的乱线」，
// 而冒烟测试走的是真实指针事件，覆盖不到这些退化分支。零依赖，跑法：node test/dragline.test.js
const fs = require('fs'), vm = require('vm'), path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('function fitDragLine(');
if (start < 0) throw new Error('没找到 fitDragLine');
let i = html.indexOf('{', start), depth = 0, end = -1;
for (let k = i; k < html.length; k++) {
  if (html[k] === '{') depth++;
  else if (html[k] === '}') { depth--; if (depth === 0) { end = k + 1; break; } }
}
const sb = { Math };
vm.createContext(sb);
vm.runInContext(html.slice(start, end) + '\n;this.fitDragLine = fitDragLine;', sb);
const fitDragLine = sb.fitDragLine;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = r => { const u = Math.max(r(), 1e-9); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const deg = r => (r * 180 / Math.PI);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
// 点到过 a、方向 th 的直线的垂距
const perp = (p, a, th) => Math.abs(-Math.sin(th) * (p.x - a.x) + Math.cos(th) * (p.y - a.y));

function makeDrag(a, theta, L, sigma, n, seed) {
  const r = rng(seed), ux = Math.cos(theta), uy = Math.sin(theta);
  const pts = [];
  for (let k = 1; k <= n; k++) {
    const t = L * k / n;
    const lat = gauss(r) * sigma, lon = gauss(r) * sigma * 0.3;
    pts.push({ x: a.x + ux * t - uy * lat + ux * lon, y: a.y + uy * t + ux * lat + uy * lon });
  }
  return pts;
}

let pass = 0, fail = 0;
const ok = (name, cond, info) => { if (cond) pass++; else { fail++; console.log('  ✗ ' + name + (info ? '  ' + info : '')); } };

console.log('— 1. 方向精度：无抖动时应完全还原角度');
for (const d of [0, 30, 45, 90, 135, 179, -60]) {
  const th = d * Math.PI / 180, a = { x: 400, y: 300 };
  const e = fitDragLine(a, makeDrag(a, th, 200, 0, 30, 1));
  ok(`纯直线 ${d}°`, e && angDiff(Math.atan2(e.y - a.y, e.x - a.x), th) < 1e-9,
     e ? deg(angDiff(Math.atan2(e.y - a.y, e.x - a.x), th)).toFixed(6) + '°' : 'null');
}

console.log('— 2. 抗抖动：σ=6px 手抖，落笔端点离「本意那条线」有多远（垂距才是最贴手感的指标）');
{
  const th = 35 * Math.PI / 180, a = { x: 300, y: 400 };
  let fitPerp = 0, rawPerp = 0, fitAng = 0, rawAng = 0, n = 0, nulls = 0;
  for (let s = 1; s <= 200; s++) {
    const pts = makeDrag(a, th, 180, 6, 40, s);
    const e = fitDragLine(a, pts);
    const last = pts[pts.length - 1];
    rawPerp += perp(last, a, th);
    rawAng += angDiff(Math.atan2(last.y - a.y, last.x - a.x), th);
    if (!e) { nulls++; continue; }
    fitPerp += perp(e, a, th);
    fitAng += angDiff(Math.atan2(e.y - a.y, e.x - a.x), th);
    n++;
  }
  fitPerp /= n; rawPerp /= 200; fitAng /= n; rawAng /= 200;
  console.log(`  (200 次) 端点垂距：稳定后 ${fitPerp.toFixed(2)}px  vs  原始末点 ${rawPerp.toFixed(2)}px  → ${(rawPerp / fitPerp).toFixed(1)}x`);
  console.log(`  (200 次) 方向角误差：稳定后 ${deg(fitAng).toFixed(2)}°  vs  原始末点 ${deg(rawAng).toFixed(2)}°（垂距改善远大于角度改善，因为横向抖动被投影掉了）`);
  console.log(`  (200 次) 被拒绝（退回原始轨迹）${nulls} 次`);
  // 理论值：原始末点垂距 = E|N(0,σ)| = 0.8σ = 4.79px；稳定后 = 主轴角误差 × 长度。
  // 主轴角误差 σ_θ ≈ σ_par·σ_lat/(sqrt(n)·V_par)（噪声与位置的样本协方差 / 沿轴方差），
  // 本例 σ_par≈52、V_par=L²/12=2700、n=41 ⇒ σ_θ≈1.04° ⇒ 180px 上是 3.3px。
  // 即改善倍数 ≈ 2.0x 是这套配置的理论上限，不是实现不够好。
  ok('稳定后端点垂距 ≥1.8x 改善（理论值 2.0x）', fitPerp * 1.8 < rawPerp, `${fitPerp.toFixed(2)} vs ${rawPerp.toFixed(2)}`);
  ok('200 次拖拽没有一次被误拒', nulls === 0, nulls + ' 次');
  // 改善倍数随采样点数上升（σ_θ ∝ 1/sqrt(n)）——这就是 getCoalescedEvents 的价值
  const th2 = 35 * Math.PI / 180;
  const trend = [15, 30, 60, 120].map(n => {
    let fp = 0, rp = 0;
    for (let s = 1; s <= 120; s++) {
      const pts = makeDrag(a, th2, 180, 6, n, s);
      const e = fitDragLine(a, pts), last = pts[pts.length - 1];
      rp += perp(last, a, th2);
      if (e) fp += perp(e, a, th2);
    }
    return `${n}点 ${(rp / fp).toFixed(1)}x`;
  }).join('  ');
  console.log(`  （参考）采样点越多主轴估得越准：${trend}`);
}

console.log('— 3. 长度：投影长度应接近真实长度，且方向恒为正（不会翻到反方向）');
{
  const th = -140 * Math.PI / 180, a = { x: 500, y: 200 };
  for (let s = 1; s <= 50; s++) {
    const e = fitDragLine(a, makeDrag(a, th, 160, 8, 35, s));
    if (!e) { fail++; console.log('  ✗ 意外的 null'); continue; }
    const L = Math.hypot(e.x - a.x, e.y - a.y);
    ok('长度在 120~200 之间', L > 120 && L < 200, L.toFixed(1));
    ok('方向与拖拽同侧（不反向）', angDiff(Math.atan2(e.y - a.y, e.x - a.x), th) < Math.PI / 2,
       deg(angDiff(Math.atan2(e.y - a.y, e.x - a.x), th)).toFixed(1) + '°');
  }
}

console.log('— 4. 退化输入必须返回 null（调用方退回原始轨迹）');
{
  const a = { x: 100, y: 100 };
  ok('空数组 → null', fitDragLine(a, []) === null);
  ok('1 个点 → null', fitDragLine(a, [{ x: 120, y: 120 }]) === null);
  ok('undefined → null', fitDragLine(a, undefined) === null);
  ok('所有点与起点重合 → null', fitDragLine(a, [{ x: 100, y: 100 }, { x: 100, y: 100 }]) === null);
  const ring = [];
  for (let k = 0; k < 24; k++) ring.push({ x: a.x + 40 * Math.cos(k / 24 * 2 * Math.PI), y: a.y + 40 * Math.sin(k / 24 * 2 * Math.PI) });
  ok('各向同性圆环 → null（方向无意义）', fitDragLine(a, ring) === null);
  // 短拖拽 + 大抖动 = 云团接近圆形，方向不可靠
  let shortRej = 0;
  for (let s = 1; s <= 50; s++) if (fitDragLine(a, makeDrag(a, 0.7, 20, 6, 12, s)) === null) shortRej++;
  console.log(`  （参考）20px 拖拽 + σ=6px 抖动：50 次里拒绝 ${shortRej} 次（云团接近圆形时拒绝＝退回原始轨迹，是安全行为）`);
  // 细长拖拽不能被误拒
  let longRej = 0;
  for (let s = 1; s <= 50; s++) if (fitDragLine(a, makeDrag(a, 0.7, 200, 6, 40, s)) === null) longRej++;
  ok('200px 拖拽 + σ=6px 抖动：0 次误拒', longRej === 0, longRej + ' 次');
}

console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'}：${pass} 通过 / ${fail} 失败`);
process.exit(fail ? 1 : 0);
