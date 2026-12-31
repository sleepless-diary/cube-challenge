# 立方体挑战 · 电脑版打包
#
#   用法： .\build-desktop.ps1            → 你自己的版本（带「传到电脑」上传框）
#          .\build-desktop.ps1 -Friend    → 发给朋友的版本（上传那一块整段不渲染）
#   产物： dist\desktop\                  ← 直接发给朋友的文件夹
#          dist\cube-challenge-desktop.zip ← 要发就发这个（一个压缩包）
#          -Friend 时改成 dist\desktop-friend\ 与 dist\cube-challenge-desktop-friend.zip
#
# ★ 电脑版和手机版是**同一份 index.html** —— 不复制代码、不做分支、不搞第二套实现。
#   唯一的区别只是「怎么送到对方手上」：手机走 APK，电脑走这个文件夹。
#   所以改完 index.html，重新跑一次本脚本（和 build-apk.ps1）就行。
# ★ 「朋友版」同样不是第二套实现：同一份 html，只把里面那一行 `var UPLOAD_ON = true;`
#   翻成 false —— 上传是 POST 到我自己电脑上跑的 log-server.js，朋友没有那台电脑，
#   留一个连不上的框只会让人困惑（用户 2026-09 反馈「成绩上传关了」）。
#   这一步交给 node make-friend.js，它同时把说明书里那段上传说明也换掉。

param([switch]$Friend)

$root = $PSScriptRoot
$out  = Join-Path $root $(if ($Friend) { 'dist\desktop-friend' } else { 'dist\desktop' })
$zip  = Join-Path $root $(if ($Friend) { 'dist\cube-challenge-desktop-friend.zip' } else { 'dist\cube-challenge-desktop.zip' })
$srcHtml = Join-Path $root 'index.html'
$srcDir  = Join-Path $root 'desktop-src'

if (-not (Test-Path $srcHtml)) { Write-Host '  找不到 index.html，先确认在项目根目录跑'; exit 1 }

Remove-Item $out -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $out | Out-Null

# ---- 1. 页面本体（改名成中文，朋友一眼知道那是什么） ----
$html = Join-Path $out '立方体挑战.html'
Copy-Item $srcHtml $html -Force
Write-Host ('  [1] index.html  ->  立方体挑战.html   {0:N1} KB' -f ((Get-Item $html).Length / 1KB))

# ---- 2. 使用说明：读进来再以 UTF8 写出（PS 5.1 的 -Encoding UTF8 会带 BOM，
#         记事本打开中文才不会乱码） ----
$readmeSrc = Join-Path $srcDir '使用说明.txt'
$readmeDst = Join-Path $out '使用说明.txt'
if (Test-Path $readmeSrc) {
    $text = Get-Content $readmeSrc -Raw -Encoding UTF8
    Set-Content -Path $readmeDst -Value $text -Encoding UTF8
    Write-Host '  [2] 使用说明.txt'
}

# ---- 2b. 朋友版：翻掉上传开关 + 换掉说明书里那段上传说明（同一个 node 脚本，一次跑完）----
#          ★ 只在打包出来的副本上动，源 index.html 一个字节都不碰；改不到就整体失败，
#            免得把一个「看起来像朋友版、其实还带着上传框」的包发出去。
if ($Friend) {
    & node (Join-Path $root 'make-friend.js') $html $readmeDst
    if ($LASTEXITCODE -ne 0) { Write-Host '  朋友版失败：开关没翻成 / 说明书模板变了 —— 别发这个包'; exit 1 }
    if (-not (Select-String -Path $html -Pattern 'UPLOAD_ON = false' -SimpleMatch -Quiet)) {
        Write-Host '  自检失败：打包出来的 html 里没看到 UPLOAD_ON = false'; exit 1
    }
}

# ---- 3. 启动器：双击万一没打开（.html 默认程序被改过）时的备选 ----
$batSrc = Join-Path $srcDir 'launch.bat'
if (Test-Path $batSrc) {
    Copy-Item $batSrc (Join-Path $out '启动.bat') -Force
    Write-Host '  [3] 启动.bat'
}

# ---- 4. 打包。用 ZipFile 而不是 Compress-Archive：PS 5.1 的 Compress-Archive
#         对中文文件名处理不干净（可能乱码），ZipFile 会正确写上 UTF-8 标志位。 ----
Add-Type -AssemblyName System.IO.Compression.FileSystem
Remove-Item $zip -Force -ErrorAction SilentlyContinue
[System.IO.Compression.ZipFile]::CreateFromDirectory(
    $out, $zip, [System.IO.Compression.CompressionLevel]::Optimal, $false)

# 校验一下压缩包里的文件名没坏
$z = [System.IO.Compression.ZipFile]::OpenRead($zip)
Write-Host '  [4] 压缩包内容：'
foreach ($e in $z.Entries) { Write-Host ('        {0}   ({1:N1} KB)' -f $e.FullName, ($e.Length / 1KB)) }
$z.Dispose()

Write-Host ''
Write-Host ('  完成：' + $zip + '   (' + [math]::Round((Get-Item $zip).Length / 1KB, 1) + ' KB)')
if ($Friend) {
    Write-Host '  这一包是「朋友版」：上传那一块已经删掉，可以直接发。'
} else {
    Write-Host '  这个是「自己的版本」（带上传）。要发给朋友就加 -Friend 重跑一次。'
}

