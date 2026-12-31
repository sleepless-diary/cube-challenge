'use strict';
/**
 * probe_perfect.js —— 找出「完美答案拿不到满分」的题面。
 *
 * 背景：真机/冒烟测试里偶发「满分答案只有 79 分」，掉的是 farFace（远面比例）那一项。
 * 做法：抽出 index.html 的 CORE，扫一大批 seed，每道题都拿**标准答案自己的 12 条棱**
 * 去打分 —— 这必然是满分才对。凡是 total < 99 的，就是暴露出 bug 的题面。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const START = '/* ==CORE-START== */', END = '/* ==CORE-END== */';
const a = html.indexOf(START), b = html.indexOf(END);
if (a < 0 || b < 0) { console.error('抽不到内核'); process.exit(1); }
const sandbox = { console, Math, isFinite, isNaN, Infinity, NaN, parseFloat, parseInt };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(html.slice(a + START.length, b), sandbox);
const C = sandbox.CubeCore;

const W = 840, H = 590;
const LEVELS = { weak: [9.0, 13.0, 0.90], mid: [4.2, 8.8, 0.80], strong: [2.5, 4.2, 0.80] };
const lv = LEVELS[process.argv[2] || 'mid'];
// cubeLock 必须跟界面的真实默认一致：菜单默认是「不限 · 可以画成长方体」⇒ false。
// 第一版探针传了 true（严格正方体），20000 道全满分、一个 bug 都没复现出来 —— 就是这个原因。
const cubeLock = (process.argv[3] !== 'cuboid');

let checked = 0, bad = [];
for (let seed = 1; seed <= 20000; seed++) {
  const p = C.makeParams(seed, W, H, { distRange: [lv[0], lv[1]], farMax: lv[2], cubeLock: cubeLock });
  const cube = C.buildCube(p, W, H);
  if (!cube) continue;
  checked++;
  const r = C.score(C.idealStrokes(cube), cube, {});
  if (r.total < 99.5) {
    bad.push({
      seed, total: +r.total.toFixed(2),
      fam: +r.family.toFixed(1), far: +r.farFace.toFixed(1), clo: +r.closure.toFixed(1),
      farRatio: +cube.farRatio.toFixed(4),
      edges: p.edges ? p.edges.map(function (v) { return +v.toFixed(3); }) : null,
      depthFamily: cube.depthFamily,
      dist: +p.dist.toFixed(3),
      yaw: +p.yaw.toFixed(3), pitch: +p.pitch.toFixed(3), roll: +p.roll.toFixed(3)
    });
  }
}

console.log(`档位=${process.argv[2] || 'mid'}  cubeLock=${cubeLock}  检查了 ${checked} 道题，满分异常 ${bad.length} 道  (${(bad.length / checked * 100).toFixed(2)}%)`);
console.log('worst total:', bad.length ? Math.min.apply(null, bad.map(x => x.total)) : '—');
console.log('\n--- 前 15 个 ---');
bad.slice(0, 15).forEach(x => console.log(JSON.stringify(x)));

// 按 farRatio 分桶，看看是不是和远近面比例有关
if (bad.length) {
  const bins = {};
  bad.forEach(x => { const k = (Math.floor(x.farRatio * 10) / 10).toFixed(1); bins[k] = (bins[k] || 0) + 1; });
  console.log('\n--- 坏题按 farRatio 分桶 ---');
  Object.keys(bins).sort().forEach(k => console.log(`  ${k}: ${bins[k]}`));
}
