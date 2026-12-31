// log-report.js —— 把平板传过来的训练日志读成人话（给 AI/自己复盘用）
//   用法: node log-report.js            读 logs/ 下全部日志（按时间排序，去重）
//         node log-report.js <文件.json> 只读某一个
// 零依赖。核心几何直接从 index.html 里抽 CORE 段跑，保证和 App 里的算法一模一样。
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// ---- 抽 CORE ---------------------------------------------------------------
function loadCore() {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const a = html.indexOf('/* ==CORE-START== */');
  const b = html.indexOf('/* ==CORE-END== */');
  if (a < 0 || b < 0) throw new Error('index.html 里找不到 CORE 段标记');
  const sb = { Math, JSON, console };
  vm.createContext(sb);
  vm.runInContext(html.slice(a, b) + '\n;this.CubeCore = CubeCore;', sb);
  return sb.CubeCore;
}
const C = loadCore();

// ---- 读日志 ---------------------------------------------------------------
const LOGDIR = path.join(__dirname, 'logs');
function readAll() {
  const one = process.argv[2];
  if (one) return [{ file: path.basename(one), data: JSON.parse(fs.readFileSync(one, 'utf8')) }];
  if (!fs.existsSync(LOGDIR)) return [];
  return fs.readdirSync(LOGDIR).filter(f => /^cube-log-.*\.json$/.test(f)).sort().map(f => ({
    file: f, data: JSON.parse(fs.readFileSync(path.join(LOGDIR, f), 'utf8'))
  }));
}

const MODE_CN = { daily: '每日', free: '自由', normal: '普通', flash: '闪现', study: '学习' };
const ADV_CN = {
  family: '家族没收敛', farFace: '远面比例不对', closure: '角点没接上', closureAttach: '没贴住给定的面',
  hand: '线条有点毛', fit: '形状不契合', draw: '画法（不像立方体）', good: '这局没问题'
};
const pad = (s, n) => { s = String(s); let w = 0; for (const ch of s) w += ch.charCodeAt(0) > 255 ? 2 : 1; return s + ' '.repeat(Math.max(0, n - w)); };

// ---- 把一局的笔迹还原成屏幕坐标 -------------------------------------------
function segsToScreen(rec, cube) {
  if (!rec.segs || !rec.segs.length || !cube) return null;
  return rec.segs.map(s => ({
    x1: cube.cx + cube.f * s[0], y1: cube.cy + cube.f * s[1],
    x2: cube.cx + cube.f * s[2], y2: cube.cy + cube.f * s[3]
  }));
}

// ---- 主流程 ---------------------------------------------------------------
const files = readAll();
if (!files.length) { console.log('logs/ 里还没有日志。先在平板上点「传过去」。'); process.exit(0); }

const all = [];
const seen = new Set();
for (const f of files) {
  for (const r of (f.data.records || [])) {
    // 每次「传过去」发的都是本机全部记录的**快照**，所以同一个文件之间会重复。
    // 按 (时间戳|题号) 去重，只留第一次见到的（保留最新那份的字段，因为后传的带笔迹）。
    const key = r.ts + '|' + r.seed;
    const old = all.find(x => x.ts === r.ts && x.seed === r.seed);
    if (old) { Object.assign(old, r); continue; }   // 后传的版本覆盖先前的（补上 segs/wh/k）
    seen.add(key);
    all.push(Object.assign({ _file: f.file }, r));
  }
}
all.sort((a, b) => a.ts - b.ts);

console.log('╔══════════════════════════════════════════════════════════════════╗');
console.log('║  立方体挑战 · 训练日志复盘                                        ║');
console.log('╚══════════════════════════════════════════════════════════════════╝');
console.log(`${files.length} 个日志文件 · ${all.length} 局 · ${new Date(all[0].ts).toLocaleString('zh-CN')} → ${new Date(all[all.length - 1].ts).toLocaleString('zh-CN')}`);

const counted = all.filter(r => r.mode !== 'study');
// 自由模式没有标准答案（分数 = 反推一个最接近笔迹的立方体后的自洽分），
// 不能和有标准答案的普通/每日/闪现混在一个平均里 —— 会让人以为「自由模式画得更好」。
const standard = counted.filter(r => r.mode !== 'free');
const freeOnly = counted.filter(r => r.mode === 'free');
const avgOf = (list, k) => list.length ? (list.reduce((s, r) => s + (r[k] || 0), 0) / list.length).toFixed(1) : '—';
console.log(`\n【有标准答案的模式】${standard.length} 局 · 平均 ${avgOf(standard, 'total')} 分`);
for (const m of ['normal', 'daily', 'flash']) {
  const g = standard.filter(r => r.mode === m);
  if (!g.length) continue;
  const avg = k => (g.reduce((s, r) => s + (r[k] || 0), 0) / g.length).toFixed(0);
  console.log(`  ${pad(MODE_CN[m], 6)} ${g.length} 局 · 总分 ${pad(avg('total'), 4)} · 家族 ${pad(avg('family'), 4)} · 远面 ${pad(avg('farFace'), 4)} · 闭合 ${pad(avg('closure'), 4)}`);
}
if (freeOnly.length) {
  const avg = k => (freeOnly.reduce((s, r) => s + (r[k] || 0), 0) / freeOnly.length).toFixed(0);
  console.log(`\n【自由模式 · 自洽分】${freeOnly.length} 局 · 平均 ${avg('total')} 分（只和自由模式自己比，不混进上面的平均）`);
  console.log(`  形状契合 ${avg('fit')} · 家族 ${avg('family')} · 远面 ${avg('farFace')} · 闭合 ${avg('closure')}`);
}

// 毛病统计：哪个「最该修的一处」出现得最多 —— 这就是下一步该练的东西
const tally = {};
counted.forEach(r => { if (r.adv) tally[r.adv] = (tally[r.adv] || 0) + 1; });
const top = Object.entries(tally).sort((a, b) => b[1] - a[1]);
if (top.length) {
  console.log(`\n【反复出现的毛病】${top.map(([k, v]) => `${ADV_CN[k] || k} ${v} 次`).join(' · ')}`);
  console.log(`  ⇒ 下一阶段只修一处：${ADV_CN[top[0][0]] || top[0][0]}`);
}

// 趋势：有标准答案的局和自由模式（自洽分）各看各的，不跨口径比
function printTrend(list, label) {
  if (list.length < 4) return;
  const half = Math.floor(list.length / 2);
  const a1 = list.slice(0, half).reduce((s, r) => s + r.total, 0) / half;
  const a2 = list.slice(half).reduce((s, r) => s + r.total, 0) / (list.length - half);
  console.log(`\n【趋势 · ${label}】前半 ${a1.toFixed(1)} → 后半 ${a2.toFixed(1)} 分  (${a2 > a1 ? '在进步 +' : '在退步 '}${(a2 - a1).toFixed(1)})`);
}
printTrend(standard, '有标准答案');
printTrend(freeOnly, '自由模式 · 自洽分');

// 逐局明细（有笔迹的还能把「哪一笔错、错在哪」算出来）
console.log('\n【逐局明细】');
let n = 0;
for (const r of all) {
  n++;
  const head = `#${pad(n, 3)} ${new Date(r.ts).toLocaleString('zh-CN')} ${pad(MODE_CN[r.mode] || r.mode, 5)} ` +
    `总分 ${pad(r.total, 4)} 家族 ${pad(r.family, 4)} 远面 ${pad(r.farFace, 4)} 闭合 ${pad(r.closure, 4)}` +
    (typeof r.fit === 'number' ? ` 形状 ${pad(r.fit, 4)}` : '') + (typeof r.straight === 'number' ? ` 线干净 ${pad(r.straight, 4)}` : '');
  console.log(head);
  console.log(`     最该修: ${ADV_CN[r.adv] || r.adv || '—'}   题号 seed ${r.seed}`);

  if (!r.segs || !r.segs.length) { console.log('     （这局没存笔迹——是加笔迹之前的老记录）'); continue; }

  const wh = r.wh || [840, 590];
  // 重建题面必须带上当时的设置（记录里没有这些字段的老日志 → 尝试用默认值）。
  // persp 决定 dist 区间与 farMax，angle 决定常规/混合/刁钻，cubeLock 决定能不能是长方体。
  // faceRect 是新版才有的字段：只有明确存了 true 的局才按「近面任意矩形」重建；
  // 旧记录没有这个字段，继续走旧的近方形长方体路径，保证旧日志能原样重画。
  const L = (C.PERSP_LEVELS && C.PERSP_LEVELS[r.persp]) || C.PERSP_LEVELS.mid;
  const params = r.mode === 'free' ? null : C.makeParams(r.seed, wh[0], wh[1], {
    distRange: [L.lo, L.hi], farMax: L.farMax,
    angle: r.angle || 'std',
    cubeLock: r.cubeLock === true,
    faceRect: r.faceRect === true
  });
  const cube = params ? C.buildCube(params, wh[0], wh[1]) : null;
  const segs = segsToScreen(r, cube);
  console.log(`     画了 ${r.segs.length} 笔 · 画布 ${wh[0]}x${wh[1]}` +
    (typeof r.k === 'number' ? ` · 反推视距 ${(1 / r.k).toFixed(1)} 倍半棱长` : ''));

  if (cube && segs) {
    const res = C.score(segs, cube, {});
    const fam = ['宽', '高', '深'];
    console.log('     三族方向偏差: ' + res.counts.map((c, i) => `${fam[i]} ${c}条/${(res.famErr[i] || 0).toFixed(1)}°`).join('  '));
    if (res.worstSeg >= 0) {
      const s = segs[res.worstSeg];
      console.log(`     最歪的一笔: 第 ${res.worstSeg + 1} 笔  (屏幕 ${Math.round(s.x1)},${Math.round(s.y1)} → ${Math.round(s.x2)},${Math.round(s.y2)})  偏差 ${(res.segErr[res.worstSeg] || 0).toFixed(1)}°`);
    }
  } else if (r.mode === 'free') {
    console.log('     （自由模式的题面靠反推，报告里只列分数；要看图请在本机重画）');
  }
}
console.log('\n提示：学习模式与练习轮不计分，所以它们的记录不会出现在「计分局」统计里。');
