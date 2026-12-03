// 依 Intent + 答案產生對應的產物 HTML。
// 每一種類型產出不同的頁面，而不是永遠的預約頁。

import { ARTIFACT_COLORS, DEFAULT_ARTIFACT_COLOR } from './theme'
import type { ProductKind } from './intent'

export interface ArtifactInput {
  idea: string
  intent: { kind: ProductKind; title: string; summary: string; color: string }
  answers: Record<string, string>
}

function resolveColor(answers: Record<string, string>, fallback: string): string {
  const key = answers.qc_color
  return (key && ARTIFACT_COLORS[key]) || fallback || DEFAULT_ARTIFACT_COLOR
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

const shell = (c: string, title: string, body: string, scripts = '') =>
  `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>
:root{--c:${c}}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,"PingFang TC","Microsoft JhengHei",sans-serif;color:#1f2937;background:#fff}
a{color:var(--c);text-decoration:none}
.hero{background:linear-gradient(135deg,var(--c),#0f172a);color:#fff;padding:72px 24px;text-align:center}
.hero h1{font-size:38px;margin:0 0 12px;font-weight:800;letter-spacing:-.02em}
.hero p{opacity:.92;margin:0 auto;max-width:560px;font-size:17px;line-height:1.6}
.cta{display:inline-block;margin-top:22px;background:#fff;color:var(--c);padding:12px 26px;border-radius:999px;font-weight:700;cursor:pointer;border:0;font-size:15px}
.section{max-width:1080px;margin:0 auto;padding:56px 24px}
.section h2{font-size:26px;text-align:center;margin:0 0 8px}
.section .sub{text-align:center;color:#6b7280;margin:0 0 32px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.card{background:#f9fafb;border:1px solid #eef;border-radius:16px;padding:22px}
.card h3{margin:0 0 6px;font-size:17px}
.card p{margin:0;color:#6b7280;font-size:14px;line-height:1.5}
.row{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}
.pill{padding:8px 16px;border-radius:999px;background:#f3f4f6;font-size:13px}
.footer{text-align:center;color:#9ca3af;font-size:12px;padding:28px;border-top:1px solid #f0f0f0;margin-top:24px}
.badge{display:inline-block;background:rgba(255,255,255,.18);padding:4px 12px;border-radius:999px;font-size:12px;letter-spacing:.08em}
</style></head><body>${body}${scripts ? `<script>${scripts}</script>` : ''}
</body></html>`

// ── 共用區塊 ──
function hero(kindTitle: string, tagline: string, ctaLabel: string) {
  return `<div class="hero"><span class="badge">由 Kuby 多 agent 團隊生成</span>
<h1>${esc(kindTitle)}</h1><p>${esc(tagline)}</p>
<button class="cta" onclick="alert('CTA（demo）')">${esc(ctaLabel)}</button></div>`
}

// ── 各種產物 ──
function saasPage(i: ArtifactInput, c: string) {
  const billing = i.answers.qc_billing === 'free' ? '全免費' : i.answers.qc_billing === 'oneoff' ? '一次性付費' : '訂閱制'
  const features = [
    ['自動化工作流', '把重複任務交給 AI，節省每週 10 小時。'],
    ['即時儀表板', '關鍵指標一眼看懂，支援匯出。'],
    ['團隊協作', '邀請成員、設定權限，全員同步。'],
    ['安全合規', '端到端加密，SOC2 級別防護。'],
  ]
  const prices: { name: string; price: string; period: string; feats: string[]; hot?: boolean }[] = [
    { name: 'Starter', price: '0', period: '每月', feats: ['3 個專案', '社群支援', '基本分析'] },
    { name: 'Pro', price: '499', period: '每月', feats: ['無限專案', '進階分析', '優先支援'], hot: true },
    { name: 'Max', price: '1299', period: '每月', feats: ['全部 Pro', '專屬客服', 'SSO'] },
  ]
  const cards = features.map((f) => `<div class="card"><h3>${f[0]}</h3><p>${f[1]}</p></div>`).join('')
  const tiers = prices
    .map(
      (p) =>
        `<div class="card" style="${p.hot ? 'border:2px solid var(--c);transform:scale(1.03)' : ''}">
<h3>${p.name}${p.hot ? ' ⭐' : ''}</h3><p style="font-size:32px;font-weight:800;color:#111">$${p.price}<span style="font-size:14px;color:#999">/${p.period}</span></p>
<ul style="list-style:none;padding:0;margin:16px 0 0">${p.feats.map((s) => `<li style="padding:6px 0;color:#374151">✓ ${s}</li>`).join('')}</ul></div>`,
    )
    .join('')
  const body =
    hero(i.intent.title, i.intent.summary, '免費開始') +
    `<div class="section"><h2>功能亮點</h2><p class="sub">讓你的團隊跑得更快</p><div class="grid">${cards}</div></div>` +
    `<div class="section" style="background:#f9fafb"><h2>計費方案（${billing}）</h2><p class="sub">隨時升降級</p><div class="grid">${tiers}</div></div>` +
    `<div class="section"><h2>準備好了嗎？</h2><p class="sub">兩分鐘內建立你的第一個專案</p>
<div class="row"><button class="cta">立即開始</button><button class="cta" style="background:var(--c);color:#fff">預約 demo</button></div></div>` +
    `<div class="footer">由 Kuby 生成 · 品牌色 ${c}</div>`
  return shell(c, i.intent.title, body)
}

function ecommercePage(i: ArtifactInput, c: string) {
  const items = [
    ['精選咖啡', '420', '中烘，帶有堅果與巧克力風味'],
    ['手沖套組', '680', '濾杯＋濾紙＋豆，一次到位'],
    ['限量豆包', '560', '每週更新，售完為止'],
    ['禮盒組', '980', '四款風味，禮盒包裝'],
  ]
  const cards = items
    .map(
      (p) =>
        `<div class="card" style="text-align:center"><div style="height:120px;background:linear-gradient(135deg,${c},#0f172a);border-radius:12px;margin-bottom:12px"></div>
<h3>${p[0]}</h3><p>${p[2]}</p><p style="color:var(--c);font-weight:700;font-size:18px">$${p[1]}</p>
<button class="cta" style="margin-top:10px;width:100%" onclick="addToCart('${p[0]}')">加入購物車</button></div>`,
    )
    .join('')
  const body =
    hero(i.intent.title, '精選品項，直送你家', '開始選購') +
    `<div class="section"><h2>熱銷商品</h2><p class="sub">${items.length} 款精選</p><div class="grid">${cards}</div></div>` +
    `<div class="section" style="background:#f9fafb"><h2>你的購物車</h2><p class="sub" id="cart-msg">尚未加入任何商品</p>
<div id="cart" class="row"></div></div>` +
    `<div class="footer">由 Kuby 生成 · 品牌色 ${c}</div>`
  const script =
    `let n=0;function addToCart(name){n++;document.getElementById('cart').innerHTML+='<div class="pill">'+name+'</div>';document.getElementById('cart-msg').textContent='已加入 '+n+' 項';}`
  return shell(c, i.intent.title, body, script)
}

function bookingPage(i: ArtifactInput, c: string) {
  const slots = ['週一 19:00', '週二 20:00', '週四 18:30', '週五 19:30', '週六 11:00', '週日 15:00']
  const pay = i.answers.qc_pay === 'free' ? '免費體驗' : i.answers.qc_pay === 'later' ? '約後再付' : '線上刷卡'
  const grid = slots.map((s) => `<div class="slot" onclick="pick(this,'${s}')">${s}</div>`).join('')
  const body =
    hero(i.intent.title, '輕鬆預約、線上付款，一氣呵成', '立即預約') +
    `<div class="section"><div style="max-width:460px;margin:0 auto;background:#f9fafb;border-radius:18px;padding:26px">
<h3 style="margin-top:0">約一節</h3>
<label style="display:block;font-size:13px;color:#6b7280;margin:12px 0 4px">時段（${pay}）</label>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${grid}</div>
<label style="display:block;font-size:13px;color:#6b7280;margin:12px 0 4px">節數</label>
<input type="number" value="4" min="1" style="width:100%;padding:10px;border:1px solid #e5e7eb;border-radius:10px">
<button class="cta" style="width:100%;margin-top:16px" onclick="alert('預約成功！(demo)')">確認預約並${pay === '線上刷卡' ? '付款' : '確認'}</button>
</div></div>` +
    `<div class="footer">由 Kuby 生成 · 品牌色 ${c}</div>`
  const style =
    '<style>.slot{padding:10px;border:1px solid #e5e7eb;border-radius:10px;text-align:center;cursor:pointer;font-size:13px}.slot.sel{border-color:var(--c);color:var(--c);font-weight:700}</style>'
  const script =
    `function pick(el,t){document.querySelectorAll('.slot').forEach(s=>s.classList.remove('sel'));el.classList.add('sel');document.getElementById('sel')&&(document.getElementById('sel').textContent=t)}`
  return shell(c, i.intent.title, style + body, script)
}

function portfolioPage(i: ArtifactInput, c: string) {
  const works = ['品牌識別', '網頁設計', '動態視覺', '攝影', '產品設計', '插畫']
  const cards = works
    .map((w) => `<div class="card"><div style="height:100px;background:linear-gradient(135deg,${c},#111827);border-radius:10px;margin-bottom:12px"></div><h3>${w}</h3><p>精選作品</p></div>`)
    .join('')
  const body =
    hero(i.intent.title, '作品、故事，與聯繫方式', '查看作品') +
    `<div class="section"><h2>精選作品</h2><p class="sub">近期專案</p><div class="grid">${cards}</div></div>` +
    `<div class="section" style="background:#f9fafb"><h2>關於我</h2><p class="sub">用設計解決真實問題</p>
<p style="max-width:560px;margin:0 auto;text-align:center;color:#4b5563;line-height:1.8">
一位專注於品牌與數位體驗的設計者，服務過 50+ 個品牌。相信好的設計讓複雜變簡單。</p></div>` +
    `<div class="footer">由 Kuby 生成 · 品牌色 ${c}</div>`
  return shell(c, i.intent.title, body)
}

function gamePage(i: ArtifactInput, c: string) {
  // 打磚塊：可在瀏覽器遊玩
  const body =
    hero(i.intent.title, '一鍵遊玩的互動小遊戲', '▶ 開始遊戲') +
    `<div class="section" style="text-align:center"><canvas id="cv" width="480" height="360"
style="border:2px solid var(--c);border-radius:12px;background:#0f172a;cursor:pointer"></canvas>
<p class="sub" style="margin-top:14px">滑鼠移動球拍 · 點擊發射 · 目前得分：<b id="score" style="color:var(--c)">0</b></p></div>`
  const script =
    `var cv=document.getElementById('cv'),x=cv.getContext('2d'),W=480,H=360;
var paddle={x:W/2-40,w:80,h:12,y:H-30},ball={x:W/2,y:H-60,dx:3,dy:-3,r:8},bricks=[],score=0,started=false;
var cols=7,rows=4,bw=W/cols,bh=22;
function build(){bricks=[];for(var r=0;r<rows;r++){for(var col=0;col<cols;col++){bricks.push({x:col*bw,y:30+r*bh,a:1});}}}
build();
cv.addEventListener('mousemove',function(e){var b=cv.getBoundingClientRect();paddle.x=e.clientX-b.left-paddle.w/2;if(paddle.x<0)paddle.x=0;if(paddle.x>W-paddle.w)paddle.x=W-paddle.w});
cv.addEventListener('click',function(){if(!started){started=true;ball.dy=-3;ball.dx=3}});
function draw(){x.fillStyle='#0f172a';x.fillRect(0,0,W,H);
x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--c')||'#4F46E5';
x.fillRect(paddle.x,paddle.y,paddle.w,paddle.h);
x.beginPath();x.arc(ball.x,ball.y,ball.r,0,7);x.fillStyle='#fff';x.fill();
for(var b of bricks){if(b.a){x.fillStyle='rgba(139,92,246,'+b.a+')';x.fillRect(b.x,b.y,bw-3,bh-3);}}
document.getElementById('score').textContent=score;}
function loop(){if(started){ball.x+=ball.dx;ball.y+=ball.dy;if(ball.x<ball.r||ball.x>W-ball.r)ball.dx*=-1;
if(ball.y<ball.r)ball.dy*=-1;if(ball.y>H-ball.dy){started=false;}
if(ball.dy>0&&ball.y>H-ball.h-30&&ball.x>paddle.x&&ball.x<paddle.x+paddle.w){ball.dy*=-1;ball.y=H-30;}
for(var b of bricks){if(b.a&&ball.x>b.x&&ball.x<b.x+bw&&ball.y>b.y&&ball.y<b.y+bh){b.a=0;score+=10;ball.dy*=-1;}}
if(bricks.every(function(b){return !b.a})){bricks=build();score=0;started=false;}}
draw();requestAnimationFrame(loop);}loop();`
  return shell(c, i.intent.title, body, script)
}

function deckPage(i: ArtifactInput, c: string) {
  const pages = [
    ['封面', i.intent.title, '由 Kuby 生成'],
    ['問題', '團隊效率受限於重複性任務', '我們看到 3 個痛點'],
    ['方案', '一個讓 AI 接手重複工作的平台', '核心價值'],
    ['市場', '目標市場 $12B，年增 18%', '數據支撐'],
    ['結尾', '一起打造下一代工具', '聯繫：hi@kuby.dev'],
  ]
  const slides = pages
    .map(
      (p, idx) =>
        `<section class="slide${idx === 0 ? ' active' : ''}" style="flex:0 0 100%;min-height:70vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:40px">
<h1 style="font-size:40px;color:var(--c);margin:0 0 10px">${esc(p[0])}</h1>
<h2 style="font-size:22px;margin:0 0 16px">${esc(p[1])}</h2>
<p style="color:#6b7280">${esc(p[2])}</p></section>`,
    )
    .join('')
  const body =
    `<div style="display:flex;overflow:hidden">${slides}</div>
<div style="text-align:center;padding:16px">
<button class="cta" onclick="go(-1)">◀ 上一頁</button>
<button class="cta" style="margin:0 8px;background:var(--c);color:#fff" onclick="go(1)">下一頁 ▶</button>
</div>`
  const style =
    '<style>.slide{opacity:0;transition:opacity .4s;position:absolute;width:100%}.slide.active{opacity:1;position:relative}</style>'
  const script =
    `var i=0,sl=document.querySelectorAll('.slide');
function go(d){sl[i].classList.remove('active');i=(i+d+sl.length)%sl.length;sl[i].classList.add('active')}`
  return shell(c, i.intent.title, style + body, script)
}

function genericPage(i: ArtifactInput, c: string) {
  const body =
    hero(i.intent.title, i.intent.summary, '立即開始') +
    `<div class="section"><h2>為什麼選擇我們</h2><p class="sub">三個理由</p>
<div class="grid">
<div class="card"><h3>快</h3><p>兩分鐘建立，立刻上線。</p></div>
<div class="card"><h3>美</h3><p>專業設計，開箱即用。</p></div>
<div class="card"><h3>省</h3><p>無須工程師，節省成本。</p></div>
</div></div>
<div class="section" style="background:#f9fafb"><h2>留下你的需求</h2><p class="sub">我們盡快聯繫你</p>
<form onsubmit="event.preventDefault();alert('已收到（demo）')" style="max-width:420px;margin:0 auto">
<input placeholder="你的名字" style="width:100%;padding:12px;border:1px solid #e5e7eb;border-radius:10px;margin-bottom:10px">
<input type="email" placeholder="Email" style="width:100%;padding:12px;border:1px solid #e5e7eb;border-radius:10px;margin-bottom:10px">
<textarea placeholder="描述你的需求" style="width:100%;padding:12px;border:1px solid #e5e7eb;border-radius:10px;height:90px"></textarea>
<button class="cta" style="width:100%">送出</button></form></div>
<div class="footer">由 Kuby 生成 · 品牌色 ${c}</div>`
  return shell(c, i.intent.title, body)
}

// 依 intent 產生對應產物
export function buildArtifact(input: ArtifactInput): string {
  const c = resolveColor(input.answers, input.intent.color)
  switch (input.intent.kind) {
    case 'saas':
      return saasPage(input, c)
    case 'ecommerce':
      return ecommercePage(input, c)
    case 'booking':
      return bookingPage(input, c)
    case 'portfolio':
      return portfolioPage(input, c)
    case 'game':
      return gamePage(input, c)
    case 'deck':
      return deckPage(input, c)
    default:
      return genericPage(input, c)
  }
}
