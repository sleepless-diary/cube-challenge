// F:\Projects\cube-challenge\log-server.js
// 训练日志接收端 —— 在电脑上跑：node log-server.js
// 平板 App 里点「传到电脑」→ POST 本机 → 存成 logs\cube-log-<时间>.json（并追加到 logs\all.jsonl）
//
// 零依赖。默认端口 8765，想换：set PORT=9000 && node log-server.js
// 监听 0.0.0.0，所以走 Tailscale / 局域网都能连；启动时会把可用地址打出来。

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT || 8765);
const DIR = path.join(__dirname, 'logs');
fs.mkdirSync(DIR, { recursive: true });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Max-Age': '86400'
};

const stamp = () => {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
};

function localAddrs() {
  const out = [];
  const ifs = os.networkInterfaces();
  for (const name of Object.keys(ifs)) {
    for (const a of ifs[name] || []) {
      if (a.family === 'IPv4' && !a.internal) out.push({ name, addr: a.address });
    }
  }
  return out;
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }

  if (req.method === 'GET') {
    // 用平板浏览器打开 http://<电脑IP>:8765/ 就能确认服务活着
    const body = '立方体挑战 · 训练日志接收端在跑。\n端口 ' + PORT + '\n已收到 ' + received + ' 份。\n收件目录 ' + DIR + '\n';
    res.writeHead(200, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, CORS));
    return res.end(body);
  }

  if (req.method !== 'POST') { res.writeHead(405, CORS); return res.end('only POST/GET'); }

  let chunks = [], size = 0, tooBig = false;
  req.on('data', (c) => {
    size += c.length;
    if (size > 8 * 1024 * 1024) { tooBig = true; req.destroy(); return; }   // 8MB 上限，防跑飞
    chunks.push(c);
  });
  req.on('end', () => {
    if (tooBig) { res.writeHead(413, CORS); return res.end('too big'); }
    const raw = Buffer.concat(chunks).toString('utf8');
    let data = null, pretty = raw;
    try { data = JSON.parse(raw); pretty = JSON.stringify(data, null, 2); } catch (e) { /* 非 JSON 就原样存 */ }

    const file = path.join(DIR, 'cube-log-' + stamp() + '.json');
    fs.writeFileSync(file, pretty, 'utf8');
    fs.appendFileSync(path.join(DIR, 'all.jsonl'), JSON.stringify({ at: new Date().toISOString(), from: req.socket.remoteAddress, data: data || raw }) + '\n', 'utf8');

    received++;
    const n = data && Array.isArray(data.records) ? data.records.length : 0;
    console.log('[' + new Date().toLocaleTimeString() + '] 收到 ' + path.basename(file) + '  ' + n + ' 局  来自 ' + req.socket.remoteAddress);
    res.writeHead(200, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, CORS));
    res.end(JSON.stringify({ ok: true, file: path.basename(file), records: n }));
  });
});

let received = 0;

server.listen(PORT, '0.0.0.0', () => {
  console.log('立方体挑战 · 训练日志接收端已启动');
  console.log('  收件目录: ' + DIR);
  console.log('  在平板的 App 里把地址填成下面任意一行（带端口）:');
  for (const a of localAddrs()) console.log('    ' + a.addr + ':' + PORT + '   (' + a.name + ')');
  console.log('  自测: 电脑浏览器打开 http://127.0.0.1:' + PORT + '/');
  console.log('  停止: Ctrl+C');
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error('端口 ' + PORT + ' 已被占用。换个端口：set PORT=8766 && node log-server.js');
  else console.error('启动失败: ' + e.message);
  process.exit(1);
});
