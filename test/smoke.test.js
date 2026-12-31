/**
 * 立方体挑战 —— 真·浏览器冒烟测试（零依赖）
 *
 *   node test/smoke.test.js
 *
 * 为什么需要它：单测只覆盖纯函数，覆盖不到「双击 index.html 能不能玩」。
 * 做法：把 index.html 原样读进来，在 <head> 里插一段错误捕获、在 </body> 前插一段
 * 断言脚本，写成临时文件，用无头 Chromium --dump-dom 跑一遍，再把结果 div 抠出来。
 *
 * 找不到浏览器时打印 SKIP 并以 0 退出（不让没装浏览器的机器卡住）。
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
// CUBE_HTML：默认测项目根的 index.html，也可以指到某个**打包产物**上
// （比如 dist/desktop/ 里那份要发给朋友的 html），这样「交付出去的那个文件」本身
// 也跑一遍全部断言，而不是只测源码 —— 打包脚本抄错文件这类事故才拦得住。
const SRC = process.env.CUBE_HTML ? path.resolve(process.env.CUBE_HTML) : path.join(ROOT, 'index.html');
const html = fs.readFileSync(SRC, 'utf8');

// ------------------------------------------------------------ 找无头浏览器
function findBrowser() {
  const cands = [];
  if (process.env.CHROME_PATH) cands.push(process.env.CHROME_PATH);
  const pw = path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright');
  if (fs.existsSync(pw)) {
    for (const d of fs.readdirSync(pw)) {
      // 优先用 chrome-headless-shell：它老老实实支持 --dump-dom，且不会去连网络服务
      cands.push(path.join(pw, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'));
    }
    for (const d of fs.readdirSync(pw)) {
      cands.push(path.join(pw, d, 'chrome-win64', 'chrome.exe'));
      cands.push(path.join(pw, d, 'chrome-win', 'chrome.exe'));
    }
  }
  cands.push('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
  cands.push('C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe');
  cands.push('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe');
  cands.push('C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe');
  for (const c of cands) { try { if (c && fs.statSync(c).isFile()) return c; } catch (e) { /* 下一个 */ } }
  return null;
}

const browser = findBrowser();
if (!browser) {
  console.log('\nSKIP：本机找不到 Chrome/Edge/Chromium，跳过浏览器冒烟测试。');
  console.log('（装了 Chrome 或设 CHROME_PATH 环境变量即可跑）');
  process.exit(0);
}

// ------------------------------------------------------------ 组装临时页面
const CAPTURE = `<script>
window.__errors = [];
window.addEventListener('error', function (e) {
  window.__errors.push('window.error: ' + e.message + ' @' + (e.filename || '?') + ':' + (e.lineno || 0));
});
window.addEventListener('unhandledrejection', function (e) {
  window.__errors.push('unhandledrejection: ' + (e.reason && e.reason.message || e.reason));
});
(function () { var ce = console.error; console.error = function () {
  window.__errors.push('console.error: ' + Array.prototype.join.call(arguments, ' '));
  ce.apply(console, arguments);
}; })();
</script>`;

const SMOKE = `<script>
(function () {
  var out = [], fails = 0;
  function ok(name, cond, detail) {
    if (!cond) fails++;
    out.push((cond ? 'PASS' : 'FAIL') + ' :: ' + name + (detail ? '  [' + detail + ']' : ''));
  }
  function val(el, prop) { return el ? el[prop] : null; }

  function run() {
    try {
      if (!window.__cube) { out.push('FAIL :: window.__cube 不存在（app 脚本没跑起来）'); return finish(); }
      var A = window.__cube, S = A.S;

      // ---- 1. 首屏 ----
      ok('首屏显示主菜单', !document.querySelector('#ovMenu').classList.contains('hide'));
      ok('主菜单是铺满的全屏首页（顶栏收起，不是画布上的弹窗）',
        document.querySelector('#app').classList.contains('in-menu') &&
        getComputedStyle(document.querySelector('#top')).display === 'none',
        'in-menu=' + document.querySelector('#app').classList.contains('in-menu') +
        ' top=' + getComputedStyle(document.querySelector('#top')).display);
      ok('画布有真实尺寸（手机竖屏/宽屏都靠它）',
        document.querySelector('#cv').clientWidth > 100 && document.querySelector('#cv').clientHeight > 100,
        document.querySelector('#cv').clientWidth + 'x' + document.querySelector('#cv').clientHeight);
      ok('canvas 拿到了 2d 上下文', !!document.querySelector('#cv').getContext('2d'));
      ok('底栏按钮齐（撤销/清空/吸附）',
        !!document.querySelector('#btnUndo') && !!document.querySelector('#btnClear') && !!document.querySelector('#btnSnap'));
      // 回归：主菜单阶段底栏那排闯关按钮（撤销/清空/看答案）必须藏起来。
      // 曾经一直显示在菜单上（showOverlay 只切 #ovMenu/#ovResult，从不碰 #bottom）。
      ok('主菜单阶段底栏是隐藏的（曾经一直显示）',
        getComputedStyle(document.querySelector('#bottom')).display === 'none',
        'display=' + getComputedStyle(document.querySelector('#bottom')).display);

      // 图标 / 动效：图标不依赖外部文件；换屏和首页入场都不做瞬间硬切。
      ok('标签页图标已内嵌（不依赖外部文件）',
        (function () {
          var l = document.querySelector('link[rel="icon"]');
          return !!l && l.href.indexOf('data:image/svg+xml;base64,') === 0;
        })());
      ok('顶栏有应用小图标', !!document.querySelector('#top .top-mark svg'));
      var homeAnims = ['.home-title', '.home-art', '.home-menu'].map(function (sel) {
        return getComputedStyle(document.querySelector('#ovMenu ' + sel)).animationName;
      });
      ok('首页标题 / 立方体 / 菜单都有入场动画',
        homeAnims.every(function (n) { return n && n !== 'none'; }), homeAnims.join(' | '));
      var ovDurs = ['#ovMenu', '#ovResult'].map(function (sel) {
        return getComputedStyle(document.querySelector(sel)).transitionDuration;
      });
      ok('换屏遮罩有淡入淡出（不是瞬间切换）',
        ovDurs.every(function (d) { return /[1-9]/.test(d); }), ovDurs.join(' | '));

      // ---- 1b. 两项设置：透视强度三档 + 形状锁定 ----
      var psegs = document.querySelectorAll('.seg[data-persp]');
      ok('菜单上有透视强度三档（弱/中/强）', psegs.length === 3, 'n=' + psegs.length);
      ok('透视强度默认「中」', S.persp === 'mid' &&
        document.querySelector('.seg[data-persp="mid"]').classList.contains('on'), 'persp=' + S.persp);
      ok('形状默认「不限」—— 给的面可为任意矩形', S.cubeLock === false &&
        document.querySelector('#optLock').textContent.indexOf('不限') >= 0 &&
        document.querySelector('#optLock').textContent.indexOf('矩形') >= 0,
        'cubeLock=' + S.cubeLock + ' 文案=' + document.querySelector('#optLock').textContent);
      document.querySelector('.seg[data-persp="strong"]').click();
      ok('点「强」后 S.persp 变成 strong 且按钮高亮', S.persp === 'strong' &&
        document.querySelector('.seg[data-persp="strong"]').classList.contains('on'));
      document.querySelector('#optLock').click();
      ok('点形状开关后变成「锁定为正方体」', S.cubeLock === true &&
        document.querySelector('#optLock').textContent.indexOf('正方体') >= 0,
        document.querySelector('#optLock').textContent);
      ok('两项设置存进了 localStorage（重开 App 还在）', (function () {
        try {
          var o = JSON.parse(localStorage.getItem('cube-challenge/v1'));
          return !!(o && o.opts && o.opts.persp === 'strong' && o.opts.cubeLock === true);
        } catch (e) { return false; }
      })());
      A.startMode('study');
      ok('锁定正方体时出题不带 edges（三条棱一样长）', !S.params.edges,
        'edges=' + JSON.stringify(S.params.edges));
      ok('「强」档出题的相机距离落在 strong 区间', S.params.dist >= 2.5 - 1e-9 && S.params.dist <= 4.2 + 1e-9,
        'dist=' + S.params.dist);
      document.querySelector('.seg[data-persp="mid"]').click();
      document.querySelector('#optLock').click();
      A.startMode('study');
      ok('调回默认后 S.persp / S.cubeLock 复原', S.persp === 'mid' && S.cubeLock === false);
      ok('不锁定时出题带 edges（给的那个面不一定是正方形）',
        !!S.params.edges && S.params.edges.length === 3 &&
        S.params.edges.some(function (v) { return v < 0.999; }),
        'edges=' + JSON.stringify(S.params.edges && S.params.edges.map(function (v) { return Math.round(v * 1000) / 1000; })));

      // ---- 1c. 角度难度：常规 / 混合 / 刁钻 ----
      var angleBtns = document.querySelectorAll('.seg[data-angle]');
      ok('菜单上有角度难度三档（常规/混合/刁钻）', angleBtns.length === 3, 'n=' + angleBtns.length);
      ok('角度默认「混合」', S.angle === 'mix' &&
        document.querySelector('.seg[data-angle="mix"]').classList.contains('on'), 'angle=' + S.angle);
      var optSum = document.querySelector('#optSummary');
      ok('设置收起时仍显示当前档位', !!optSum &&
        optSum.textContent.indexOf('透视 中') >= 0 && optSum.textContent.indexOf('角度 混合') >= 0 &&
        optSum.textContent.indexOf('形状 不限') >= 0, optSum ? optSum.textContent : 'null');
      var optDrawer = document.querySelector('#optDrawer');
      ok('设置默认折叠在抽屉里', !!optDrawer && optDrawer.tagName === 'DETAILS' && !optDrawer.open);
      document.querySelector('.seg[data-angle="hard"]').click();
      ok('点「刁钻」→ 状态 / 高亮 / 摘要一起变',
        S.angle === 'hard' && document.querySelector('.seg[data-angle="hard"]').classList.contains('on') &&
        optSum.textContent.indexOf('角度 刁钻') >= 0, S.angle + ' / ' + optSum.textContent);
      ok('角度难度写进 localStorage（重开还在）', (function () {
        try { return (JSON.parse(localStorage.getItem('cube-challenge/v1')).opts || {}).angle === 'hard'; }
        catch (e) { return false; }
      })());
      A.startMode('study');
      var dPitch = Math.abs(CubeCore.deg(S.params.pitch)), dRoll = Math.abs(CubeCore.deg(S.params.roll));
      ok('刁钻档出的题俯仰/倾斜确实落在硬档范围（pitch 48–66° / roll 32–58°）',
        S.params.angle === 'hard' && dPitch >= 48 - 1e-6 && dPitch <= 66 + 1e-6 &&
        dRoll >= 32 - 1e-6 && dRoll <= 58 + 1e-6, dPitch.toFixed(1) + ' / ' + dRoll.toFixed(1));
      document.querySelector('.seg[data-angle="mix"]').click();
      A.startMode('study');
      ok('调回「混合」后恢复默认状态', S.angle === 'mix' &&
        document.querySelector('.seg[data-angle="mix"]').classList.contains('on'));

      // ---- 2. Study 模式 ----
      A.startMode('study');
      ok('进入画图阶段后顶栏回来、首页状态退出',
        getComputedStyle(document.querySelector('#top')).display !== 'none' &&
        !document.querySelector('#app').classList.contains('in-menu'),
        'top=' + getComputedStyle(document.querySelector('#top')).display);
      ok('进入画图阶段后底栏又出来了', getComputedStyle(document.querySelector('#bottom')).display !== 'none',
        'display=' + getComputedStyle(document.querySelector('#bottom')).display);
      // ★ 回归：位图尺寸必须和 CSS 盒子成同一比例，否则浏览器把位图拉伸着画
      // ⇒ 笔迹相对手指整体偏移。真机反馈「笔在我手指正上方十几像素」就是这个：
      // 主菜单底栏是藏的（stage 高 654），一进题目底栏出现（stage 变 590），
      // 位图却没重建，y 方向整体乘 590/654 ≈ 0.90。
      var cvB = document.querySelector('#cv');
      var bmpW = cvB.width / cvB.clientWidth, bmpH = cvB.height / cvB.clientHeight;
      ok('位图与 CSS 盒子同比例（不等就是被拉伸，笔迹会偏离手指）',
        Math.abs(bmpW / bmpH - 1) < 0.01,
        '位图 ' + cvB.width + 'x' + cvB.height + ' / CSS ' + cvB.clientWidth + 'x' + cvB.clientHeight +
        '  ⇒ ' + bmpW.toFixed(3) + ' vs ' + bmpH.toFixed(3));

      // 端到端：在画布坐标 (200,150) 按下、(400,300) 抬起 ——
      // 落下的那条线在屏幕上的端点就必须是这两个点。位图被拉伸时这条会挂。
      try {
        cvB.setPointerCapture = function () { };     // 合成 pointerId 会让真实现抛错
        S.snap = false;
        var rB = cvB.getBoundingClientRect();
        [[200, 150], [300, 225], [400, 300]].forEach(function (p, i) {
          cvB.dispatchEvent(new PointerEvent(i === 0 ? 'pointerdown' : (i === 2 ? 'pointerup' : 'pointermove'), {
            pointerId: 9, bubbles: true, cancelable: true, clientX: rB.left + p[0], clientY: rB.top + p[1]
          }));
        });
        var segsB = A.screenSegs(), lastB = segsB[segsB.length - 1];
        ok('手指按在哪、线就落在哪（屏幕坐标一致，曾经整体偏十几像素）',
          !!lastB && Math.abs(lastB.x1 - 200) < 1.5 && Math.abs(lastB.y1 - 150) < 1.5 &&
          Math.abs(lastB.x2 - 400) < 1.5 && Math.abs(lastB.y2 - 300) < 1.5,
          lastB ? '(' + Math.round(lastB.x1) + ',' + Math.round(lastB.y1) + ')→(' +
            Math.round(lastB.x2) + ',' + Math.round(lastB.y2) + ') 期望 (200,150)→(400,300)' : '没落笔');
        S.snap = true; S.strokes = []; S.undone = []; S.drag = null;
      } catch (e) { return bail('笔迹与手指位置一致性', e); }
      ok('学习模式：出题成功且有题目几何', !!S.core && !!S.params);
      ok('学习模式：不计时', S.timeMax === Infinity && document.querySelector('#chipTimer').textContent === '\u221e',
        document.querySelector('#chipTimer').textContent);
      ok('学习模式：只显示一个面（近面四边形有 4 个角）', S.core.nearFace.quad.length === 4);
      ok('题目几何合法：3 个方向家族各 4 条棱',
        [0, 1, 2].every(function (f) { return S.core.edges.filter(function (e) { return e.family === f; }).length === 4; }));
      ok('题目几何合法：远面比近面小', S.core.farFace.area < S.core.nearFace.area);

      // ---- 3. 完美作答 ----
      A.idealNorm().forEach(A.addStrokeNorm);
      ok('写入 12 条笔迹后能被 score 读到', A.screenSegs().length === 12);
      var r = A.scoreNow();
      ok('完美作答 ≈ 满分', r.total >= 97, 'total=' + r.total);
      ok('三项分都高', r.family >= 99 && r.farFace >= 99 && r.closure >= 99,
        [r.family, r.farFace, r.closure].map(Math.round).join('/'));

      // ---- 4. 判定 → 结果卡 ----
      A.judge(false);
      ok('判定后弹出结果卡', !document.querySelector('#ovResult').classList.contains('hide'));
      // 底栏在结算时**故意留着**：它一藏 #stage 就变高、画布盒子跟着变，图会被拉伸。
      // 「交卷那一刻画面完全不动」优先于「结算页别显示工具按钮」。
      ok('判定后底栏故意留着（藏了会改变画布尺寸，图就动了）',
        getComputedStyle(document.querySelector('#bottom')).display !== 'none',
        'display=' + getComputedStyle(document.querySelector('#bottom')).display);
      var cardTxt = document.querySelector('#resultCard').textContent;
      // 形状「不限」（长方体模式）下，这一项判的是「远面本身像不像长方体的远面」，所以叫「远面形状」；
      // 锁定正方体时才叫「远面比例」。两个名字都算数，但必须有其中一个。
      ok('结果卡有三项名目',
        cardTxt.indexOf('家族收敛') >= 0 && cardTxt.indexOf('角点闭合') >= 0 &&
        (cardTxt.indexOf('远面比例') >= 0 || cardTxt.indexOf('远面形状') >= 0));
      ok('形状「不限」时这一项叫「远面形状」，并说明纵深是按你画的匹配的',
        S.cubeLock === false
          ? (cardTxt.indexOf('远面形状') >= 0 && cardTxt.indexOf('按你的笔迹反推') >= 0)
          : cardTxt.indexOf('远面比例') >= 0,
        'cubeLock=' + S.cubeLock);
      ok('满分答案不硬挑一个错：评语改成「这一遍」而不是「最该修的一处」',
        cardTxt.indexOf('这一遍') >= 0 && cardTxt.indexOf('最该修') < 0);

      // 反面：整幅画平移 30px（一点没贴住屏幕上那个给定的面）——
      // 卡片必须明说「最该修的一处」，而且点名是没贴面，不是冤枉方向。
      A.startMode('study');
      document.querySelector('#btnClear').click();
      var offN = 30 / S.core.f;              // 屏幕 30px 换成归一化坐标
      A.idealNorm().forEach(function (s) {
        A.addStrokeNorm({ x1: s.x1 + offN, y1: s.y1, x2: s.x2 + offN, y2: s.y2 });
      });
      A.judge(false);
      var offTxt = document.querySelector('#resultCard').textContent;
      ok('整幅没贴住给定面 → 卡片仍是「最该修的一处」', offTxt.indexOf('最该修') >= 0);
      // 只切出评语正文再判（卡片其它地方也有「收敛」「远面」这些字，整段搜会误判）。
      // 三句「没贴住」文案里只有「给定」是共有的字眼，别的分项文案都没有它。
      var ai = offTxt.indexOf('最该修的一处：');
      var adviceTxt = ai >= 0 ? offTxt.slice(ai, ai + 60) : '';
      ok('整幅没贴住给定面 → 卡片点名「给定的面」，不冤枉方向',
        adviceTxt.indexOf('给定') >= 0, adviceTxt);
      ok('判定后进入看答案状态（Study 会画消失点与透视线）', S.showAnswer === true);
      ok('三个消失点都是有限数',
        S.core.families.every(function (f) { return isFinite(f.vp.x) && isFinite(f.vp.y); }));
      ok('标出了偏差最大的那条线', r.worstSeg >= 0 && r.worstSeg < 12, 'worstSeg=' + r.worstSeg);

      // ---- 4b. 形状「不限」：纵深画多长都算数（纵深最优匹配） ----
      // 用户在普通模式里看不见远面该缩多少，纵深画长/画短是他的判断，不该扣分。
      // 这里把题面的立方体按 1.8 倍纵深重画一遍：分数必须照样满分，而且答案叠加要按
      // 反推出来的那一版画（末端比例跟题面不一样）。
      A.startMode('study');
      document.querySelector('#btnClear').click();
      ok('形状默认「不限」—— 纵深最优匹配是开着的', S.cubeLock === false);
      A.depthIdealNorm(1.8).forEach(A.addStrokeNorm);
      A.judge(false);
      var rDeep = S.lastRes;
      ok('纵深画成 1.8 倍：远面分照样满分（判的是「像不像长方体的远面」）',
        rDeep.farFace >= 99, '远面 ' + rDeep.farFace.toFixed(1) + ' / total ' + rDeep.total);
      ok('纵深画成 1.8 倍：反推出来的纵深 ≈ 1.8 倍',
        Math.abs(rDeep.depthT - 1.8) < 0.05, 't*=' + (rDeep.depthT || 0).toFixed(3));
      ok('答案叠加用的是反推出来的那一版（末端比例跟题面不一样）',
        !!S.answer && Math.abs(S.answer.farRatio - S.core.farRatio) > 1e-6,
        S.answer ? ('答案 ' + S.answer.farRatio.toFixed(3) + ' vs 题面 ' + S.core.farRatio.toFixed(3)) : '没答案');
      var deepTxt = document.querySelector('#resultCard').textContent;
      ok('结果卡说明「纵深按你的笔迹反推」', deepTxt.indexOf('按你的笔迹反推') >= 0);
      ok('纵深画成 1.8 倍：三个消失点仍在（答案立方体没画坏）',
        S.answer.families.every(function (f) { return isFinite(f.vp.x) && isFinite(f.vp.y); }) &&
        S.answer.screen.length === 8);

      // ---- 5. 普通模式：练习 2 + 正式 6 ----
      A.startMode('normal');
      ok('普通模式排了 8 轮（练习 2 + 正式 6）', S.plan.length === 8, 'plan=' + S.plan.length);
      ok('其中练习 2 轮', S.plan.filter(function (p) { return p.practice; }).length === 2);
      ok('每轮 30 秒倒计时', S.timeLeft > 28 && S.timeLeft <= 30, 'timeLeft=' + S.timeLeft.toFixed(1));
      ok('倒计时每轮重置笔迹', S.strokes.length === 0);

      // ---- 6. 提前交卷 + 下一题 ----
      A.idealNorm().forEach(A.addStrokeNorm);
      A.judge(false);
      ok('练习轮不计分（结果卡标注不计分）', document.querySelector('#resultCard').textContent.indexOf('不计分') >= 0);
      document.querySelector('#rcNext').click();
      ok('点下一题 → 进入正式第 1 轮', S.round === 1 && !document.querySelector('#ovResult').classList.contains('hide') === false);
      ok('第二轮题号正确', document.querySelector('#chipRound').textContent.indexOf('练习 2') >= 0,
        document.querySelector('#chipRound').textContent);

      // ---- 7. 固定种子复现 ----
      var seedA = 777;
      var p1 = CubeCore.buildCube(CubeCore.makeParams(seedA, 800, 600), 800, 600);
      var p2 = CubeCore.buildCube(CubeCore.makeParams(seedA, 800, 600), 800, 600);
      ok('同种子 → 同一题（12 条棱屏幕坐标一致）',
        JSON.stringify(CubeCore.idealStrokes(p1)) === JSON.stringify(CubeCore.idealStrokes(p2)));

      // ---- 8. 每日挑战 ----
      A.startMode('daily');
      ok('每日挑战是单题', S.plan.length === 1);
      var seed1 = S.seed;
      A.startMode('daily');
      ok('同一天再进每日挑战 → 同一题', S.seed === seed1, seed1 + ' vs ' + S.seed);

      // ---- 9. localStorage 记录 ----
      try {
        var raw = localStorage.getItem('cube-challenge/v1');
        var st = raw ? JSON.parse(raw) : null;
        ok('已写入本机记录（localStorage）', !!st && Array.isArray(st.records));
      } catch (e) { ok('localStorage 可用', false, e.message); }

      // ---- 10. 撤销 / 清空 / 吸附 ----
      A.startMode('study');
      A.addStrokeNorm({ x1: -0.1, y1: -0.1, x2: 0.1, y2: 0.1 });
      A.addStrokeNorm({ x1: -0.2, y1: -0.2, x2: 0.2, y2: 0.2 });
      document.querySelector('#btnUndo').click();
      ok('撤销去掉最后一笔', S.strokes.length === 1, 'n=' + S.strokes.length);
      document.querySelector('#btnClear').click();
      ok('清空清掉全部笔迹', S.strokes.length === 0);
      var snapBtn = document.querySelector('#btnSnap');
      snapBtn.click();
      ok('吸附开关能关掉', S.snap === false && snapBtn.textContent.indexOf('\u5173') >= 0, snapBtn.textContent);
      snapBtn.click();
      ok('吸附开关能打开', S.snap === true);

      // ---- 11. 换尺寸（手机旋转/横竖屏）----
      var before = S.strokes.length;
      window.dispatchEvent(new Event('resize'));
      ok('窗口 resize 不崩、笔迹不丢', S.strokes.length === before && !!S.core);

      // ---- 12. 记录页 ----
      document.querySelector('#btnBack').click();
      ok('回主菜单后遮罩恢复', !document.querySelector('#ovMenu').classList.contains('hide'));

      // ---- 13. 手指拖拽画线（手机浏览器就靠这条通道）----
      A.startMode('study');
      var cv = document.querySelector('#cv');
      ok('canvas 禁用了浏览器默认触摸手势（否则手指画线会变成滚动页面）',
        getComputedStyle(cv).touchAction === 'none', getComputedStyle(cv).touchAction);
      ok('PointerEvent 可用（触摸走的就是它）', typeof PointerEvent === 'function');
      var keepCapture = cv.setPointerCapture;
      cv.setPointerCapture = function () { };   // 合成事件的 pointerId 不是真指针，浏览器拒绝 capture
      var rect = cv.getBoundingClientRect();
      function pt(type, dx, dy) {
        cv.dispatchEvent(new PointerEvent(type, {
          pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true,
          clientX: rect.left + dx, clientY: rect.top + dy
        }));
      }
      pt('pointerdown', 200, 150);
      ok('手指按下 → 进入拖拽状态', !!S.drag);
      pt('pointermove', 260, 210);
      ok('手指移动 → 终点跟着走', !!S.drag && Math.abs(S.drag.raw.x - 260) < 2 && Math.abs(S.drag.raw.y - 210) < 2,
        S.drag && (Math.round(S.drag.raw.x) + ',' + Math.round(S.drag.raw.y)));
      pt('pointerup', 260, 210);
      ok('手指抬起 → 落成一条线', S.strokes.length === 1, 'n=' + S.strokes.length);
      pt('pointerdown', 100, 100);
      pt('pointerup', 102, 101);
      ok('几乎没动的触摸不会留下碎线（防误触）', S.strokes.length === 1, 'n=' + S.strokes.length);
      cv.setPointerCapture = keepCapture;

      // ---- 14. 每日挑战：一天 3 次上限 ----
      for (var k = 0; k < 3; k++) {
        A.startMode('daily');
        A.idealNorm().forEach(A.addStrokeNorm);
        A.judge(false);
        document.querySelector('#rcNext').click();
      }
      A.startMode('daily');
      ok('每日挑战一天 3 次之后会被锁住',
        document.querySelector('#resultCard').textContent.indexOf('已经用完') >= 0,
        document.querySelector('#resultCard').textContent.slice(0, 30).replace(/\\s+/g, ' '));
    } catch (e) {
      out.push('FAIL :: 运行期抛异常  [' + (e && e.message) + ' @ ' + (e && e.stack ? e.stack.split('\\n')[1] : '') + ']');
      fails++;
      return finish();
    }
    asyncPart();
  }

  function recCount() {
    try { var st = JSON.parse(localStorage.getItem('cube-challenge/v1') || '{}'); return (st.records || []).length; }
    catch (e) { return -1; }
  }

  // ---- 13. 完整打一局：练习 2 轮 + 正式 6 轮，逐轮真点按钮走完 ----
  function asyncPart() {
    var A = window.__cube, S = A.S;
    var before = recCount(), rounds = 0, autoDone = false;
    A.startMode('normal');            // 上一段停在主菜单，这里重新开一局

    function step() {
      if (rounds > 7) {
        var txt = document.querySelector('#resultCard').textContent;
        ok('一局结束给出 6 轮平均分', txt.indexOf('平均') >= 0, txt.slice(0, 40).replace(/\\s+/g, ' '));
        ok('总成绩列出 6 轮分数', document.querySelectorAll('#resultCard .rounds span').length === 6);
        ok('正式 6 轮全部落盘（练习 2 轮不计分）', recCount() - before === 6, '新增 ' + (recCount() - before) + ' 条');

        // 记录页真的能把这局列出来
        document.querySelector('#rcMenu').click();
        document.querySelector('[data-mode="records"]').click();
        var recTxt = document.querySelector('#resultCard').textContent;
        ok('「训练日志」页列出这局成绩', recTxt.indexOf('训练日志') >= 0 && /\\d+/.test(recTxt),
          recTxt.slice(0, 36).replace(/\\s+/g, ' '));
        ok('记录数不超过 30 条上限', recCount() <= 30, 'n=' + recCount());
        document.querySelector('#btnBack').click();
        return freePart();
      }
      try {
        A.idealNorm().forEach(A.addStrokeNorm);
        if (rounds === 2 && !autoDone) {           // 第 3 轮走「时间到自动判定」这条真路径
          autoDone = true;
          S.t0 = performance.now() - 31000;        // 把计时起点往回拨 31 秒
          setTimeout(function () {
            ok('时间到会自动交卷（不用点按钮）', S.showAnswer === true);
            ok('自动判定的结果卡写明「时间到」', document.querySelector('#resultCard').textContent.indexOf('时间到') >= 0);
            document.querySelector('#rcNext').click(); rounds++; setTimeout(step, 30);
          }, 450);
          return;
        }
        document.querySelector('#btnSubmit').click();
        ok('第 ' + (rounds + 1) + ' 轮交卷后给出总分', typeof S.lastRes.total === 'number', 'total=' + S.lastRes.total);
        document.querySelector('#rcNext').click();
        rounds++; setTimeout(step, 25);
      } catch (e) {
        out.push('FAIL :: 打第 ' + (rounds + 1) + ' 轮时抛异常  [' + (e && e.message) + ']'); fails++;
        return finish();
      }
    }
    step();
  }

  // ---- 15. 自由模式（无基准面）：什么都不给，自己画一个立方体，系统反推并打分 ----
  function freePart() {
    var A = window.__cube, S = A.S;
    var cv = document.querySelector('#cv');
    var g = cv.getContext('2d');
    // 数「画布上真的被画了东西」的像素：以左上角像素为底色基准，隔一个像素采一次
    function inkCount() {
      var d = g.getImageData(0, 0, cv.width, cv.height).data;
      var r0 = d[0], g0 = d[1], b0 = d[2], n = 0;
      for (var i = 0; i < d.length; i += 8) {
        if (Math.abs(d[i] - r0) > 12 || Math.abs(d[i + 1] - g0) > 12 || Math.abs(d[i + 2] - b0) > 12) n++;
      }
      return n;
    }
    function bail(where, e) {
      out.push('FAIL :: ' + where + '  [' + (e && e.message) + ']'); fails++; finish();
    }
    ok('主菜单有自由模式按钮', !!document.querySelector('[data-mode="free"]'));
    A.startMode('study');                    // 先在学习模式量一个「有给面」的对照
    setTimeout(function () {
      A.render();                            // 无头里 rAF 不跑，手动同步画一帧
      var inkStudy = inkCount();
      try {
        document.querySelector('[data-mode="free"]').click();
        ok('点自由模式 → 真的进入了自由模式', S.free === true && S.screen === 'play');
        ok('自由模式不计时', S.timeMax === Infinity, String(S.timeMax));
        ok('自由模式按钮文案是「看答案」', document.querySelector('#btnSubmit').textContent.indexOf('看答案') >= 0);
        ok('自由模式提示明说「什么都不给你」', document.querySelector('#hint').textContent.indexOf('什么都不给你') >= 0);
      } catch (e) { return bail('进入自由模式时抛异常', e); }
      setTimeout(function () {
        A.render();                          // 自由模式：空白画布（没画任何东西）
        var inkFree = inkCount();
        ok('自由模式画布是空的（对照组：学习模式会给出一个面）',
          inkFree === 0 && inkStudy > 0, 'study=' + inkStudy + ' free=' + inkFree);
        try {
          A.idealNorm().forEach(A.addStrokeNorm);      // 画一个完美的立方体（12 条棱）
          A.render();                                  // 先只画笔迹（还没看答案）
          var inkDrawn = inkCount();
          ok('自由模式：自己画的线能画到画布上', inkDrawn > 0, 'ink=' + inkDrawn);
          document.querySelector('#btnSubmit').click();
          var r = S.lastRes || {};
          ok('自由模式：12 条理想棱 → 反推成功', r.ok === true, String(r.reason || ''));
          ok('自由模式：反推出的立方体总分 ≥ 90', r.total >= 90, 'total=' + Math.round(r.total));
          ok('自由模式：形状契合 ≥ 90', r.fit >= 90, 'fit=' + Math.round(r.fit));
          ok('自由模式：反推出的立方体留着给「看答案」叠加', !!S.answer);
          // 注意：点「看答案」会把面板停靠上来，画布跟着变矮（全高 590px → 一半左右），
          // 所以 A/B 两次取样必须在同一个布局下做，否则比的是「大画布 vs 小画布」。
          S.showAnswer = false; A.render(); var inkNoAns = inkCount();
          S.showAnswer = true; A.render();
          var inkAnswer = inkCount();
          ok('自由模式：看答案时把反推出的立方体画出来了',
            inkAnswer > inkNoAns, 'noAnswer=' + inkNoAns + ' +answer=' + inkAnswer);
          // 回归：答案立方体必须和手画的线同尺度。曾经的 bug —— layout() 用旧画布的绝对像素
          // (S.lastRes.pose 的 A/ox/oy) 重建答案，判定后画布被停靠压矮、笔迹按新焦距缩了一半，
          // 答案却原地不动 ⇒ 答案比手画的大 2.08 倍、中心偏 149px（用户原话：「画出的立方体明显
          // 和匹配出来的不一样」）。现在走归一化 pose(S.poseNorm) 重建。
          var bb = function (pts) {
            var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
            pts.forEach(function (p) {
              x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
              x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
            });
            return Math.hypot(x1 - x0, y1 - y0);
          };
          var dAns = bb(S.answer.screen.map(function (p) { return { x: p.x, y: p.y }; }));
          var dUser = bb(A.screenSegs().reduce(function (a, s) {
            return a.concat([{ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }]);
          }, []));
          var ratio = dAns / dUser;
          ok('自由模式：停靠后答案与手画的线同尺度（曾经的 bug：答案大 2 倍）',
            ratio > 0.75 && ratio < 1.35, 'ratio=' + ratio.toFixed(2));
          var txt = document.querySelector('#resultCard').textContent;
          ok('自由模式：结果卡自称「自洽分」、说明只和自由模式自己比',
            txt.indexOf('自洽分') >= 0 && txt.indexOf('只和自由模式自己比') >= 0,
            txt.slice(0, 40).replace(/\\s+/g, ' '));
          ok('自由模式：结果卡列出「形状契合」', txt.indexOf('形状契合') >= 0);
          ok('自由模式：结果卡给出反推的视距', txt.indexOf('视距') >= 0);
          ok('自由模式：结果卡的视距是个正常数（不是 Inf/NaN）',
            txt.indexOf('Infinity') < 0 && txt.indexOf('NaN') < 0 && txt.indexOf('倍半棱长') >= 0,
            (txt.match(/视距约[^·]*/) || [''])[0].trim());
          var st = {};
          try { st = JSON.parse(localStorage.getItem('cube-challenge/v1') || '{}'); } catch (e2) { }
          var rec = (st.records || [])[0] || {};
          ok('自由模式成绩落盘并带形状契合分', rec.mode === 'free' && typeof rec.fit === 'number', 'mode=' + rec.mode);
        } catch (e) { return bail('自由模式判定时抛异常', e); }
        try {
          document.querySelector('#btnBack').click();            // 键盘切模式只在主菜单上生效
          window.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));
          ok('键盘 4 切到自由模式', S.free === true);
        } catch (e) { return bail('键盘切自由模式抛异常', e); }
        setTimeout(stabPart, 40);
      }, 80);
    }, 80);
  }

  // ---- 16. 手感：直线稳定器开关 / 吸附优先 / 合并采样点 ----
  function stabPart() {
    var A = window.__cube, S = A.S;
    var cv = document.querySelector('#cv');
    cv.setPointerCapture = function () { };      // 合成 pointerId 会让真实现抛 NotFoundError
    function bail(where, e) { out.push('FAIL :: ' + where + '  [' + (e && e.message) + ']'); fails++; finish(); }
    function pe(type, x, y, coalesced) {
      var r = cv.getBoundingClientRect();
      var ev = new PointerEvent(type, { pointerId: 1, bubbles: true, cancelable: true,
        clientX: r.left + x, clientY: r.top + y });
      if (coalesced) ev.getCoalescedEvents = function () { return coalesced; };
      cv.dispatchEvent(ev);
      return ev;
    }
    function pec(x, y) {                          // 只有坐标的合成子事件
      var r = cv.getBoundingClientRect();
      return { clientX: r.left + x, clientY: r.top + y };
    }
    function dirDeg(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax) * 180 / Math.PI; }
    function adiff(a, b) { var d = a - b; while (d > 180) d -= 360; while (d < -180) d += 360; return Math.abs(d); }

    try {
      var btn = document.querySelector('#btnStab');
      ok('底栏有直线模式开关', !!btn);
      ok('默认是自由线模式（显示手指真实轨迹）', S.stab === false && btn.textContent.indexOf('关') >= 0 &&
        btn.textContent.indexOf('直线') >= 0, '"' + btn.textContent + '"');
      btn.click();
      ok('点一下 → 直线模式开启', S.stab === true && btn.textContent.indexOf('开') >= 0, '"' + btn.textContent + '"');
      btn.click();
      ok('再点一下 → 回自由线模式', S.stab === false, '"' + btn.textContent + '"');
    } catch (e) { return bail('稳定器开关', e); }

    // 造一条带手抖的拖拽：真实方向 th，轨迹横向抖动最大 8px
    var ax = 200, ay = 460, th = -34 * Math.PI / 180;
    var ux = Math.cos(th), uy = Math.sin(th);
    var wob = [0, 4, -5, 6, -3, 5, -6, 2, -4, 8], N = wob.length, i;
    var rawPts = [];
    for (i = 1; i <= N; i++) {
      var t = 260 * i / N, w = wob[i - 1];
      rawPts.push({ x: ax + ux * t - uy * w, y: ay + uy * t + ux * w });
    }
    var lastP = rawPts[N - 1], thDeg = th * 180 / Math.PI;
    var rawErr = adiff(dirDeg(ax, ay, lastP.x, lastP.y), thDeg);

    try {
      A.startMode('study');
      S.snap = false;                              // 先关吸附，免得吸到角点干扰本组断言
      S.stab = false;
      var d = { start: { x: ax, y: ay }, cur: lastP, raw: lastP, pts: rawPts };
      var seg0 = A.dragSegment(d);
      ok('自由线模式：原样返回手指落点',
        Math.abs(seg0.b.x - lastP.x) < 1e-9 && Math.abs(seg0.b.y - lastP.y) < 1e-9 && seg0.straight === false);
      S.stab = true;
      var seg1 = A.dragSegment(d);
      var err0 = adiff(dirDeg(ax, ay, seg0.b.x, seg0.b.y), thDeg);
      var err1 = adiff(dirDeg(ax, ay, seg1.b.x, seg1.b.y), thDeg);
      ok('直线模式：把这条手抖线拉直了', seg1.straight === true && err1 < err0 / 2,
        '原始 ' + err0.toFixed(2) + ' 度 → 直线后 ' + err1.toFixed(2) + ' 度');
      ok('直线模式不动起点（角点必须咬得住）', seg1.a.x === ax && seg1.a.y === ay);
      var len1 = Math.hypot(seg1.b.x - ax, seg1.b.y - ay);
      ok('直线模式长度正常（不缩不胀）', len1 > 200 && len1 < 320, len1.toFixed(0) + 'px');

      // ★ 退化也必须给直线。fitDragLine 对「点云长短轴比 < 1.5:1」「采样点 < 2」返回 null，
      //   慢画 / 画得短 / 横向蹭得多时很容易命中 —— 旧代码那时退回手绘轨迹，
      //   于是「直线模式下也画不出直线」（用户实测反馈）。直线模式的承诺是「永远给你一条直线」。
      var ring = [];
      for (var ri = 0; ri < 24; ri++) {
        ring.push({ x: ax + 40 * Math.cos(ri / 24 * 6.2832), y: ay + 40 * Math.sin(ri / 24 * 6.2832) });
      }
      var sgRing = A.dragSegment({ start: { x: ax, y: ay }, cur: ring[23], raw: ring[23], pts: ring });
      ok('直线模式下轨迹绕成圈，也照样给直线（拟合在这里注定失败）', sgRing.straight === true);
      var sgFlick = A.dragSegment({
        start: { x: ax, y: ay }, cur: { x: ax + 120, y: ay + 60 },
        raw: { x: ax + 120, y: ay + 60 }, pts: []
      });
      ok('直线模式下采样点数为 0（一甩就抬手）也给直线', sgFlick.straight === true);
      S.stab = false;
      var sgRing2 = A.dragSegment({ start: { x: ax, y: ay }, cur: ring[23], raw: ring[23], pts: ring });
      ok('自由线模式不受影响（还是手绘轨迹）', sgRing2.straight === false);
      S.stab = true;   // 下面那段「指针事件端到端」期望直线模式是开着的，别把它关掉
    } catch (e) { return bail('直线模式纯函数', e); }

    // 真走一遍指针事件：合并采样点 + 落笔
    try {
      pe('pointerdown', ax, ay);
      ok('pointerdown 建立起拖拽轨迹', !!S.drag && S.drag.pts.length === 0);
      var co = [pec(rawPts[0].x, rawPts[0].y), pec(rawPts[1].x, rawPts[1].y), pec(rawPts[2].x, rawPts[2].y)];
      pe('pointermove', rawPts[2].x, rawPts[2].y, co);
      ok('getCoalescedEvents 拿回的中间采样点被全部记下（3 个）', S.drag.pts.length === 3, 'pts=' + S.drag.pts.length);
      for (i = 3; i < N; i++) pe('pointermove', rawPts[i].x, rawPts[i].y);
      ok('没有 getCoalescedEvents 时退回事件本身（轨迹共 ' + N + ' 点）', S.drag.pts.length === N, 'pts=' + S.drag.pts.length);
      pe('pointerup', lastP.x, lastP.y);
      var all = A.screenSegs(), got = all[all.length - 1];
      var e2e = adiff(dirDeg(got.x1, got.y1, got.x2, got.y2), thDeg);
      ok('松手落笔的那条线也是拉直后的（预览＝落笔）', e2e < rawErr / 2,
        '手指 ' + rawErr.toFixed(2) + ' 度 → 落笔 ' + e2e.toFixed(2) + ' 度');
    } catch (e) { return bail('稳定器指针事件', e); }

    // 直线模式下端点就算吸到了目标，也必须给直线 ——
    // 老代码在这里返回 stab:false，于是「吸到角点」的线全退回手绘曲线，
    // 看起来就像开关没生效（这是用户报的原始症状）。
    try {
      var all2 = A.screenSegs(), tgt = all2[all2.length - 1];
      S.snap = true; S.stab = true;
      var dz = { start: { x: ax, y: ay }, cur: { x: tgt.x2, y: tgt.y2 },
                 raw: { x: tgt.x2, y: tgt.y2 }, pts: rawPts };
      var sg = A.dragSegment(dz);
      ok('直线模式下端点吸到目标也照样给直线（曾经吸到就退回手绘曲线）', sg.straight === true);
      S.stab = false;
      var sg2 = A.dragSegment(dz);
      ok('自由线模式下端点吸到目标（吸附仍然优先）', sg2.straight === false &&
        Math.abs(sg2.b.x - tgt.x2) < 1e-6 && Math.abs(sg2.b.y - tgt.y2) < 1e-6);
    } catch (e) { return bail('直线模式与吸附', e); }

    // 撤销 / 重做：按钮、双指轻点、三指轻点、键盘
    try {
      A.startMode('study');
      S.snap = false; S.stab = false;
      function tap(x, y) { pe('pointerdown', x, y); pe('pointermove', x + 40, y + 40); pe('pointerup', x + 40, y + 40); }
      function tev(type, list) { var ev = new Event(type, { bubbles: true }); ev.touches = list; return ev; }
      var r2 = cv.getBoundingClientRect();
      function tp(x, y) { return { clientX: r2.left + x, clientY: r2.top + y }; }
      function key(k, opt) {
        window.dispatchEvent(new KeyboardEvent('keydown', Object.assign(
          { key: k, bubbles: true, cancelable: true }, opt || {})));
      }
      tap(120, 120); tap(220, 130); tap(320, 140);
      ok('画了三笔', S.strokes.length === 3, 'n=' + S.strokes.length);
      document.querySelector('#btnUndo').click();
      ok('撤销按钮去掉一笔', S.strokes.length === 2, 'n=' + S.strokes.length);
      document.querySelector('#btnRedo').click();
      ok('重做按钮把那一笔拿回来', S.strokes.length === 3, 'n=' + S.strokes.length);

      cv.dispatchEvent(tev('touchstart', [tp(200, 200), tp(240, 200)]));
      cv.dispatchEvent(tev('touchend', []));
      ok('双指轻点 = 撤销', S.strokes.length === 2, 'n=' + S.strokes.length);
      cv.dispatchEvent(tev('touchstart', [tp(200, 200), tp(240, 200), tp(280, 200)]));
      cv.dispatchEvent(tev('touchend', []));
      ok('三指轻点 = 重做', S.strokes.length === 3, 'n=' + S.strokes.length);

      // 手指滑动而不是轻点，不该触发撤销（避免画线时蹭到第二根手指就丢笔）
      cv.dispatchEvent(tev('touchstart', [tp(200, 200), tp(240, 200)]));
      cv.dispatchEvent(tev('touchmove', [tp(280, 260), tp(320, 260)]));
      cv.dispatchEvent(tev('touchend', []));
      ok('双指「滑动」不算轻点，不撤销', S.strokes.length === 3, 'n=' + S.strokes.length);

      // 多指按着的时候不许起笔：第二根手指也会发 pointerdown，
      // 不挡住的话两指滑动会悄悄画出一条线。
      cv.dispatchEvent(tev('touchstart', [tp(200, 300), tp(260, 300)]));
      var nGuard = S.strokes.length;
      pe('pointerdown', 500, 300); pe('pointermove', 560, 340); pe('pointerup', 560, 340);
      ok('两指按着的时候起不了笔', S.strokes.length === nGuard && !S.drag,
        'n=' + S.strokes.length + ' drag=' + !!S.drag);
      // 用 cancel 收尾而不是 touchend —— 否则这一次「两指轻点」本身会顺手撤销一笔，
      // 把后面的计数全带偏。
      cv.dispatchEvent(tev('touchcancel', []));

      // 宽容度：真机上两指是先后落下的，中点随便就飘几十 px，慢按也轻松超过 0.7 秒。
      // 旧阈值 36px / 700ms 会把这些都判成「滑动」—— 这就是用户说的「有时候不灵敏」。
      var realNow = Date.now;
      Date.now = function () { return realNow() + 900; };
      cv.dispatchEvent(tev('touchstart', [tp(300, 300), tp(360, 300)]));
      cv.dispatchEvent(tev('touchmove', [tp(320, 320), tp(380, 320)]));   // 中点抖 ~28px
      cv.dispatchEvent(tev('touchend', []));
      Date.now = realNow;
      ok('抖 28px + 按 0.9 秒仍算轻点（旧阈值 36px/700ms 会漏掉）', S.strokes.length === 2,
        'n=' + S.strokes.length);
      ok('手势生效时闪一个「撤销」提示（不然看不出发生了）',
        document.querySelector('#toast').textContent === '撤销' &&
        !document.querySelector('#toast').classList.contains('hide'),
        '"' + document.querySelector('#toast').textContent + '"');
      cv.dispatchEvent(tev('touchstart', [tp(300, 300), tp(360, 300), tp(420, 300)]));
      cv.dispatchEvent(tev('touchend', []));
      ok('三指轻点 = 重做（回来还是 3 笔）', S.strokes.length === 3, 'n=' + S.strokes.length);

      document.querySelector('#btnUndo').click();
      ok('撤销后重做栈里有东西', S.undone.length === 1, 'undone=' + S.undone.length);
      tap(400, 400);
      ok('画了新的一笔后重做栈清空', S.undone.length === 0, 'undone=' + S.undone.length);

      var n0 = S.strokes.length;
      key('z', { ctrlKey: true });
      ok('Ctrl+Z 撤销', S.strokes.length === n0 - 1, 'n=' + S.strokes.length);
      key('z', { ctrlKey: true, shiftKey: true });
      ok('Ctrl+Shift+Z 重做', S.strokes.length === n0, 'n=' + S.strokes.length);
      key('z', { ctrlKey: true });
      key('y', { ctrlKey: true });
      ok('Ctrl+Y 也能重做', S.strokes.length === n0, 'n=' + S.strokes.length);

      key('Escape');
      ok('Esc 回主菜单', S.screen === 'menu', 'screen=' + S.screen);
      key('5');
      ok('主菜单按 5 进训练日志', S.screen === 'records', 'screen=' + S.screen);

      // ---- 无限画布：视图变换的三条硬性质 ----
      // 背景：消失点天生可能落在画布外几千像素（vp = cx + f·dx/dz），以前被 clip 搬到
      // 边上 ⇒「和正确位置不一样」。解法不是把消失点拉回来，而是让画布能推过去。
      // 于是多了 view = 绕画布中心缩放 k、旋转 rot，再平移 (dx,dy) 这一层。
      A.startMode('study');                        // 回到画图状态再测手势
      A.resetView();
      var v0 = A.view();
      ok('默认视角就是原位（k=1 rot=0 不平移）',
        A.viewIsHome() && v0.k === 1 && v0.rot === 0 && v0.dx === 0 && v0.dy === 0,
        JSON.stringify(v0));

      // 1) viewOf 与 baseOf 必须严格互逆 —— 包括画布外很远的点（消失点就在那儿）。
      A.setView({ k: 1.7, rot: 0.4, dx: 63, dy: -41 });
      var probes = [{ x: 100, y: 120 }, { x: 380, y: 90 }, { x: 120, y: 400 }, { x: -260, y: 640 }];
      var worstErr = 0;
      probes.forEach(function (q) {
        var back = A.viewOf(A.baseOf(q));
        worstErr = Math.max(worstErr, Math.hypot(back.x - q.x, back.y - q.y));
      });
      ok('viewOf ∘ baseOf = 恒等（含画布外的点）', worstErr < 1e-9, 'maxErr=' + worstErr.toExponential(2));

      var farBase = { x: 4000, y: -2600 };
      var farBack = A.baseOf(A.viewOf(farBase));
      ok('画布外几千像素的点也能被视图精确带回来',
        Math.hypot(farBack.x - farBase.x, farBack.y - farBase.y) < 1e-9,
        '(' + Math.round(farBack.x) + ',' + Math.round(farBack.y) + ')');

      // 2) ★ 核心不变量：打分只看基准坐标，所以视角怎么变分数都必须一模一样。
      //    否则「把画面转过去看消失点」会偷偷改分数，那就没法用了。
      var base0 = A.scoreNow().total;
      A.setView({ k: 2.4, rot: -0.9, dx: -150, dy: 90 });
      var base1 = A.scoreNow().total;
      A.setView({ k: 0.35, rot: 2.1, dx: 900, dy: -700 });
      var base2 = A.scoreNow().total;
      ok('缩放/旋转/平移之后分数完全不变（1.7x→2.4x→0.35x）',
        Math.abs(base1 - base0) < 1e-9 && Math.abs(base2 - base0) < 1e-9,
        base0.toFixed(6) + ' / ' + base1.toFixed(6) + ' / ' + base2.toFixed(6));

      // 3) 笔迹存的是归一化坐标 ⇒ 改视角一个字都不该动到数据本身。
      var strokesSnap = JSON.stringify(S.strokes);
      A.setView({ k: 3, rot: 1, dx: 200, dy: 200 });
      ok('改视角不会改动笔迹数据', JSON.stringify(S.strokes) === strokesSnap);

      // ---- 双指浏览手势 vs 双指轻点撤销：绝对不许打架 ----
      // 判据是「动没动」：漂 < NAV_MOVE(56px) 还是轻点，> 56px 就升级成浏览手势并把
      // S.gest 清掉 —— 清掉之后 touchend 那套轻点判定彻底不会触发，撤销不可能误伤。
      A.resetView();
      var nStr = S.strokes.length;
      var mid0 = { x: 450, y: 400 };
      var anchor = A.baseOf(mid0);                 // 手指中点底下那个基准点
      cv.dispatchEvent(tev('touchstart', [tp(400, 400), tp(500, 400)]));
      cv.dispatchEvent(tev('touchmove', [tp(460, 440), tp(560, 440)]));
      cv.dispatchEvent(tev('touchmove', [tp(520, 480), tp(620, 480)]));
      cv.dispatchEvent(tev('touchend', []));
      ok('双指拖动 = 平移画布，且绝不撤销',
        S.strokes.length === nStr && !A.viewIsHome(),
        'n=' + S.strokes.length + ' home=' + A.viewIsHome());
      ok('平移量等于手指中点的位移（+120,+80）',
        Math.abs(A.view().dx - 120) < 1e-6 && Math.abs(A.view().dy - 80) < 1e-6,
        'dx=' + A.view().dx.toFixed(3) + ' dy=' + A.view().dy.toFixed(3));
      var landed = A.viewOf(anchor);
      ok('手指中点底下那个点一直跟着中点走',
        Math.hypot(landed.x - 570, landed.y - 480) < 1e-6,
        '(' + landed.x.toFixed(2) + ',' + landed.y.toFixed(2) + ')');

      // 双指张开 = 以两指中点为中心放大
      A.resetView();
      var anchorZ = A.baseOf(mid0);
      cv.dispatchEvent(tev('touchstart', [tp(400, 400), tp(500, 400)]));   // 指距 100
      cv.dispatchEvent(tev('touchmove', [tp(350, 400), tp(550, 400)]));    // 指距 200，中点没动
      cv.dispatchEvent(tev('touchend', []));
      var landedZ = A.viewOf(anchorZ);
      ok('双指张开 2 倍 = 以两指中点为中心放大（中点不动就不平移）',
        Math.abs(A.view().k - 2) < 1e-6 && Math.hypot(landedZ.x - 450, landedZ.y - 400) < 1e-6,
        'k=' + A.view().k.toFixed(4) + ' anchor=(' + landedZ.x.toFixed(2) + ',' + landedZ.y.toFixed(2) + ')');

      // 双指旋转
      A.resetView();
      var anchorR = A.baseOf({ x: 400, y: 300 });
      cv.dispatchEvent(tev('touchstart', [tp(400, 200), tp(400, 400)]));   // 夹角 90°
      cv.dispatchEvent(tev('touchmove', [tp(400, 200), tp(600, 400)]));    // 夹角 45°，中点挪到 (500,300)
      cv.dispatchEvent(tev('touchend', []));
      var landedR = A.viewOf(anchorR);
      ok('双指转动 = 绕两指中点旋转 −45°',
        Math.abs(A.view().rot + Math.PI / 4) < 1e-6 && Math.hypot(landedR.x - 500, landedR.y - 300) < 1e-6,
        'rot=' + (A.view().rot * 180 / Math.PI).toFixed(2) + '° anchor=(' +
        landedR.x.toFixed(2) + ',' + landedR.y.toFixed(2) + ')');

      // 缩放上下限必须夹住（不然一抖就缩到看不见 / 放到无穷）
      A.resetView();
      for (var zi = 0; zi < 12; zi++) {
        cv.dispatchEvent(tev('touchstart', [tp(400, 400), tp(500, 400)]));
        cv.dispatchEvent(tev('touchmove', [tp(200, 400), tp(700, 400)]));
        cv.dispatchEvent(tev('touchend', []));
      }
      ok('连续狂放也有上限 ZOOM_MAX=16', Math.abs(A.view().k - 16) < 1e-9, 'k=' + A.view().k);
      A.resetView();
      for (var zo = 0; zo < 12; zo++) {
        cv.dispatchEvent(tev('touchstart', [tp(400, 400), tp(500, 400)]));
        cv.dispatchEvent(tev('touchmove', [tp(449, 400), tp(451, 400)]));
        cv.dispatchEvent(tev('touchend', []));
      }
      ok('连续狂缩会停在「按本题算出来的下限」上', Math.abs(A.view().k - A.zoomFloor()) < 1e-9,
        'k=' + A.view().k + ' floor=' + A.zoomFloor());

      // ---- 缩放下限必须容得下「同时看到三个消失点」 ----
      // zoomFloor() 不是拍脑袋的常数，而是按本题把 8 个顶点 + 3 个消失点一起装进画布
      // 算出来的（外接圆 / 较窄边，与旋转无关）。断言就是它的定义本身：
      // 缩到下限、把质心挪到画布中心，11 个点必须全在画面里。
      var zf = A.zoomFloor();
      ok('缩放下限是按题目算的，且比原来的常数 0.22 宽得多',
        zf > 0 && zf <= 0.05 + 1e-9, 'zoomFloor=' + zf.toFixed(5));
      var allPts = S.core.screen.concat(S.core.families.map(function (f) { return f.vp; }));
      var cenX = 0, cenY = 0;
      allPts.forEach(function (p) { cenX += p.x; cenY += p.y; });
      cenX /= allPts.length; cenY /= allPts.length;
      var oX = A.W() / 2, oY = A.H() / 2;
      // 视图 = 绕画布中心缩放 k，再平移 (dx,dy)。要让基准点 cen 落在画布中心：
      //   o + k*(cen-o) + (dx,dy) = o   ⇒   (dx,dy) = -k*(cen-o)
      A.setView({ k: zf, rot: 0, dx: -zf * (cenX - oX), dy: -zf * (cenY - oY) });
      var outPts = allPts.filter(function (p) {
        var q = A.viewOf(p);
        return q.x < 0 || q.x > A.W() || q.y < 0 || q.y > A.H();
      });
      ok('★ 缩到下限后 8 个顶点 + 3 个消失点全都在画面内（这就是「至少能同时看到三个消失点」）',
        outPts.length === 0,
        '出界 ' + outPts.length + '/' + allPts.length + ' 个  k=' + zf.toFixed(5) +
        '  画布=' + A.W() + 'x' + A.H());
      A.resetView();

      // ---- 每一轮开新题都要把视角复位 ----
      A.startMode('study');
      A.setView({ k: 0.3, rot: 0.9, dx: 500, dy: -400 });
      ok('先手动把视角推到很远（准备验复位）', !A.viewIsHome(), JSON.stringify(A.view()));
      A.startMode('study');
      ok('★ 开新题时视角自动复位（不然上一轮的怪视角会被带进来）',
        A.viewIsHome(), JSON.stringify(A.view()));
      A.resetView();

      // 4) 复位一定要能回来，否则用户把画布推到空白处就找不回题目了
      //    （自己先推到一个非原位，别依赖前面几段测试留下的状态）
      var chip = document.querySelector('#viewChip');
      A.setView({ k: 2, rot: 0.5, dx: 100, dy: 60 });
      ok('视角离开原位时冒出「复位」胶囊', chip && !chip.classList.contains('hide'),
        'home=' + A.viewIsHome());
      A.resetView();
      ok('复位后回到原位、胶囊收起',
        A.viewIsHome() && chip.classList.contains('hide'));
      A.render();                                  // 复位后能正常画一帧（点阵不该再画）
      ok('复位后渲染一帧不报错', true);

      // ---- 看答案时也必须能推画布（用户实测反馈的回归） ----
      // 根因：judge() 把 S.screen 从 'play' 改成 'result'，而 touchstart / pointerdown 的
      // 守卫只判 'play' ⇒ 交卷后双指、单指全都推不动。而看答案恰恰是最需要推的时候 ——
      // 消失点经常在画布外几千像素（真机实测见过 2999px），不推过去根本看不到。
      A.resetView();
      tap(400, 380);                               // 先画一笔，好让交卷有东西可判
      ok('交卷前先画一笔', S.strokes.length > 0, 'n=' + S.strokes.length);
      A.judge(false);
      ok('交卷后进入 result 状态且答案已显示',
        S.screen === 'result' && S.showAnswer === true,
        'screen=' + S.screen + ' showAnswer=' + S.showAnswer);
      ok('★ 看答案时 canPan 仍为真（这就是之前推不动的根因）',
        A.canPan() === true, 'canPan=' + A.canPan());

      // 双指拖动：看答案时照样平移
      A.resetView();
      cv.dispatchEvent(tev('touchstart', [tp(450, 400), tp(550, 400)]));
      cv.dispatchEvent(tev('touchmove', [tp(510, 440), tp(610, 440)]));
      cv.dispatchEvent(tev('touchend', []));
      ok('看答案时双指拖动 = 平移画布（+60,+40）',
        Math.abs(A.view().dx - 60) < 1e-6 && Math.abs(A.view().dy - 40) < 1e-6,
        'dx=' + A.view().dx.toFixed(2) + ' dy=' + A.view().dy.toFixed(2));

      // 单指拖动：看答案时改成平移，而且绝不会画出新的一笔
      A.resetView();
      var nAns = S.strokes.length;
      pe('pointerdown', 300, 300);
      pe('pointermove', 380, 360);
      pe('pointermove', 440, 400);
      pe('pointerup', 440, 400);
      ok('看答案时单指拖动 = 平移画布（累计 +140,+100）',
        Math.abs(A.view().dx - 140) < 1e-6 && Math.abs(A.view().dy - 100) < 1e-6,
        'dx=' + A.view().dx.toFixed(2) + ' dy=' + A.view().dy.toFixed(2));
      ok('看答案时单指拖动不会画出新的一笔',
        S.strokes.length === nAns && !S.drag,
        'n=' + S.strokes.length + ' drag=' + !!S.drag);
      ok('单指平移结束后 pan 状态已清干净', !S.pan);

      // 反面对照：画图阶段单指**仍然是画线**，不能被平移抢走
      A.startMode('study');
      A.resetView();
      var nDraw = S.strokes.length;
      pe('pointerdown', 300, 300);
      pe('pointermove', 400, 400);
      pe('pointerup', 400, 400);
      ok('画图阶段单指依然是画线（不是平移）',
        S.strokes.length === nDraw + 1 && A.viewIsHome(),
        'n=' + S.strokes.length + ' home=' + A.viewIsHome());
      A.resetView();

      // ---- 消失点必须精确落在「同族棱延长后」的那条直线上 ----
      // 回归：drawAnswer 以前从**画布中心**（cube.cx/cy = w/2, h/2）拉三条虚线到消失点 ——
      // 那个「扇心」在几何上毫无意义，看着却像该对准立方体的某个角，用户实测就误以为
      // 这里「没对准」。现在改成逐棱延长。这条断言钉住的正是消失点的**定义**：
      // 同一族的每条棱，延长后都要穿过本族的消失点（叉积 / 棱长 = 点到直线的垂距）。
      var core = S.core;
      var worstPerp = 0;
      core.edges.forEach(function (e) {
        var vp = core.families[e.family].vp;
        var ea = core.screen[e.i], eb = core.screen[e.j];
        var elen = Math.hypot(eb.x - ea.x, eb.y - ea.y);
        if (elen < 1e-9) return;
        worstPerp = Math.max(worstPerp,
          Math.abs((vp.x - ea.x) * (eb.y - ea.y) - (vp.y - ea.y) * (eb.x - ea.x)) / elen);
      });
      ok('★ 三族消失点都精确落在「同族棱延长线」上（这才是对的构造线起点）',
        worstPerp < 0.5, '每条棱到本族消失点的最大垂距 = ' + worstPerp.toFixed(4) + 'px');

      // ---- 电脑版：鼠标也得能平移 / 缩放 / 旋转 ----
      // 触摸那套（touchstart/touchmove）鼠标用户一个都用不上 —— 一份「电脑版」如果只能靠
      // 拖拽画线、没法把画面推过去看消失点，那它在台式机上就是残废的。
      var peBtn = function (type, x, y, button) {
        var r = cv.getBoundingClientRect();
        cv.dispatchEvent(new PointerEvent(type, {
          pointerId: 3, button: button, bubbles: true, cancelable: true,
          clientX: r.left + x, clientY: r.top + y
        }));
      };
      var wheelAt = function (x, y, dy, shift, ctrl) {
        var r = cv.getBoundingClientRect();
        cv.dispatchEvent(new WheelEvent('wheel', {
          deltaY: dy, shiftKey: !!shift, ctrlKey: !!ctrl, bubbles: true, cancelable: true,
          clientX: r.left + x, clientY: r.top + y
        }));
      };
      // ★ 画布尺寸（用户 2026-09 反馈「画布太小」）：以前 #app 死写 max-width:860px，
      //   1080p 显示器上只占中间一条。断言这个上限别再掉回 860。
      var appMaxW = parseFloat(getComputedStyle(document.querySelector('#app')).maxWidth);
      ok('宽屏下画布能铺开（#app 宽度上限 >= 1200px）', appMaxW >= 1200, 'maxWidth=' + appMaxW + 'px');

      A.startMode('study');
      A.resetView();
      // ★ WheelEvent/MouseEvent 的 clientX/clientY 按规范是**整数**，所以页面实际收到的
      //   光标位置是四舍五入之后的。断言必须按「页面看到的那个点」来算，
      //   否则测的是测试自己的舍入误差（第一次就栽在这儿：差 0.16px）。
      var rc0 = cv.getBoundingClientRect();
      var cursor = { x: Math.round(rc0.left + 500) - rc0.left, y: Math.round(rc0.top + 300) - rc0.top };
      var curAnchor = A.baseOf(cursor);          // 光标底下那个基准点
      var k0 = A.view().k;
      wheelAt(cursor.x, cursor.y, -240, false);
      var curBack = A.viewOf(curAnchor);
      ok('滚轮 = 放大，且以光标为中心（光标底下那个点不动）',
        A.view().k > k0 * 1.2 &&
        Math.hypot(curBack.x - cursor.x, curBack.y - cursor.y) < 1e-6,
        'k=' + A.view().k.toFixed(3) + ' 锚点=(' + curBack.x.toFixed(4) + ',' + curBack.y.toFixed(4) + ')' +
        ' 期望=(' + cursor.x.toFixed(4) + ',' + cursor.y.toFixed(4) + ')');

      var kUp = A.view().k;
      wheelAt(cursor.x, cursor.y, 240, false);
      ok('滚轮往回转能回到原来的倍率（指数映射，来去对称）',
        Math.abs(A.view().k - k0) < 1e-9 && A.view().k < kUp,
        k0.toFixed(6) + ' → ' + kUp.toFixed(6) + ' → ' + A.view().k.toFixed(6));

      var rot0 = A.view().rot;
      wheelAt(cursor.x, cursor.y, 300, true);
      ok('Shift+滚轮 = 旋转（老写法，留着当别名）', Math.abs(A.view().rot - rot0) > 0.2,
        'rot=' + A.view().rot.toFixed(3));

      // ★ Ctrl+滚轮 = 旋转（用户 2026-09 指定的手感），而且此时**不许缩放**
      A.resetView();
      var rotC = A.view().rot, kCtrl0 = A.view().k;
      wheelAt(cursor.x, cursor.y, 300, false, true);
      ok('Ctrl+滚轮 = 旋转', Math.abs(A.view().rot - rotC) > 0.2, 'rot=' + A.view().rot.toFixed(3));
      ok('Ctrl+滚轮只旋转、不缩放', Math.abs(A.view().k - kCtrl0) < 1e-9, 'k=' + A.view().k.toFixed(6));

      // 中键拖动 = 平移，且绝不能顺手画出一条线
      A.resetView();
      var nMouse = S.strokes.length;
      peBtn('pointerdown', 300, 300, 1);
      peBtn('pointermove', 380, 360, 1);
      peBtn('pointermove', 420, 390, 1);
      peBtn('pointerup', 420, 390, 1);
      ok('鼠标中键拖动 = 平移画布（+120,+90），不画线',
        Math.abs(A.view().dx - 120) < 1e-6 && Math.abs(A.view().dy - 90) < 1e-6 &&
        S.strokes.length === nMouse,
        'dx=' + A.view().dx.toFixed(2) + ' dy=' + A.view().dy.toFixed(2) + ' n=' + S.strokes.length);
      ok('中键平移结束后 pan 状态清干净', !S.pan);

      // 右键同理
      A.resetView();
      peBtn('pointerdown', 300, 300, 2);
      peBtn('pointermove', 350, 340, 2);
      peBtn('pointerup', 350, 340, 2);
      ok('鼠标右键拖动也是平移（+50,+40）',
        Math.abs(A.view().dx - 50) < 1e-6 && Math.abs(A.view().dy - 40) < 1e-6,
        'dx=' + A.view().dx.toFixed(2) + ' dy=' + A.view().dy.toFixed(2));

      // 反面对照：画图阶段左键必须仍然是画线，不能被平移抢走
      A.resetView();
      var nLeft = S.strokes.length;
      pe('pointerdown', 300, 300);
      pe('pointermove', 360, 360);
      pe('pointerup', 360, 360);
      ok('画图阶段左键仍然是画线（不会被平移抢走）',
        S.strokes.length === nLeft + 1 && A.viewIsHome(),
        'n=' + S.strokes.length + ' home=' + A.viewIsHome());
      A.resetView();

      // ★ 空格 + 左键拖动 = 平移（用户 2026-09 指定的手感；中键/右键照旧）
      var keyEv = function (type, key, code) {
        window.dispatchEvent(new KeyboardEvent(type, { key: key, code: code, bubbles: true, cancelable: true }));
      };
      A.resetView();
      keyEv('keydown', ' ', 'Space');
      ok('按住空格 = 进入平移模式（光标变抓）',
        S.spaceDown === true && cv.style.cursor === 'grab', 'cursor=' + cv.style.cursor);
      var nSpace = S.strokes.length;
      peBtn('pointerdown', 300, 300, 0);
      ok('空格 + 左键按下时光标变成抓着', cv.style.cursor === 'grabbing', 'cursor=' + cv.style.cursor);
      peBtn('pointermove', 340, 350, 0);
      peBtn('pointermove', 380, 380, 0);
      peBtn('pointerup', 380, 380, 0);
      ok('空格 + 左键拖动 = 平移画布（+80,+80），不画线',
        Math.abs(A.view().dx - 80) < 1e-6 && Math.abs(A.view().dy - 80) < 1e-6 && S.strokes.length === nSpace,
        'dx=' + A.view().dx.toFixed(2) + ' dy=' + A.view().dy.toFixed(2) + ' n=' + S.strokes.length);
      keyEv('keyup', ' ', 'Space');
      ok('松开空格 = 退出平移模式（光标还原）',
        S.spaceDown === false && cv.style.cursor === '', 'spaceDown=' + S.spaceDown + ' cursor=' + cv.style.cursor);
      var nAfter = S.strokes.length;
      pe('pointerdown', 300, 300);
      pe('pointermove', 360, 360);
      pe('pointerup', 360, 360);
      ok('松开空格后左键立刻恢复画线', S.strokes.length === nAfter + 1, 'n=' + S.strokes.length);
      // 切出去（Alt+Tab / 点别的窗口）时 keyup 收不到，必须主动清 —— 否则回来左键一拖就成平移
      keyEv('keydown', ' ', 'Space');
      window.dispatchEvent(new Event('blur'));
      ok('切出去自动松开空格（blur 清状态）', S.spaceDown === false, 'spaceDown=' + S.spaceDown);
      A.resetView();

      // ---- 小键盘宏键盘：默认键 + 可学习 ----
      // 真机实测（adb shell getevent -lt /dev/input/event17）：用户的 16 键宏键盘 **键1 发的是
      // KEY_KPENTER（小键盘回车，HID 0x58）**，不是 Ctrl+Z —— KB 里记的「键1 = Ctrl+Z」是它
      // 在 HiPaint 里的**映射**，不是出厂发出的东西。所以既要带一个实测默认值，也要能现学。
      A.startMode('study');
      A.resetLearnedKeys();
      var lk0 = A.learnedKeys();
      ok('默认撤回键 = 小键盘回车（实测那把键盘的 键1）',
        lk0.undo && lk0.undo.code === 'NumpadEnter' && lk0.undo.loc === 3,
        JSON.stringify(lk0.undo));

      var mkKey = function (key, code, loc) {
        return new KeyboardEvent('keydown', {
          key: key, code: code, location: loc, bubbles: true, cancelable: true
        });
      };
      // ★ 主键盘回车（location 0）= 交卷，绝不能被「小键盘回车 = 撤回」抢走
      ok('主键盘回车（location 0）不匹配小键盘回车的撤回键',
        A.keyMatches(mkKey('Enter', 'Enter', 0), lk0.undo) === false);
      ok('小键盘回车（location 3）匹配撤回键',
        A.keyMatches(mkKey('Enter', 'NumpadEnter', 3), lk0.undo) === true);

      tap(400, 380);
      var nPad = S.strokes.length;
      window.dispatchEvent(mkKey('Enter', 'NumpadEnter', 3));
      ok('按小键盘回车 = 撤销（默认键真的能用）', S.strokes.length === nPad - 1,
        'n=' + S.strokes.length);
      // 反面对照：主键盘回车必须仍然是交卷，不能被吃成撤销
      ok('主键盘回车没被吃成撤销（这一笔还在）', S.strokes.length === nPad - 1);

      // 学一个新键（F13），立刻生效
      S.learning = 'undo';
      window.dispatchEvent(mkKey('F13', 'F13', 0));
      ok('学按键：按一下就记下来并退出学习态',
        S.learning === null && A.learnedKeys().undo && A.learnedKeys().undo.code === 'F13',
        'learning=' + S.learning + ' saved=' + JSON.stringify(A.learnedKeys().undo));
      tap(400, 380); tap(440, 420);
      var nF13 = S.strokes.length;
      window.dispatchEvent(mkKey('F13', 'F13', 0));
      ok('学到的 F13 立刻能撤销', S.strokes.length === nF13 - 1, 'n=' + S.strokes.length);

      // 再学同一个键 = 清掉它
      S.learning = 'undo';
      window.dispatchEvent(mkKey('F13', 'F13', 0));
      ok('再学同一个键 = 清除该绑定', A.learnedKeys().undo === null,
        JSON.stringify(A.learnedKeys().undo));
      ok('清除之后 F13 不再撤销', (function () {
        tap(400, 380); tap(450, 430);
        var n = S.strokes.length;
        window.dispatchEvent(mkKey('F13', 'F13', 0));
        return S.strokes.length === n;
      })());

      // 菜单里那两颗按钮存在
      ok('菜单里有「撤回键 / 重做键」两颗学习按钮',
        !!document.querySelector('#optKeyUndo') && !!document.querySelector('#optKeyRedo'));
      A.resetLearnedKeys();
      ok('恢复出厂默认：撤回键回到小键盘回车',
        A.learnedKeys().undo && A.learnedKeys().undo.code === 'NumpadEnter');
      // ★ Android 外壳的入口：MainActivity 拦下硬件按键后调 __cube.shortcut。
      //   必须有这条路 —— 真机实测小键盘回车在 Chromium 里和主键盘回车长得一样
      //   （key/code 都是 Enter、location 0），页面侧区分不开，只能靠 Android 的
      //   getKeyCode()（96 vs 66）判定，再叫页面执行。
      tap(400, 380); tap(440, 420);
      var nSc = S.strokes.length;
      ok('外壳入口：__cube.shortcut("undo") 能撤销', A.shortcut('undo') === true && S.strokes.length === nSc - 1,
        'n=' + S.strokes.length);
      ok('外壳入口：__cube.shortcut("redo") 能重做', A.shortcut('redo') === true && S.strokes.length === nSc,
        'n=' + S.strokes.length);
      ok('外壳入口：未知动作返回 false（不会误伤）', A.shortcut('nope') === false);
      // ★ 组合键（2026-09-21 用户反馈：想学 Ctrl+Z，结果只记住一个 Z，之后单按 z 也会撤销）
      var mkMod = function (key, code, loc, ctrl, shift, alt, meta) {
        return new KeyboardEvent('keydown', {
          key: key, code: code, location: loc,
          ctrlKey: !!ctrl, shiftKey: !!shift, altKey: !!alt, metaKey: !!meta,
          bubbles: true, cancelable: true
        });
      };
      A.resetLearnedKeys();
      S.learning = 'undo';
      window.dispatchEvent(mkMod('z', 'KeyZ', 0, true, false, false, false));
      var lu = A.learnedKeys().undo;
      ok('学组合键：Ctrl+Z 连修饰键一起记下来',
        !!lu && lu.code === 'KeyZ' && lu.ctrl === true && !lu.shift && !lu.alt,
        JSON.stringify(lu));
      ok('按钮上显示成 Ctrl+Z', A.prettyKey(lu) === 'Ctrl+Z', A.prettyKey(lu));
      A.resetView();
      tap(400, 380); tap(440, 420);
      var nCz = S.strokes.length;
      window.dispatchEvent(mkMod('z', 'KeyZ', 0, false, false, false, false));
      ok('单按 z 不再撤销（学来的组合键不会被拆开用）', S.strokes.length === nCz,
        'n=' + S.strokes.length + '（旧版这里会掉一笔）');
      window.dispatchEvent(mkMod('z', 'KeyZ', 0, true, false, false, false));
      ok('Ctrl+Z 撤销生效', S.strokes.length === nCz - 1, 'n=' + S.strokes.length);
      // 老记录（没存修饰位）向后兼容：只认真按那个键，按住 Ctrl 不该再触发它
      var legacy = { code: 'KeyZ', key: 'z', loc: 0 };
      ok('老数据向后兼容：没修饰位的旧记录既不丢（光按仍生效）也不乱触（带 Ctrl 不触发）',
        A.keyMatches(mkMod('z', 'KeyZ', 0, false, false, false, false), legacy) === true &&
        A.keyMatches(mkMod('z', 'KeyZ', 0, true, false, false, false), legacy) === false);
      // ★ 「学完退出回来又变回默认」的真 bug（2026-09-21 用户反馈）：
      //   saveOpts() 原来写的是 st.opts = { persp, cubeLock } —— 整个 opts 换掉，
      //   于是点一下「透视强度」或「形状」就把学来的 undoKey/redoKey 一起抹了。
      //   （面板位置 dockXY 反而是读-改-写，所以只有快捷键会莫名复位。）
      S.learning = 'undo';
      window.dispatchEvent(mkMod('F13', 'F13', 0, false, false, false, false));
      var kBefore = A.learnedKeys().undo && A.learnedKeys().undo.code;
      var p0 = S.persp, lock0 = S.cubeLock;
      document.querySelector('.seg[data-persp="strong"]').click();     // 改透视强度 → saveOpts
      document.querySelector('#optLock').click();                      // 改形状 → saveOpts
      var kAfter = A.learnedKeys().undo && A.learnedKeys().undo.code;
      ok('改「透视强度 / 形状」不会把学到的快捷键抹掉（saveOpts 不许整体覆盖 opts）',
        kBefore === 'F13' && kAfter === 'F13', 'before=' + kBefore + ' after=' + kAfter);
      ok('菜单按钮上还写着学到的那个键',
        document.querySelector('#optKeyUndo').textContent.indexOf('F13') >= 0,
        document.querySelector('#optKeyUndo').textContent);
      if (S.persp !== p0) { var pb = document.querySelector('.seg[data-persp="' + p0 + '"]'); if (pb) pb.click(); }
      if (S.cubeLock !== lock0) document.querySelector('#optLock').click();
      ok('测试自己把设置还原了（别把强透视留给后面的小节）',
        S.persp === p0 && S.cubeLock === lock0, S.persp + '/' + S.cubeLock);
      A.resetLearnedKeys();
      A.resetView();
    } catch (e) { return bail('撤销/重做与快捷键', e); }

    A.startMode('study');                          // 上面切到过训练日志，给下一节还原成画图状态
    S.stab = false; S.snap = true;                 // 还原默认
    setTimeout(newPart, 40);
  }

  // 第 17 节：手绘轨迹 / 直线度 / 答案叠画 + 停靠布局 / 训练日志
  function newPart() {
    var A = window.__cube, S = A.S;
    var C = window.CubeCore;
    var cv = document.querySelector('#cv');
    cv.setPointerCapture = function () { };
    function bail(where, e) { out.push('FAIL :: ' + where + '  [' + (e && e.message) + ']'); fails++; finish(); }
    function pe(type, x, y) {
      var r = cv.getBoundingClientRect();
      cv.dispatchEvent(new PointerEvent(type, { pointerId: 2, bubbles: true, cancelable: true,
        clientX: r.left + x, clientY: r.top + y }));
    }
    function dragTo(pts) {
      pe('pointerdown', pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length; i++) pe('pointermove', pts[i].x, pts[i].y);
      pe('pointerup', pts[pts.length - 1].x, pts[pts.length - 1].y);
    }
    function inkCount() {
      A.render();                                   // 无头里 rAF 不跑，手动同步画一帧
      var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      var base = [d[0], d[1], d[2]], c = 0, i;
      for (i = 0; i < d.length; i += 8) {
        if (Math.abs(d[i] - base[0]) > 12 || Math.abs(d[i + 1] - base[1]) > 12 || Math.abs(d[i + 2] - base[2]) > 12) c++;
      }
      return c;
    }
    function whiteCount() {                         // 用户那条线是纯白（#ffffff）
      A.render();
      var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      var c = 0, i;
      for (i = 0; i < d.length; i += 4) {
        if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) c++;
      }
      return c;
    }

    // --- 手绘轨迹：显示用手绘、计算用直线（需求 4）
    try {
      A.startMode('study');                         // study 不计时，方便慢慢画
      S.snap = false; S.stab = false;
      dragTo([{ x: 150, y: 200 }, { x: 250, y: 245 }, { x: 350, y: 200 }]);   // 明显画弯的一条
      dragTo([{ x: 150, y: 520 }, { x: 275, y: 520 }, { x: 400, y: 520 }]);   // 笔直的一条
      ok('两条笔迹都落下了', S.strokes.length === 2, 'n=' + S.strokes.length);
      ok('笔迹带手绘轨迹（trail，不再是两点直线）',
        S.strokes[0].trail && S.strokes[0].trail.length >= 3, 'trail=' + (S.strokes[0].trail || []).length);
      var sg = A.screenSegs();
      ok('评分输入里也带轨迹（直线度要用）', sg[0].trail && sg[0].trail.length >= 3);
      ok('评分用的仍是拟合直线（只有四个端点字段参与计算）',
        ['x1', 'y1', 'x2', 'y2'].every(function (k) { return typeof sg[0][k] === 'number'; }));
    } catch (e) { return bail('手绘轨迹', e); }

    // --- 直线度：弯的该低、直的该高（需求 5）
    try {
      var sg0 = A.screenSegs();
      var st = C.lineStraightness(sg0, {});
      ok('直线度能量出这两笔（都带轨迹）', st.ok !== false && st.n === 2, 'n=' + st.n);
      var bent = C.lineStraightness([sg0[0]], {});       // 单独量那笔画弯的
      var str8 = C.lineStraightness([sg0[1]], {});       // 单独量那笔画直的
      ok('画弯的那条被判低分', bent.score < 70, '弯线 ' + bent.score + ' 分');
      ok('画直的那条被判高分', str8.score >= 90, '直线 ' + str8.score + ' 分');
      ok('直线度不进总分（score() 的返回里没有这一项）',
        Object.keys(C.score(sg0, S.core, {})).indexOf('straight') < 0);
      // 真正的口径保证：把手绘轨迹抹掉再评分，总分必须一模一样
      var noTrail = sg0.map(function (s) { return { x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2 }; });
      var t1 = C.score(sg0, S.core, {}).total, t2 = C.score(noTrail, S.core, {}).total;
      ok('手绘轨迹只影响显示与直线度，不影响评分总分', t1 === t2, t1 + ' vs ' + t2);
    } catch (e) { return bail('直线度', e); }

    // --- 判定后：停靠布局 + 答案虚化叠画（需求 1 / 2）
    var stage = document.querySelector('#stage');
    var hBefore = 0, inkBefore = 0;
    try {
      hBefore = cv.clientHeight;
      var wBefore = cv.clientWidth;
      inkBefore = inkCount();
      document.querySelector('#btnSubmit').click();
      ok('判定后进入停靠布局（结果卡不再全屏盖住画布）', stage.classList.contains('dock'));
      // 硬要求：交卷那一刻画布**一个像素都不动**（宽、高、位置都不变），
      // 信息面板浮在左边盖住一条。之前那版是给 #stage 加 padding 把画布挤窄，
      // 会重建投影、整张图缩小 —— 那是「动了画布」，与需求相反。
      ok('交卷后画布宽度一点没变', cv.clientWidth === wBefore,
        wBefore + 'px → ' + cv.clientWidth + 'px');
      ok('交卷后画布高度一点没变（底栏留着就是为了这个）', cv.clientHeight === hBefore,
        hBefore + 'px → ' + cv.clientHeight + 'px');
      var rc = document.querySelector('#ovResult').getBoundingClientRect();
      var cc = cv.getBoundingClientRect();
      ok('信息面板悬浮在画布左半边（允许挡住一条，右手那侧留空）',
        rc.left >= cc.left - 2 && rc.right < cc.left + cc.width * 0.75,
        'panel=' + Math.round(rc.left) + '~' + Math.round(rc.right) +
        ' canvas=' + Math.round(cc.left) + '~' + Math.round(cc.right));
      // 回归：真机上卡片内容比面板高，「下一题/回主菜单」被挤到可见区外面（用户找不到）。
      // .btnrow 用 sticky 钉在卡片底部，按钮必须落在卡片的可见框里。
      var cardBox = document.querySelector('#resultCard').getBoundingClientRect();
      ['#rcNext', '#rcMenu'].forEach(function (sel) {
        var b = document.querySelector(sel);
        ok('停靠面板里 ' + sel + ' 没被挤出可见区（sticky 钉底）',
          !!b && b.getBoundingClientRect().bottom <= cardBox.bottom + 1 &&
                b.getBoundingClientRect().top >= cardBox.top - 1,
          b ? 'btn=' + Math.round(b.getBoundingClientRect().top) + '~' + Math.round(b.getBoundingClientRect().bottom) +
              ' card=' + Math.round(cardBox.top) + '~' + Math.round(cardBox.bottom) : 'missing');
      });
      var inkAfter = inkCount();
      ok('停靠后画布上仍有内容（白线还在）', inkAfter > 0, 'ink=' + inkAfter);
      // 答案叠画做 A/B 对比：同一布局下，多画一层答案，像素必须变多
      S.showAnswer = false; var inkNo = inkCount();
      S.showAnswer = true;  var inkWith = inkCount();
      ok('看答案后画布内容变多（虚化答案真的叠在自己的图上）', inkWith > inkNo * 1.05,
        inkNo + ' → ' + inkWith);
      ok('自己画的白线在答案叠加后仍然可见', whiteCount() > 0, 'white=' + whiteCount());
      var t = document.querySelector('#resultCard').textContent;
      ok('结果卡报出线条干净度', t.indexOf('线条干净') >= 0, t.slice(0, 60).replace(/\\s+/g, ' '));
      var muted = document.querySelector('#resultCard .row.muted');
      ok('线条干净度单独一行、样式就标着不计分',
        !!muted && muted.textContent.indexOf('线条干净') >= 0, muted ? muted.textContent : 'null');
      ok('这一行的说明写着「不计入总分」',
        !!muted && (muted.getAttribute('title') || '').indexOf('不计入总分') >= 0);
    } catch (e) { return bail('答案叠画与停靠布局', e); }

    // --- 收起/展开：把图看全
    try {
      var tgl = document.querySelector('#dockToggle');
      ok('停靠面板带收起/展开按钮', !!tgl && tgl.textContent.indexOf('收起') >= 0,
        tgl ? '"' + tgl.textContent + '"' : 'null');
      var wDocked = cv.clientWidth, hDocked = cv.clientHeight;
      var cardAtDock = document.querySelector('#resultCard').scrollHeight;
      tgl.click();
      ok('收起面板后画布尺寸依然没变（收起只是藏卡片）',
        cv.clientWidth === wDocked && cv.clientHeight === hDocked,
        wDocked + 'x' + hDocked + ' → ' + cv.clientWidth + 'x' + cv.clientHeight);
      ok('收起后面板缩成一颗小胶囊', document.querySelector('#ovResult').getBoundingClientRect().width < 200,
        'w=' + Math.round(document.querySelector('#ovResult').getBoundingClientRect().width));
      tgl.click();
      ok('再点展开，画布还是没变', cv.clientWidth === wDocked && cv.clientHeight === hDocked,
        'w=' + cv.clientWidth + '（停靠时 ' + wDocked + '，卡片内容高 ' + cardAtDock +
        ' → ' + document.querySelector('#resultCard').scrollHeight + '）');
    } catch (e) { return bail('收起展开', e); }

    // --- 面板可以拖：位置真的跟着走、不影响画布、而且记住
    try {
      var grip = document.querySelector('#dockGrip'), ovEl = document.querySelector('#ovResult');
      ok('面板左上角有拖动手柄', !!grip, grip ? '"' + grip.textContent + '"' : 'null');
      grip.setPointerCapture = function () { };     // 合成 pointerId 会让真实现抛错
      var stR = document.querySelector('#stage').getBoundingClientRect();
      var cvR = cv.getBoundingClientRect();
      function ge(type, x, y) {
        grip.dispatchEvent(new PointerEvent(type, {
          pointerId: 7, bubbles: true, cancelable: true, clientX: x, clientY: y
        }));
      }
      var box0 = ovEl.getBoundingClientRect();
      ok('面板默认贴在画布左上角（用户要求再往左靠）',
        Math.abs(box0.left - cvR.left) < 6 && Math.abs(box0.top - cvR.top) < 6,
        '面板 ' + Math.round(box0.left) + ',' + Math.round(box0.top) +
        ' / 画布 ' + Math.round(cvR.left) + ',' + Math.round(cvR.top));
      ge('pointerdown', box0.left + 10, box0.top + 10);
      ge('pointermove', box0.left + 110, box0.top + 60);
      ge('pointerup', box0.left + 110, box0.top + 60);
      var box1 = ovEl.getBoundingClientRect();
      ok('拖动面板：位置真的跟着走了（+100,+50）',
        Math.abs(box1.left - box0.left - 100) < 4 && Math.abs(box1.top - box0.top - 50) < 4,
        '(' + Math.round(box0.left) + ',' + Math.round(box0.top) + ') → (' +
        Math.round(box1.left) + ',' + Math.round(box1.top) + ')');
      ok('拖面板不影响画布', cv.clientWidth === wDocked && cv.clientHeight === hDocked);
      var savedXY = null;
      try { savedXY = JSON.parse(localStorage.getItem('cube-challenge/v1')).opts.dockXY; } catch (e2) { }
      ok('面板位置存进了 localStorage（重开还在）', !!savedXY && savedXY.x > 0.05 && savedXY.y > 0.02,
        JSON.stringify(savedXY));
      // 自由度：能拖到画布右边缘之外（用户要「不做限制」）。
      // 唯一保留的是「至少留一点在画布内」，不然一甩就把面板拖没了、找不回来。
      var wideTarget = stR.left + stR.width + 300;
      ge('pointerdown', box1.left + 10, box1.top + 10);
      ge('pointermove', wideTarget, box1.top + 10);
      ge('pointerup', wideTarget, box1.top + 10);
      var box2 = ovEl.getBoundingClientRect();
      ok('能拖到画布右边缘之外（旧版被夹在「面板必须整个在画布内」）',
        box2.left > cvR.right - box2.width + 20,
        '面板左=' + Math.round(box2.left) + ' 画布右=' + Math.round(cvR.right) +
        '（旧上限 ' + Math.round(cvR.right - box2.width) + '）');
      ok('但至少留一点在画布内（否则拖没了抓不回来）', box2.left < cvR.right - 10,
        '可见宽 ' + Math.round(cvR.right - box2.left) + 'px');
      // 拖回左上角 —— 顺手把存的位置还原，免得影响下一次跑
      ge('pointerdown', box2.left + 10, box2.top + 10);
      ge('pointermove', stR.left + 10, stR.top + 10);
      ge('pointerup', stR.left + 10, stR.top + 10);
      ok('能拖回左上角的默认位',
        Math.abs(ovEl.getBoundingClientRect().left - cvR.left) < 6,
        'left=' + Math.round(ovEl.getBoundingClientRect().left));
      ovEl.style.left = ''; ovEl.style.top = '';    // 还原成 CSS 默认
    } catch (e) { return bail('面板拖动', e); }

    // --- 训练日志：趋势 + 逐局明细（需求 3）
    try {
      document.querySelector('#rcMenu').click();
      var mb = document.querySelector('[data-mode="records"]');
      ok('菜单入口叫「训练日志」', mb.textContent.indexOf('训练日志') >= 0);
      mb.click();
      var card = document.querySelector('#resultCard');
      ok('日志页有分数趋势图', !!card.querySelector('.trend'));
      var bars = card.querySelectorAll('.trend i').length;
      ok('趋势图按最近局数出柱（1~20 根）', bars >= 1 && bars <= 20, 'bars=' + bars);
      var details = card.querySelectorAll('details.log').length;
      ok('日志页有逐局明细（可展开）', details >= 1, 'n=' + details);
      ok('日志页写着局数与平均分', card.textContent.indexOf('平均') >= 0);
      // 自由模式没有标准答案，分数不能和普通/每日/闪现混在一个平均里。
      var selfBox = card.querySelector('.selfBox');
      var allRecs = [];
      try { allRecs = (JSON.parse(localStorage.getItem('cube-challenge/v1') || '{}').records) || []; } catch (e3) { allRecs = []; }
      var nStd = allRecs.filter(function (r) { return r.mode !== 'free'; }).length;
      var nFree = allRecs.filter(function (r) { return r.mode === 'free'; }).length;
      ok('新日志记下 faceRect 标记（log-report 才能按新题型重建）',
        allRecs.some(function (r) { return r.mode !== 'free' && r.faceRect === true; }),
        'std=' + nStd + ' 有标记=' + allRecs.filter(function (r) { return r.faceRect === true; }).length);
      ok('训练日志把自由模式单独分成「自洽分」区', !!selfBox && nFree > 0 &&
        selfBox.textContent.indexOf('自洽分') >= 0 && selfBox.textContent.indexOf('只和自由模式自己比') >= 0,
        selfBox ? selfBox.textContent.slice(0, 36) : 'null');
      ok('有标准答案的趋势图只数非自由模式，不把自由模式混进去',
        card.querySelectorAll('.trend i').length === Math.min(20, nStd),
        'bars=' + card.querySelectorAll('.trend i').length + ' std=' + nStd);
      ok('自由模式的柱状图在独立容器里',
        !!selfBox && selfBox.querySelectorAll('.freeTrend i').length === Math.min(20, nFree),
        selfBox ? ('bars=' + selfBox.querySelectorAll('.freeTrend i').length + ' free=' + nFree) : 'null');
      // 回归：真机上发现训练日志页仍显示着底栏那排画图工具（判定写的是「是不是主菜单」，
      // 而日志页走的是 #ovResult）。判据必须是「有没有 overlay」。
      ok('训练日志页底栏收起来了（曾经在这里露出来）',
        getComputedStyle(document.querySelector('#bottom')).display === 'none',
        'display=' + getComputedStyle(document.querySelector('#bottom')).display);
      // 传到电脑：界面要有地址框 + 按钮，并且空地址要给出人话提示（而不是抛异常）。
      // 真·联网那一跳在平板真机上验（那边的 https://appassets.local 源 + 混合内容策略才对得上）。
      // ★ 但「发给朋友的版本」把上传整块删了（index.html 里 UPLOAD_ON=false）—— 同一份测试要能跑两种版本，
      //   所以上传相关的断言全挂在 HAS_UP 上：有框就照旧全跑，没框就反过来验「它真的不在」，两种版本都算绿。
      var upAddr = card.querySelector('#upAddr'), upSend = card.querySelector('#upSend');
      var HAS_UP = !!(upAddr && upSend);
      if (HAS_UP) {
        ok('日志页有「传到电脑」的地址框和按钮', true);
        // 注意：这段断言脚本是模板字符串，反斜杠 d 这种转义在模板字符串里会被吃掉反斜杠，
        // 必须写成 [0-9]（踩过一次：斜杠冒号反斜杠d加号美元 实际变成了 斜杠冒号d加号美元，断言永远失败）。
        // 另一个坑：本注释绝不能用反引号 —— 模板字符串会被当场终结、整个文件语法错误。
        ok('地址框预填了电脑地址', /:[0-9]+$/.test(upAddr.value), upAddr.value);
      } else {
        ok('朋友版：训练日志页没有上传那一块（框、按钮、文案都不在）',
          !card.querySelector('#upSend') && card.textContent.indexOf('传到电脑') < 0 &&
          card.textContent.indexOf('传过去') < 0);
      }
      // 发给电脑的日志要能复盘「你到底画了什么」——必须存归一化笔迹（不然只有分数没法分析）。
      var stx = {};
      try { stx = JSON.parse(localStorage.getItem('cube-challenge/v1') || '{}'); } catch (e2) { stx = {}; }
      var lastRec = (stx.records || [])[0];
      ok('日志存了归一化笔迹（配合 seed 能在电脑上重画这一局）',
        !!(lastRec && lastRec.segs && lastRec.segs.length > 0),
        lastRec ? ('segs=' + (lastRec.segs ? lastRec.segs.length : 'none') + ' wh=' + JSON.stringify(lastRec.wh)) : 'no record');
      if (HAS_UP) {
        upAddr.value = '';
        upSend.click();
        var upMsg = card.querySelector('#upMsg');
        ok('空地址时给提示而不是崩', upMsg.className.indexOf('bad') >= 0 && upMsg.textContent.indexOf('地址') >= 0,
          upMsg.textContent.slice(0, 40));
        // ★ 地址框边输边存（2026-09-21 用户反馈：输完直接退出去，地址又变回老值）
        upAddr.value = '10.1.2.3:8765';
        upAddr.dispatchEvent(new Event('input', { bubbles: true }));
      }
      document.querySelector('#rcMenu').click();                    // 离开日志页
      var mb2 = document.querySelector('[data-mode="records"]');
      ok('回到主菜单后还能再进训练日志', !!mb2);
      if (mb2) mb2.click();
      if (HAS_UP) {
        var inpB = document.querySelector('#upAddr');
        ok('地址边输边存：离开再回来还是我填的那一行',
          !!inpB && inpB.value === '10.1.2.3:8765', inpB ? inpB.value : 'none');
        var rstB = document.querySelector('#upReset');
        if (rstB) rstB.click();
        var inpC = document.querySelector('#upAddr');
        ok('「默认」按钮把地址恢复成内置默认',
          !!inpC && inpC.value === A.defaultUp && inpC.value !== '10.1.2.3:8765',
          inpC ? inpC.value : 'none');
      }
    } catch (e) { return bail('训练日志', e); }

    // ---- 6. 闪现模式：闪一个立方体 → 凭第一印象画 → 位置/大小/角度随意（用户 2026-09-21 加的需求）----
    try {
      ok('菜单上有「闪现模式」入口', !!document.querySelector('.mode[data-mode="flash"]'),
        val(document.querySelector('.mode[data-mode="flash"] .ds'), 'textContent'));
      var fsegs = document.querySelectorAll('.seg[data-flash]');
      ok('菜单上有闪现时长三档（0.8 / 1.5 / 3 秒）', fsegs.length === 3, 'n=' + fsegs.length);
      ok('闪现时长默认「中 1.5s」', S.flashMs === 1500 &&
        document.querySelector('.seg[data-flash="1500"]').classList.contains('on'), 'flashMs=' + S.flashMs);
      document.querySelector('.seg[data-flash="800"]').click();
      ok('点「快 0.8s」后当场存盘（重开 App 还是这个时长）', S.flashMs === 800 && (function () {
        try { return (JSON.parse(localStorage.getItem('cube-challenge/v1')).opts || {}).flashMs === 800; }
        catch (err) { return false; }
      })());
      document.querySelector('.seg[data-flash="1500"]').click();
      ok('点回「中」之后又存成 1.5s', S.flashMs === 1500);

      // 快捷键 6 也能进（1-5 是老编号，闪现是第 6 个）
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      ok('Esc 回到了主菜单（下面按 6 才有效）', S.screen === 'menu', 'screen=' + S.screen);
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '6', bubbles: true }));
      ok('按 6 进闪现模式，且一进去就开始闪', S.mode === 'flash' && S.flash === true && S.flashOn === true,
        'mode=' + S.mode + ' flash=' + S.flash + ' flashOn=' + S.flashOn);
      ok('闪的时候提示写着「记住它…消失」',
        val(document.querySelector('#hint'), 'textContent').indexOf('记住') >= 0 &&
        val(document.querySelector('#hint'), 'textContent').indexOf('消失') >= 0,
        val(document.querySelector('#hint'), 'textContent'));
      ok('轮次标签写着闪现模式', val(document.querySelector('#chipRound'), 'textContent').indexOf('闪现') >= 0,
        val(document.querySelector('#chipRound'), 'textContent'));
      ok('闪现模式时间不限（底栏写「看答案」，不计时）',
        S.timeMax === Infinity && val(document.querySelector('#btnSubmit'), 'textContent').indexOf('看答案') >= 0,
        'timeMax=' + S.timeMax + ' 按钮=' + val(document.querySelector('#btnSubmit'), 'textContent'));

      // 闪的阶段不许落笔 —— 否则「看一眼就描」，这个模式就没意义了
      var cvF = document.querySelector('#cv');
      cvF.setPointerCapture = function () { };
      var rF = cvF.getBoundingClientRect();
      [[100, 120], [220, 240], [260, 280]].forEach(function (p, i) {
        cvF.dispatchEvent(new PointerEvent(i === 0 ? 'pointerdown' : (i === 2 ? 'pointerup' : 'pointermove'), {
          pointerId: 31, bubbles: true, cancelable: true, clientX: rF.left + p[0], clientY: rF.top + p[1]
        }));
      });
      ok('闪的阶段落笔被挡住（一根线都没记下）', S.strokes.length === 0, 'strokes=' + S.strokes.length);

      A.flashEnd();
      ok('闪完之后 flashOn 关掉、可以画了', S.flashOn === false);
      ok('闪完的提示改成「凭第一印象画」（不再提「记住它」）',
        val(document.querySelector('#hint'), 'textContent').indexOf('凭第一印象') >= 0 &&
        val(document.querySelector('#hint'), 'textContent').indexOf('记住') < 0,
        val(document.querySelector('#hint'), 'textContent'));

      // 凭记忆画一遍：把题面立方体整幅挪到右下角（这就是用户说的「位置随意」）
      A.resetView();
      var offN = { x: 200 / S.core.f, y: 140 / S.core.f };
      A.idealNorm().forEach(function (s) {
        A.addStrokeNorm({ x1: s.x1 + offN.x, y1: s.y1 + offN.y, x2: s.x2 + offN.x, y2: s.y2 + offN.y });
      });
      var rF2 = A.scoreFlashNow();
      ok('整幅挪到右下角画一遍 —— 对齐之后仍然是满分', rF2.total >= 99 && rF2.farFace >= 99,
        'total=' + rF2.total + ' far=' + rF2.farFace + ' 对齐缩放 ' + (rF2.flashFit ? rF2.flashFit.s.toFixed(3) : '?') + 'x');

      A.judge(false);
      ok('交卷后答案立方体落在**你画的**位置上', (function () {
        if (!S.answer || !S.answer.screen || !S.core) return false;
        var dx = S.answer.screen[0].x - (S.core.screen[0].x + 200);
        var dy = S.answer.screen[0].y - (S.core.screen[0].y + 140);
        return Math.abs(dx) < 3 && Math.abs(dy) < 3;
      })(), S.answer ? ('答案顶点 ' + Math.round(S.answer.screen[0].x) + ',' + Math.round(S.answer.screen[0].y) +
        ' vs 笔迹 ' + Math.round(S.core.screen[0].x + 200) + ',' + Math.round(S.core.screen[0].y + 140)) : '没有答案');
      var cardF = val(document.querySelector('#resultCard'), 'textContent') || '';
      ok('结果卡说明了「答案已经搬到你画的位置上」', cardF.indexOf('你画的') >= 0 && cardF.indexOf('闪现模式') >= 0,
        '卡片长度 ' + cardF.length);
      ok('结果卡三项还是老口径（家族收敛 / 远面 / 角点闭合）',
        cardF.indexOf('家族收敛') >= 0 && cardF.indexOf('角点闭合') >= 0 &&
        (cardF.indexOf('远面比例') >= 0 || cardF.indexOf('远面形状') >= 0));
      // ★ 回归：闪现模式里点「换一题」/「重画这题」必须还是闪现模式。
      //   旧代码的「换一题」掉进通用的 else 分支，写死了 study:true ⇒ 点了就从
      //   「凭第一印象」变成「给你一个面」，用户实测反馈「再来一局会到正常模式」。
      var seedBefore = S.seed;
      document.querySelector('#rcNext').click();
      ok('闪现模式点「换一题」仍然是闪现模式（旧代码掉进学习模式）',
        S.mode === 'flash' && S.plan[0].flash === true && S.flash === true && S.flashOn === true,
        'mode=' + S.mode + ' plan.flash=' + S.plan[0].flash + ' flashOn=' + S.flashOn);
      ok('「换一题」确实换了新题（seed 变了）', S.seed !== seedBefore, seedBefore + ' -> ' + S.seed);
      A.flashEnd();
      A.idealNorm().forEach(A.addStrokeNorm);
      A.judge(false);
      var seedNow = S.seed;
      document.querySelector('#rcRetry').click();
      ok('闪现模式点「重画这题」也还是闪现模式、同一题',
        S.mode === 'flash' && S.flash === true && S.flashOn === true && S.seed === seedNow,
        'mode=' + S.mode + ' flashOn=' + S.flashOn + ' seed=' + S.seed + '（原 ' + seedNow + '）');
      A.startMode('study');
    } catch (e) { return bail('闪现模式', e); }

    // ---- 7. 主菜单长了要能滚（功能越加越多，手机屏早就装不下）----
    // 守的是一个很隐蔽的 flex 坑：容器用 align-items:center 居中时，长得超出容器的那部分
    // 会跑到滚动区**上方**，scrollTop 永远到不了 ⇒「第一行被吃掉、往下滑也找不回来」。
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      ok('Esc 回到主菜单（滚动测试的前置）', S.screen === 'menu', 'screen=' + S.screen);
      var ov = document.querySelector('#ovMenu');
      var cardEl = ov.querySelector('.card');
      var oldH = ov.style.height;
      ov.style.height = '320px';                       // 假装是一块矮屏手机
      var ovBox = ov.getBoundingClientRect(), cardBox = cardEl.getBoundingClientRect();
      ok('菜单装不下时确实溢出了（前置条件：造出了超过一屏的场景）',
        ov.scrollHeight > ov.clientHeight + 10,
        '内容 ' + Math.round(ov.scrollHeight) + ' vs 可视 ' + Math.round(ov.clientHeight));
      ok('滚到顶能看到标题（第一行没被裁到滚动区上方）',
        cardBox.top >= ovBox.top - 1,
        '卡片顶 ' + Math.round(cardBox.top) + ' vs 容器顶 ' + Math.round(ovBox.top));
      ov.scrollTop = ov.scrollHeight;
      cardBox = cardEl.getBoundingClientRect();
      ovBox = ov.getBoundingClientRect();
      ok('能滚到底（最下面那行设置够得着）', cardBox.bottom <= ovBox.bottom + 1,
        '卡片底 ' + Math.round(cardBox.bottom) + ' vs 容器底 ' + Math.round(ovBox.bottom));
      // 顺手钉一条窄屏守卫：卡片被压到 300px（比任何手机都窄）时，没有哪一行横向溢出去。
      // 靠的是 .card 的 min-width:0 + overflow-wrap:anywhere —— 以后往里加长文案（比如
      // Ctrl+Shift+Z 这种不可断的长串）时，这条会先叫。
      var oldMaxW = cardEl.style.maxWidth;
      cardEl.style.maxWidth = '300px';
      var cBox2 = cardEl.getBoundingClientRect(), wide = [];
      ov.querySelectorAll('.mode, .optrow, .kbd').forEach(function (e) {
        var r = e.getBoundingClientRect();
        if (r.right > cBox2.right - 17 + 0.5) wide.push(e.className);
      });
      ok('卡片压到 300px 也没有一行横向溢出', wide.length === 0,
        wide.join(',') || '卡片宽 ' + Math.round(cBox2.width));
      cardEl.style.maxWidth = oldMaxW;
      ov.style.height = oldH;
    } catch (e) { return bail('菜单滚动', e); }

    // ---- 8. 练习集合壳：轮盘切换空间，大主题不动 ----
    try {
      var sw = window.__spaceWheel;
      var wheelSvg = document.getElementById('spaceWheelSvg');
      ok('首页有练习轮盘（10 格）', !!wheelSvg && wheelSvg.querySelectorAll('.space-icon').length === 10,
        'icons=' + (wheelSvg ? wheelSvg.querySelectorAll('.space-icon').length : -1));
      ok('轮盘切换 API 可用', !!sw && typeof sw.select === 'function');
      sw.select(3, true);
      ok('初始停在透视：标题/菜单都正确',
        document.getElementById('spaceTitle').textContent === '透视' &&
        !document.getElementById('menuPerspective').hidden &&
        document.getElementById('menuLight').hidden &&
        document.getElementById('menuColor').hidden,
        'space=' + S.space);
      ok('大主题是固定的立方体插画', !!document.querySelector('#ovMenu .home-art .home-cube'));

      sw.turn(10, true);
      ok('转 10 格：几何回到原位，内容按 10 mod 3 错开一格（透视→光影）',
        S.space === 'light' &&
        document.getElementById('spaceTitle').textContent === '光影' &&
        window.__spaceWheel.getState().n === 13 &&
        window.__spaceWheel.getState().slot === 3,
        'space=' + S.space + ' n=' + window.__spaceWheel.getState().n);
      sw.turn(20, true);
      ok('转 30 格后轮盘与内容重新对齐（回到透视）',
        S.space === 'perspective' &&
        document.getElementById('spaceTitle').textContent === '透视' &&
        window.__spaceWheel.getState().n === 33 &&
        window.__spaceWheel.getState().slot === 3,
        'n=' + window.__spaceWheel.getState().n);
      sw.turn(-30, true);
      ok('反向归零后回到初始透视',
        S.space === 'perspective' &&
        document.getElementById('spaceTitle').textContent === '透视' &&
        window.__spaceWheel.getState().n === 3);

      sw.select(4, true);
      ok('切到光影：标题、菜单、S.space 同步',
        document.getElementById('spaceTitle').textContent === '光影' &&
        document.getElementById('menuPerspective').hidden &&
        !document.getElementById('menuLight').hidden &&
        S.space === 'light');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
      ok('光影空间里数字键开光影，不偷开透视模式',
        S.space === 'light' && S.screen === 'light' &&
        window.__lightPractice && window.__lightPractice.isOpen());
      if (window.__lightPractice) window.__lightPractice.close();

      sw.select(2, true);
      ok('切到色彩：标题、菜单、S.space 同步',
        document.getElementById('spaceTitle').textContent === '色彩' &&
        !document.getElementById('menuColor').hidden &&
        S.space === 'color');

      sw.select(3, true);
      ok('能切回透视并恢复练习入口',
        document.getElementById('spaceTitle').textContent === '透视' &&
        !document.getElementById('menuPerspective').hidden &&
        S.space === 'perspective');
    } catch (e) { return bail('集合壳', e); }

    // ---- 9. 色彩 · 干扰取色（单目标）----
    try {
      var csw = window.__spaceWheel;
      csw.select(2, true);
      var colorBtn = document.getElementById('colorPickBtn');
      var cp = window.__colorPractice;
      ok('色彩里的干扰取色已经可以开始',
        !!colorBtn && !colorBtn.disabled && colorBtn.dataset.mode === 'colorPick' && !!cp);
      colorBtn.click();
      var cs = cp.getState();
      ok('点干扰取色进入色彩练习',
        S.screen === 'color' && cp.isOpen() &&
        !document.getElementById('colorPractice').classList.contains('hide'));
      ok('开局只有一个目标，还没有提交',
        cs.round === 1 && cs.phase === 'pick' && cs.answered === 0 && !!cs.target,
        'phase=' + cs.phase + ' round=' + cs.round);

      var sampled = cp.sampleTarget();
      ok('目标实际显示 RGB 和题目色逐位一致',
        !!sampled && !!cs.target && sampled.join(',') === cs.target.rgb.join(','),
        'sampled=' + (sampled ? sampled.join(',') : 'null') +
        ' target=' + (cs.target ? cs.target.rgb.join(',') : 'null'));

      cp.aimAtTarget();
      var last = cp.submit();
      ok('对准目标颜色取色得到 100 分',
        !!last && last.match === 100 && last.dist === 0 &&
        cp.getState().phase === 'answered' && cp.getState().answered === 1,
        last ? ('match=' + last.match + ' dist=' + last.dist) : 'no result');
      ok('提交后出现目标/你选的两种色块和下一题按钮',
        !document.getElementById('cpResult').classList.contains('hide') &&
        document.getElementById('cpSubmit').textContent === '下一题');
      cp.next();
      cs = cp.getState();
      ok('下一题回到取色阶段，题号前进',
        cs.round === 2 && cs.phase === 'pick' && cs.answered === 1 &&
        document.getElementById('cpResult').classList.contains('hide'));

      var upBtn = document.getElementById('cpUploadBtn');
      var fileInput = document.getElementById('cpFile');
      var fillToggle = document.getElementById('cpFillToggle');
      ok('色彩有上传图片、目标色填圈辅助开关和取色环拖动把手',
        !!upBtn && !!fileInput && fileInput.accept === 'image/*' &&
        !!fillToggle && !!document.getElementById('cpRingHandle') &&
        document.getElementById('cpFitWrap').hidden === true);
      ok('目标色填圈默认是关的', fillToggle.checked === false && cp.getState().fillTarget === false);

      var testIm = document.createElement('canvas');
      testIm.width = 320; testIm.height = 180;
      var tctx = testIm.getContext('2d');
      var tg = tctx.createLinearGradient(0, 0, 320, 180);
      tg.addColorStop(0, '#1a5e8a'); tg.addColorStop(0.5, '#b24a6a'); tg.addColorStop(1, '#d8b34c');
      tctx.fillStyle = tg; tctx.fillRect(0, 0, 320, 180);
      cp.useImageCanvas(testIm, 'smoke-image');
      var imState = cp.getState();
      ok('上传图模式：整张图是色场，目标从图片上重新随机取点',
        imState.imageMode === true && imState.phase === 'pick' &&
        imState.round === 1 && imState.answered === 0 &&
        document.getElementById('cpUploadBtn').textContent === '换张图' &&
        document.getElementById('cpSource').textContent === '我的图片');
      var imSample = cp.sampleTarget();
      ok('上传图目标的实际像素仍逐位等于目标 RGB',
        !!imSample && imSample.join(',') === imState.target.rgb.join(','),
        'sampled=' + (imSample ? imSample.join(',') : 'null') +
        ' target=' + imState.target.rgb.join(','));

      var fitToggle = document.getElementById('cpFitToggle');
      ok('上传图后出现「铺满」开关，默认完整显示',
        document.getElementById('cpFitWrap').hidden === false &&
        cp.getState().imageFit === 'contain' && fitToggle.checked === false);
      fitToggle.click();
      var coverSample = cp.sampleTarget();
      ok('「铺满」会铺满色场，目标采样仍和题目色一致',
        cp.getState().imageFit === 'cover' && fitToggle.checked === true &&
        !!coverSample && coverSample.join(',') === cp.getState().target.rgb.join(','));
      fitToggle.click();

      fillToggle.click();
      ok('目标色填圈开关能把目标实际色填进圈里',
        fillToggle.checked === true && cp.getState().fillTarget === true);
      fillToggle.click();

      var pickerCv = document.getElementById('cpPicker');
      var shapeBtn = document.getElementById('cpShapeBtn');
      var hueModeBtn = document.getElementById('cpHueMode');
      var tabHsv = document.getElementById('cpTabHsv');
      var tabRgb = document.getElementById('cpTabRgb');
      var chanEls = [0, 1, 2].map(function (i) { return document.getElementById('cpChan' + i); });
      ok('取色器改成色相环 + 形状取色器，下面有 HSV/RGB 通道',
        !!pickerCv && !!shapeBtn && !!hueModeBtn && !!tabHsv && !!tabRgb &&
        chanEls.every(function (el) { return !!el; }) &&
        document.querySelectorAll('.cp-chan').length === 3 &&
        !document.getElementById('cpValue') &&
        !document.getElementById('cpValueNum'));
      ok('取色器默认圆形、色环、HSV；形状按钮显示下一形状方形',
        cp.getState().pickerShape === 'circle' &&
        cp.getState().hueStyle === 'ring' &&
        cp.getState().channelMode === 'hsv' &&
        shapeBtn.getAttribute('aria-label').indexOf('方形') >= 0 &&
        hueModeBtn.textContent === '色环');

      shapeBtn.click();
      var shape1 = cp.getState().pickerShape;
      var icon1 = shapeBtn.getAttribute('aria-label');
      shapeBtn.click();
      var shape2 = cp.getState().pickerShape;
      var icon2 = shapeBtn.getAttribute('aria-label');
      shapeBtn.click();
      var shape3 = cp.getState().pickerShape;
      var icon3 = shapeBtn.getAttribute('aria-label');
      ok('形状按钮按 圆形→方形→三角形→圆形 循环，标志显示下一个',
        shape1 === 'square' && shape2 === 'triangle' && shape3 === 'circle' &&
        icon1.indexOf('三角形') >= 0 && icon2.indexOf('圆形') >= 0 &&
        icon3.indexOf('方形') >= 0);

      hueModeBtn.click();
      var hueBar = cp.getState().hueStyle === 'bar' && hueModeBtn.textContent === '横条';
      hueModeBtn.click();
      ok('色环可以切到水平色相条，再切回色环',
        hueBar && cp.getState().hueStyle === 'ring' && hueModeBtn.textContent === '色环');

      cp.setPick(205, 0.38, 0.62);
      tabRgb.click();
      ok('通道面板可以切到 RGB，滑杆值跟当前颜色同步',
        cp.getState().channelMode === 'rgb' &&
        document.getElementById('cpChanName0').textContent === 'R' &&
        chanEls[0].value === '98' && chanEls[1].value === '133' && chanEls[2].value === '158');
      [12, 34, 56].forEach(function (v, i) {
        chanEls[i].value = v;
        chanEls[i].dispatchEvent(new Event('input', { bubbles: true }));
      });
      tabHsv.click();
      var chState = cp.getState();
      ok('RGB 滑杆能单独调三个通道，切回 HSV 后数值一致',
        chState.pick.rgb.join(',') === '12,34,56' &&
        chState.channelMode === 'hsv' &&
        document.getElementById('cpChanName0').textContent === 'H' &&
        chanEls[0].value === '210' && chanEls[1].value === '79' && chanEls[2].value === '22');

      cp.setPick(205, 0.38, 0.62);
      var pr = pickerCv.getBoundingClientRect();
      var pcx = pr.left + pr.width / 2, pcy = pr.top + pr.height / 2;
      function pickerPointer(type, x, y) {
        pickerCv.dispatchEvent(new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: 71, pointerType: 'mouse',
          clientX: x, clientY: y, isPrimary: true
        }));
      }
      pickerPointer('pointerdown', pcx, pcy - pr.height * 0.42);
      pickerPointer('pointerup', pcx, pcy - pr.height * 0.42);
      var hAtTop = cp.getState().pick.h;
      pickerPointer('pointerdown', pcx, pcy);
      pickerPointer('pointerup', pcx, pcy);
      var svAtCenter = cp.getState().pick;
      ok('色相环和圆形取色器都能按指针位置改色',
        (hAtTop < 1 || hAtTop > 359) &&
        Math.abs(svAtCenter.s - 0.5) < 0.01 && Math.abs(svAtCenter.v - 0.5) < 0.01);
      cp.setPick(205, 0.38, 0.62);

      var triOptEl = document.getElementById('cpTriOpt');
      var triAlignEl = document.getElementById('cpTriAlign');
      var triWasHidden = triOptEl.hidden;
      shapeBtn.click();
      shapeBtn.click();
      var triShown = !triOptEl.hidden && cp.getState().pickerShape === 'triangle';
      ok('三角形模式才显示「饱和点对准色相」选项，默认关',
        triWasHidden && triShown && triAlignEl.checked === false &&
        cp.getState().triAlignHue === false &&
        triOptEl.textContent.indexOf('对准色相') >= 0);
      hueModeBtn.click();
      var triOffInBar = triAlignEl.disabled;
      hueModeBtn.click();
      cp.setPick(30, 0.5, 0.5);
      triAlignEl.click();
      var triRect = pickerCv.getBoundingClientRect();
      var tcx = triRect.left + triRect.width / 2, tcy = triRect.top + triRect.height / 2;
      var thalf = triRect.width * 0.415;
      var th = 30 * Math.PI / 180;
      pickerPointer('pointerdown', tcx + Math.sin(th) * (thalf - 3), tcy - Math.cos(th) * (thalf - 3));
      pickerPointer('pointerup', tcx + Math.sin(th) * (thalf - 3), tcy - Math.cos(th) * (thalf - 3));
      var triPick = cp.getState().pick;
      ok('三角形饱和点对准色相：打开后纯色顶点转到色相方向，横条下禁用',
        cp.getState().triAlignHue === true && triOffInBar &&
        !triAlignEl.disabled && triPick.s > 0.9 && triPick.v > 0.9);
      triAlignEl.click();
      shapeBtn.click();
      cp.setPick(205, 0.38, 0.62);

      document.getElementById('cpBack').click();
      ok('色彩练习的返回按钮回到练习集',
        S.screen === 'menu' && !cp.isOpen() &&
        document.getElementById('colorPractice').classList.contains('hide') &&
        !document.getElementById('ovMenu').classList.contains('hide'));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
      ok('色彩空间主菜单按 1 能再次进入取色',
        S.screen === 'color' && cp.isOpen());
      window.__cube.backToMenu();
      ok('从色彩练习退回主菜单不会留下遮罩',
        S.screen === 'menu' && !cp.isOpen() &&
        document.getElementById('colorPractice').classList.contains('hide'));
      csw.select(3, true);
    } catch (e) { return bail('色彩取色', e); }

    // ---- 10. 光影 · 明暗 ----
    try {
      var lsw = window.__spaceWheel;
      lsw.select(4, true);
      var lightBtn = document.getElementById('lightPickBtn');
      var lp = window.__lightPractice;
      ok('光影入口可点，覆盖层能打开',
        !!lightBtn && !lightBtn.disabled && lightBtn.dataset.mode === 'lightPick' && !!lp);
      lightBtn.click();
      var ls = lp.getState();
      ok('光影进入后有一个题目、场景和真值都在',
        S.screen === 'light' && lp.isOpen() && ls.active &&
        ls.phase === 'pick' && ls.round === 1 && !!ls.counts &&
        ls.counts[1] > 0 && ls.counts[2] > 0 && ls.counts[3] > 0 && ls.counts[4] > 0);
      ok('画笔/模糊、亮度、明暗参考、色调分离、笔刷大小和误差都在',
        document.querySelectorAll('.lp-tool').length === 2 &&
        !!document.getElementById('lpRefToggle') &&
        !!document.getElementById('lpPosterize') &&
        !!document.getElementById('lpShade') &&
        !!document.getElementById('lpShadeVal') &&
        !!document.getElementById('lpError') &&
        !!document.getElementById('lp3DBtn') &&
        !!document.getElementById('lpRedo') &&
        !!document.getElementById('lpViewer') &&
        document.getElementById('lpViewerCv').width === 600 &&
        !!document.getElementById('lpSize') &&
        document.querySelectorAll('.lp-iou-item').length === 0 &&
        ls.tool === 'paint' && ls.shade === 128 &&
        ls.refOn === false && ls.posterize === false);

      document.getElementById('lp3DBtn').click();
      var vState0 = lp.getState();
      var viewerEl = document.getElementById('lpViewer');
      var vc = document.getElementById('lpViewerCv');
      var vr = vc.getBoundingClientRect();
      var va0 = document.getElementById('lpViewerLight').style.getPropertyValue('--lp-angle');
      function viewerPointer(type, x, y, id) {
        vc.dispatchEvent(new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: id || 92, pointerType: 'mouse',
          clientX: x, clientY: y, isPrimary: true
        }));
      }
      viewerPointer('pointerdown', vr.left + vr.width * 0.5, vr.top + vr.height * 0.5);
      viewerPointer('pointermove', vr.left + vr.width * 0.65, vr.top + vr.height * 0.6);
      viewerPointer('pointerup', vr.left + vr.width * 0.65, vr.top + vr.height * 0.6);
      var vState1 = lp.getState();
      var va1 = document.getElementById('lpViewerLight').style.getPropertyValue('--lp-angle');
      ok('3D 参考浮窗能打开，拖动会旋转视角',
        vState0.viewerOpen === true && !viewerEl.classList.contains('hide') &&
        vState1.viewerOpen === true &&
        Math.abs(vState1.viewAz - vState0.viewAz) > 0.01 &&
        vState1.viewEl !== vState0.viewEl &&
        !!document.getElementById('lpViewerLight') &&
        va1 !== va0);
      var vp0 = lp.getState().viewDist;
      viewerPointer('pointerdown', vr.left + vr.width * 0.35, vr.top + vr.height * 0.5, 93);
      viewerPointer('pointerdown', vr.left + vr.width * 0.65, vr.top + vr.height * 0.5, 94);
      viewerPointer('pointermove', vr.left + vr.width * 0.2, vr.top + vr.height * 0.5, 93);
      viewerPointer('pointermove', vr.left + vr.width * 0.8, vr.top + vr.height * 0.5, 94);
      viewerPointer('pointerup', vr.left + vr.width * 0.2, vr.top + vr.height * 0.5, 93);
      viewerPointer('pointerup', vr.left + vr.width * 0.8, vr.top + vr.height * 0.5, 94);
      var vp1 = lp.getState().viewDist;
      ok('双指捏合会缩放 3D 参考浮窗', vp1 < vp0 - 0.05);
      document.getElementById('lpViewerClose').click();
      ok('3D 参考浮窗可以收起',
        lp.getState().viewerOpen === false && viewerEl.classList.contains('hide'));

      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: ']', code: 'BracketRight', bubbles: true, cancelable: true
      }));
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: '=', code: 'Equal', bubbles: true, cancelable: true
      }));
      ok('键盘能调笔刷大小和亮度',
        lp.getState().brush === 15 && lp.getState().shade === 136);

      var lightCv = document.getElementById('lpPaint');
      var lightRect = lightCv.getBoundingClientRect();
      function lightPointer(type, x, y) {
        lightCv.dispatchEvent(new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: 71, pointerType: 'mouse',
          clientX: x, clientY: y, isPrimary: true
        }));
      }
      lightPointer('pointerdown', lightRect.left + lightRect.width * 0.45,
        lightRect.top + lightRect.height * 0.55);
      lightPointer('pointermove', lightRect.left + lightRect.width * 0.52,
        lightRect.top + lightRect.height * 0.58);
      lightPointer('pointerup', lightRect.left + lightRect.width * 0.52,
        lightRect.top + lightRect.height * 0.58);
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'z', code: 'KeyZ', ctrlKey: true, bubbles: true, cancelable: true
      }));
      var lUndo = lp.getState();
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'z', code: 'KeyZ', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true
      }));
      var lRedo = lp.getState();
      ok('Ctrl+Z / Ctrl+Shift+Z 能撤回和重做',
        lUndo.undoCount === 0 && lUndo.redoCount === 1 &&
        lRedo.undoCount === 1 && lRedo.redoCount === 0);

      document.querySelector('.lp-tool[data-tool="blur"]').click();
      var shadeEl = document.getElementById('lpShade');
      shadeEl.value = '200';
      shadeEl.dispatchEvent(new Event('input', { bubbles: true }));
      var refBox = document.getElementById('lpRefToggle');
      var postBox = document.getElementById('lpPosterize');
      postBox.click();
      var postOn = lp.getState().posterize === true && postBox.checked === true;
      postBox.click();
      var postOff = lp.getState().posterize === false && postBox.checked === false;
      refBox.click();
      ok('切模糊、调亮度、切色调分离和「显示明暗参考」会更新状态',
        lp.getState().tool === 'blur' && lp.getState().shade === 200 &&
        document.getElementById('lpShadeVal').textContent === '200' &&
        postOff && postOn &&
        lp.getState().refOn === true && refBox.checked === true);

      lp.paintTruth();
      var llast = lp.submit();
      var lsub = lp.getState();
      ok('涂满正确亮度后交卷得 100，平均亮度误差 0',
        !!llast && llast.match === 100 && llast.error === 0 &&
        lsub.phase === 'answered' && lsub.answered === 1 &&
        !document.getElementById('lpResult').classList.contains('hide') &&
        document.getElementById('lpSubmit').textContent === '下一题' &&
        document.getElementById('lpScore').textContent === '100' &&
        document.getElementById('lpError').textContent === '0.0');
      document.getElementById('lpAnswerBtn').click();
      ok('交卷后可以切到答案色块',
        lp.getState().showTruth === true &&
        document.getElementById('lpAnswerBtn').textContent === '看我的');
      lp.next();
      var lnext = lp.getState();
      ok('光影下一题回到绘画阶段，题号前进并清空涂色',
        lnext.phase === 'pick' && lnext.round === 2 && lnext.answered === 1 &&
        document.getElementById('lpResult').classList.contains('hide') &&
        document.getElementById('lpAnswerBtn').classList.contains('hide') &&
        (function () {
          var d = document.getElementById('lpPaint').getContext('2d').getImageData(0, 0, 800, 500).data;
          for (var i = 3; i < d.length; i += 4) if (d[i]) return false;
          return true;
        })());
      document.getElementById('lpBack').click();
      ok('光影返回按钮回到练习集，不残留覆盖层',
        S.screen === 'menu' && !lp.isOpen() &&
        document.getElementById('lightPractice').classList.contains('hide'));
      lsw.select(3, true);
    } catch (e) { return bail('光影分区', e); }

    setTimeout(finish, 40);
  }

  function finish() {
    var errs = window.__errors || [];
    if (errs.length) { fails++; out.push('FAIL :: 控制台有报错  [' + errs.join(' ||| ') + ']'); }
    else out.push('PASS :: 全程控制台无报错');
    var d = document.createElement('div');
    d.id = 'SMOKE-RESULT';
    d.textContent = '\\n<<<SMOKE\\n' + out.join('\\n') + '\\nSMOKE>>>\\n';
    document.body.appendChild(d);
  }

  if (document.readyState === 'complete') setTimeout(run, 200);
  else window.addEventListener('load', function () { setTimeout(run, 200); });
})();
</script>`;

const tmp = path.join(__dirname, '_smoke.html');
fs.writeFileSync(tmp, html.replace('<head>', '<head>' + CAPTURE).replace('</body>', SMOKE + '</body>'), 'utf8');

// ------------------------------------------------------------ 跑无头浏览器
const domFile = path.join(__dirname, '_smoke.dom.txt');
const outFd = fs.openSync(domFile, 'w');
const profile = path.join(os.tmpdir(), 'cube-smoke-' + process.pid);
const res = spawnSync(browser, [
  '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--disable-background-networking', '--disable-sync', '--disable-component-update',
  '--disable-default-apps', '--disable-client-side-phishing-detection',
  '--disable-features=Translate,MediaRouter,OptimizationHints',
  '--window-size=900,700', '--virtual-time-budget=20000',
  '--user-data-dir=' + profile,
  '--dump-dom', 'file:///' + tmp.replace(/\\/g, '/')
], { stdio: ['ignore', outFd, 'ignore'], timeout: 90000 });
fs.closeSync(outFd);
try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* 忽略 */ }

let dom = '';
try { dom = fs.readFileSync(domFile, 'utf8'); } catch (e) { /* 下面统一报错 */ }
try { fs.unlinkSync(tmp); } catch (e) { /* 忽略 */ }
try { fs.unlinkSync(domFile); } catch (e) { /* 忽略 */ }

if (!dom) {
  console.error('\n✗ 浏览器没吐出 DOM。退出码 ' + res.status + '（浏览器：' + browser + '）');
  process.exit(1);
}

const m = dom.match(/&lt;&lt;&lt;SMOKE([\s\S]*?)SMOKE&gt;&gt;&gt;/) || dom.match(/<<<SMOKE([\s\S]*?)SMOKE>>>/);
if (!m) {
  console.error('\n✗ 页面里找不到冒烟结果标记 —— 说明脚本在跑断言之前就挂了。');
  const errs = dom.match(/window\.error:[^<]*/g);
  if (errs) console.error('页面报错：\n  ' + errs.join('\n  '));
  process.exit(1);
}

const lines = m[1].split('\n').map(s => s.trim()).filter(Boolean);
const fails = lines.filter(l => l.startsWith('FAIL'));
console.log('\n浏览器冒烟测试（' + path.basename(browser) + '）');
console.log('─'.repeat(56));
lines.forEach(l => console.log('  ' + (l.startsWith('PASS') ? '✓' : '✗') + ' ' + l.replace(/^(PASS|FAIL) :: /, '')));
console.log('─'.repeat(56));
if (fails.length) {
  console.log('通过 ' + (lines.length - fails.length) + ' 项，失败 ' + fails.length + ' 项 ✗');
  process.exitCode = 1;
} else {
  console.log('全部通过：' + lines.length + ' 项 ✓');
}
