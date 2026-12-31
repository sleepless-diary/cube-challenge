// 立方体挑战 · 把打包好的电脑版改成「发给朋友的版本」
//
//   用法： node make-friend.js <立方体挑战.html> [使用说明.txt]
//
// 为什么要有这一步：
//   「训练日志 → 📤 传到电脑」是 POST 到**我自己电脑**上跑的 log-server.js 的。
//   朋友没有那台电脑，界面上留着一个永远连不上的框只会让人困惑（用户 2026-09 反馈
//   「成绩上传关了」⇒ 发给朋友的版本把这块删掉，自己的版本留着）。
//
// 怎么删的：
//   不是第二套实现、不是 fork —— 同一份 index.html，只把里面那一行开关
//   `var UPLOAD_ON = true;` 翻成 false（upBoxHtml 直接不返回那块 DOM，接线也不接）。
//   成绩记录、趋势图、导出全在本机，不受影响。
//
// 顺手把说明书里那段「上传功能」说明换成一句话（朋友版没有上传，说明书里不该提）。

const fs = require('fs');

const args = process.argv.slice(2);
const htmlPath = args[0];
const readmePath = args[1];

if (!htmlPath) {
  console.error('  用法：node make-friend.js <立方体挑战.html> [使用说明.txt]');
  process.exit(2);
}

// ---- 1. 翻开关（必须恰好命中一次，否则宁可失败也别发出去）----
const NEEDLE = 'var UPLOAD_ON = true;';
const html = fs.readFileSync(htmlPath, 'utf8');
const hits = html.split(NEEDLE).length - 1;
if (hits !== 1) {
  console.error('  期望恰好 1 处 "' + NEEDLE + '"，实际 ' + hits + ' 处 —— 别发这个包');
  process.exit(1);
}
fs.writeFileSync(htmlPath, html.replace(NEEDLE, 'var UPLOAD_ON = false;'), 'utf8');
console.log('  [1b] UPLOAD_ON 翻成 false：上传那一块不再渲染');

// ---- 2. 说明书里那段上传说明 ----
if (readmePath && fs.existsSync(readmePath)) {
  const txt = fs.readFileSync(readmePath, 'utf8');
  const re = /· 「训练日志」里那个上传功能[\s\S]*?才会联网。/;
  if (!re.test(txt)) {
    console.error('  说明书里没找到那段上传说明 —— 模板改过了？别发这个包');
    process.exit(1);
  }
  fs.writeFileSync(
    readmePath,
    txt.replace(re, '· 训练日志只存在你自己的浏览器里 —— 这个版本不联网、不上传任何数据。'),
    'utf8'
  );
  console.log('  [2b] 说明书里那段上传说明 → 换成本机记录的一句话');
}
