// 本地靜態伺服器：把生成的 HTML 以 text/html 對外提供（Supabase 公開 CDN 會強制
// text/plain，瀏覽器不會執行，所以改用這台伺服器 + 隧道）。
// 啟動：node artifact-serve/server.mjs
// 對外：經 Cloudflare 隧道，只公開這個 port。

import { createServer } from 'node:http'
import { readFile, stat, mkdir } from 'node:fs/promises'
import { join, extname, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.PORT || 8080)
const HOST = process.env.HOST || '127.0.0.1'
const ROOT = join(fileURLToPath(new URL('.', import.meta.url)))
// 成果檔放在 artifact-serve/artifacts/；URL 路徑已含 /artifacts/ 前綴，
// 所以 ROOT 就是公開根，URL 直接對應到 ROOT 下。
const PUB = ROOT
// 成果清單只列 artifacts/ 資料夾裡的 .html
const ARTIFACTS_DIR = join(ROOT, 'artifacts')
const TOKEN = process.env.PUBLISH_TOKEN || '' // 非空時要求 ?t=<token>，限制只有持連結者可訪

// .html/.htm 一律以 text/html 送出（可執行）；其餘依副檔名
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
}

// 首頁：列出已發布的成果（可點）。用普通字串，避免背號巢狀解析問題。
const INDEX = [
  '<!doctype html><html lang=zh-Hant><head><meta charset=utf-8>',
  '<meta name=viewport content="width=device-width,initial-scale=1">',
  '<title>Kuby 已發布成果</title>',
  '<style>',
  ':root{color-scheme:dark}',
  'body{margin:0;background:#0b0d12;color:#e8eaf0;font:15px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans TC",sans-serif}',
  '.wrap{max-width:820px;margin:0 auto;padding:48px 20px}',
  'h1{font-size:22px;margin:0 0 6px}',
  'p.sub{color:#9aa3b2;margin:0 0 28px}',
  'a.card{display:block;padding:14px 16px;margin:0 0 10px;background:#141821;border:1px solid #232a36;border-radius:12px;color:#e8eaf0;text-decoration:none}',
  'a.card:hover{border-color:#5b8cff}',
  '.empty{color:#9aa3b2}',
  '.tag{font-size:12px;color:#7f8aa0}',
  '</style></head><body><div class=wrap>',
  '<h1>🚀 Kuby 已發布的成果</h1>',
  '<p class=sub>以下連結皆為 AI 團隊實作、可獨立開啟執行。</p>',
  '<div id=list class=empty>載入中…</div>',
  '</div>',
  '<script>',
  'fetch("artifacts.json").then(function(r){return r.json();}).then(function(list){',
  '  var el=document.getElementById("list");',
  '  if(!list||!list.length){el.innerHTML="<p class=empty>尚無已發布成果。在 App 產生並發布後，會自動列出在這裡。</p>";return;}',
  '  el.innerHTML=list.map(function(x){',
  '    var t=x.title?String(x.title).replace(/[<>&]/g,function(c){return {"<":"&lt;",">":"&gt;","&":"&amp;"}[c];}):"（無標題）";',
  '    var d=x.time?new Date(x.time).toLocaleString():"";',
  '    var a=document.createElement("a");a.className="card";a.href=x.path;',
  '    a.innerHTML="<strong>"+t+"</strong><div class=tag>"+d+"</div>";return a.outerHTML;',
  '  }).join("");',
  '}).catch(function(){document.getElementById("list").innerHTML="<p class=empty>尚無已發布成果。</p>";});',
  '</script>',
  '</body></html>',
].join('')

const server = createServer(async (req, res) => {
  // 存取控制：有 token 時要求 ?t=，否則只讓根/首頁與靜態檔過
  if (TOKEN) {
    const u = new URL(req.url || '', 'http://x')
    if (u.pathname !== '/' && u.pathname !== '/index.html') {
      if (u.searchParams.get('t') !== TOKEN) { res.writeHead(403); res.end('Forbidden'); return }
    }
  }

  let pathname = decodeURIComponent((req.url || '/').split('?')[0])
  if (pathname === '/') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(INDEX)
    return
  }

  // 防止路徑穿越
  let rel = normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '')
  // 根目錄下的 artifacts.json 由伺服器產生，不在磁碟
  if (rel === 'artifacts.json') {
    try {
      const { readdir } = await import('node:fs/promises')
      const files = await readdir(ARTIFACTS_DIR)
      const items = await Promise.all(
        files
          .filter((f) => f.endsWith('.html') || f.endsWith('.htm'))
          .map(async (f) => {
            let title = f
            try {
              const buf = await readFile(join(PUB, f))
              const m = buf.toString('utf8').match(/<title>(.*?)<\/title>/i)
              if (m) title = m[1]
            } catch { /* ignore */ }
            return { path: `artifacts/${f}`, title, time: Date.now() }
          }),
      )
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(items))
    } catch {
      res.writeHead(500); res.end('[]')
    }
    return
  }

  const abs = join(PUB, rel)
  const ext = extname(abs).toLowerCase()
  try {
    const info = await stat(abs)
    if (!info.isFile()) throw new Error('not file')
    const buf = await readFile(abs)
    res.writeHead(200, {
      'content-type': TYPES[ext] || 'application/octet-stream',
      'content-type-options': 'nosniff',
      'cache-control': 'no-cache',
    })
    res.end(buf)
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('Not found')
  }
})

server.listen(PORT, HOST, () => {
  console.log(`[artifact-serve] http://${HOST}:${PORT}  (serves text/html; token=${TOKEN ? 'ON' : 'OFF'})`)
})
