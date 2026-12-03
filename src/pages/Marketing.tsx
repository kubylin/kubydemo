import { useEffect, useState } from 'react'
import { ROLES, TRUST, LOGOS, TESTIMONIALS, FAQ, EXPERTS } from '../data'
import { BUILD_CARDS, Thumbnail } from '../thumbnail'

// 未登入的宣傳落地頁：折扣、想法輸入、可 build 什麼、信任、團隊、定價、FAQ
// 對應 產品信息「非登錄狀態 → 首頁」。
// NAV 六項（範本/產品/使用案例/提示詞/資源/定價）對應頁面錨點，可點擊捲動。
const NAV: { label: string; id: string }[] = [
  { label: '範本', id: 'sec-templates' },
  { label: '產品', id: 'sec-products' },
  { label: '使用案例', id: 'sec-cases' },
  { label: '提示詞', id: 'sec-prompts' },
  { label: '資源', id: 'sec-resources' },
  { label: '定價', id: 'pricing' },
]

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function Countdown() {
  const [s, setS] = useState(9 * 86400 + 44 * 60 + 55)
  useEffect(() => {
    const t = setInterval(() => setS((x) => (x > 0 ? x - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [])
  const p = (n: number) => String(n).padStart(2, '0')
  const units: [string, string][] = [
    [p(Math.floor(s / 86400)), '天'],
    [p(Math.floor((s % 86400) / 3600)), '小時'],
    [p(Math.floor((s % 86400) / 60)), '分鐘'],
    [p(s % 60), '秒'],
  ]
  return (
    <div className="flex justify-center gap-2 my-6">
      {units.map(([v, l]) => (
        <div key={l} className="w-16 text-center">
          <div className="rounded-lg bg-white/10 backdrop-blur py-2 text-2xl font-mono font-bold border border-white/10">
            {v}
          </div>
          <div className="text-xs text-white/50 mt-1">{l}</div>
        </div>
      ))}
    </div>
  )
}

const PLANS = [
  { name: 'Free', price: '0', feats: ['每月 3 個專案', '社群支援', 'Kuby 標章'], hot: false },
  { name: 'Pro', price: '199', feats: ['無限專案', '自訂網域', 'SEO agent', '去除 Kuby 標章'], hot: true },
  { name: 'Max', price: '599', feats: ['全部 Pro', '優先 AI 算力', '團隊協作', '專屬客服'], hot: false },
]

export default function Marketing({
  onStart,
  onLogin,
}: {
  onStart: (idea: string) => void
  onLogin: () => void
}) {
  const [idea, setIdea] = useState('')
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div className="bg-[#0a0a12] text-white">
      {/* NAV */}
      <nav className="flex items-center justify-between px-6 py-3 border-b border-white/10 sticky top-0 z-10 backdrop-blur bg-[#0a0a12]/80">
        <div className="font-bold text-lg flex items-center gap-2">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6,#ec4899)' }}
          >
            ✦
          </span>
          Kuby
        </div>
        <div className="hidden md:flex gap-6 text-sm text-white/70">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => scrollTo(n.id)}
              className="hover:text-white transition relative after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-white after:transition-all hover:after:w-full"
            >
              {n.label}
            </button>
          ))}
        </div>
        <button
          onClick={onLogin}
          className="px-4 py-1.5 rounded-full text-sm font-medium text-white/90 border border-white/15 hover:bg-white/10 transition"
        >
          登入
        </button>
      </nav>

      {/* HERO + 折扣 */}
      <section
        className="text-center px-6 pt-16 pb-10 relative overflow-hidden"
        style={{ background: 'radial-gradient(1200px 500px at 50% -10%, rgba(139,92,246,.25), transparent)' }}
      >
        <div className="inline-block px-3 py-1 rounded-full text-xs border border-white/15 bg-white/5 mb-6">
          🎉 黑色星期五 · 全站 5 折
        </div>
        <h1 className="text-4xl md:text-6xl font-black leading-tight max-w-3xl mx-auto">
          把想法，變成
          <span
            className="bg-clip-text text-transparent"
            style={{ backgroundImage: 'linear-gradient(135deg,#818cf8,#c084fc,#f472b6)' }}
          >
            可銷售的產品
          </span>
        </h1>
        <p className="text-white/60 mt-5 max-w-xl mx-auto text-lg">
          你的 AI 團隊：協助驗證創意、打造產品並開發客戶。一句話，從想法到上線。
        </p>

        <div className="mt-8">
          <Countdown />
        </div>

        {/* 想法輸入框 */}
        <div className="max-w-2xl mx-auto mt-8">
          <div
            className="rounded-2xl p-2 flex items-center gap-2"
            style={{ background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.12)', boxShadow: '0 0 60px -20px rgba(139,92,246,.5)' }}
          >
            <span className="pl-3 text-white/40 text-xl">✎</span>
            <input
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && idea.trim() && onStart(idea)}
              placeholder="為...打造一個漂亮的品牌網站 / 電商 / 遊戲 / 簡報..."
              className="flex-1 bg-transparent py-3 outline-none text-white placeholder:text-white/40 text-[15px]"
            />
            <button
              onClick={() => (idea.trim() ? onStart(idea) : onLogin())}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
            >
              開始 →
            </button>
          </div>
          <p className="text-white/30 text-xs mt-2">
            未登入也能體驗 · 點擊「開始」或「登入」使用測試帳號 <b className="text-white/50">demo@kuby.dev / kuby1234</b>
          </p>
        </div>

        {/* 信任數字 */}
        <div className="flex flex-wrap justify-center gap-8 mt-12">
          {TRUST.map((t) => (
            <div key={t.l} className="text-center">
              <div className="text-2xl font-bold">{t.n}</div>
              <div className="text-xs text-white/50">{t.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 可以 build 什麼（= 範本：有縮圖，可點擊直接建立） */}
      <section className="max-w-5xl mx-auto px-6 py-14" id="sec-templates">
        <h2 className="text-2xl font-bold mb-2 text-center">Kuby 可以 build 什麼？</h2>
        <p className="text-white/50 text-center mb-8">研究、設計、編碼、成長，全部集中於一處 · 點卡片直接開始</p>
        <div className="grid md:grid-cols-3 gap-4">
          {BUILD_CARDS.map((b) => (
            <button
              key={b.title}
              onClick={() => onStart(b.title)}
              className="group text-left rounded-2xl overflow-hidden border border-white/10 bg-white/[.03] hover:border-indigo-400/60 hover:-translate-y-1 transition"
            >
              <Thumbnail from={b.from} to={b.to} kind={b.kind} className="h-32 relative" />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{b.title}</div>
                  {b.tag && <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200">{b.tag}</span>}
                </div>
                <div className="text-sm text-white/50 mt-0.5">{b.desc}</div>
                <div className="text-xs text-indigo-300 mt-2 opacity-0 group-hover:opacity-100 transition">→ 用這個開始</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 信任：受到公司信賴 */}
      <section className="py-8 border-y border-white/10 overflow-hidden">
        <p className="text-center text-white/40 text-xs mb-5">深受全球公司喜愛</p>
        <div className="flex gap-12 justify-center flex-wrap">
          {LOGOS.map((l) => (
            <span key={l} className="text-white/30 text-xl font-bold hover:text-white/70 transition">
              {l}
            </span>
          ))}
        </div>
      </section>

      {/* AI 團隊（= 產品能力） */}
      <section className="max-w-5xl mx-auto px-6 py-14" id="sec-products">
        <h2 className="text-2xl font-bold mb-2 text-center">你的 AI 團隊</h2>
        <p className="text-white/50 text-center mb-8">模型、工具、AI agent，幫你更快開發並贏得客戶</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {ROLES.map((r) => (
            <div key={r.id} className="p-4 rounded-2xl border border-white/10 bg-white/[.03] hover:bg-white/[.06] transition">
              <div className="text-2xl mb-1">{r.icon}</div>
              <div className="font-medium text-sm">{r.name}</div>
            </div>
          ))}
          <div className="p-4 rounded-2xl border border-white/10 bg-white/[.03] flex items-center justify-center text-xs text-white/40">
            + 更多
          </div>
        </div>
      </section>

      {/* 你所需要的一切（= 使用案例：遊戲/影片/網站/簡報） */}
      <section className="max-w-5xl mx-auto px-6 py-14" id="sec-cases">
        <h2 className="text-2xl font-bold mb-2 text-center">使用案例</h2>
        <p className="text-white/50 text-center mb-8">遊戲 · 投影片 · 網站 · 影片，一句話搞定</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { t: '遊戲', d: '一鍵遊玩的互動小遊戲', c: ['#7c3aed', '#ec4899'] },
            { t: '投影片', d: '把需求轉成可翻頁簡報', c: ['#0891b2', '#6366f1'] },
            { t: '網站', d: '品牌 / 電商 / 預約落地頁', c: ['#6366f1', '#8b5cf6'] },
            { t: '影片', d: 'AI 產生創意影片', c: ['#ec4899', '#8b5cf6'] },
          ].map((c) => (
            <button
              key={c.t}
              onClick={() => onStart(c.t + ' 範本')}
              className="p-4 rounded-2xl border border-white/10 bg-white/[.03] hover:border-indigo-400/60 transition text-left"
            >
              <div className="h-16 rounded-xl mb-3" style={{ background: `linear-gradient(135deg,${c.c[0]},${c.c[1]})` }} />
              <div className="font-medium text-sm">{c.t}</div>
              <div className="text-xs text-white/50 mt-0.5">{c.d}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 用戶評價 */}
      <section className="max-w-5xl mx-auto px-6 py-14">
        <h2 className="text-2xl font-bold mb-8 text-center">深受全球使用者喜愛</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {TESTIMONIALS.map((t) => (
            <div key={t.a} className="p-5 rounded-2xl border border-white/10 bg-white/[.03]">
              <p className="text-white/80 mb-3">“{t.q}”</p>
              <p className="text-xs text-white/40">{t.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 提示詞 */}
      <section className="max-w-5xl mx-auto px-6 py-14" id="sec-prompts">
        <h2 className="text-2xl font-bold mb-2 text-center">提示詞市集</h2>
        <p className="text-white/50 text-center mb-8">熱門提示詞，一鍵套用</p>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { m: 'Seedance 2.5', d: '高品質影片生成提示', tag: '新' },
            { m: 'Seedance 2.0', d: '快速影片生成提示' },
            { m: 'Wan 3.0', d: '動態視覺提示' },
            { m: '行銷文案', d: '一頁式銷售文案' },
            { m: 'SEO 標題', d: '搜尋優化標題公式' },
            { m: '產品企劃', d: '從 0 到 1 PRD' },
          ].map((p) => (
            <button
              key={p.m}
              onClick={() => onStart(p.d)}
              className="p-4 rounded-2xl border border-white/10 bg-white/[.03] hover:border-indigo-400/60 transition text-left"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{p.m}</span>
                {p.tag && <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200">{p.tag}</span>}
              </div>
              <div className="text-xs text-white/50 mt-1">{p.d}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 資源 */}
      <section className="max-w-5xl mx-auto px-6 py-14" id="sec-resources">
        <h2 className="text-2xl font-bold mb-8 text-center">資源</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {[
            { t: '探索', d: '瀏覽社群共享的專案與想法', icon: '🧭' },
            { t: '社群', d: '與 9,200 位創作者交流', icon: '👥' },
            { t: 'Explorer 計畫', d: '協助測試新功能', icon: '🚀' },
            { t: '部落格', d: '新聞與故事', icon: '📰' },
            { t: '說明中心', d: '學習與支援團隊', icon: '📚' },
            { t: '更新日誌', d: '最新功能', icon: '🔔' },
          ].map((r) => (
            <button
              key={r.t}
              onClick={onLogin}
              className="flex items-center gap-3 p-4 rounded-2xl border border-white/10 bg-white/[.03] hover:border-indigo-400/60 transition text-left"
            >
              <span className="text-2xl">{r.icon}</span>
              <div>
                <div className="font-medium text-sm">{r.t}</div>
                <div className="text-xs text-white/50">{r.d}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 定價 */}
      <section className="max-w-5xl mx-auto px-6 py-14" id="pricing">
        <h2 className="text-2xl font-bold mb-8 text-center">定價</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {PLANS.map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl p-6 border ${p.hot ? 'border-indigo-400/60' : 'border-white/10'} bg-white/[.03]`}
              style={p.hot ? { boxShadow: '0 0 50px -20px rgba(99,102,241,.6)' } : undefined}
            >
              <div className="flex items-center justify-between">
                <div className="font-semibold text-lg">{p.name}</div>
                {p.hot && (
                  <span
                    className="text-xs px-2 py-0.5 rounded-full text-white"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    最多人選
                  </span>
                )}
              </div>
              <div className="text-3xl font-bold mt-3">
                ${p.price}
                <span className="text-sm text-white/50 font-normal">/月</span>
              </div>
              <ul className="mt-5 space-y-2">
                {p.feats.map((f) => (
                  <li key={f} className="text-sm text-white/70">
                    ✓ {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={onLogin}
                className="mt-6 w-full py-2 rounded-xl text-sm font-medium"
                style={p.hot ? { background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' } : { background: 'rgba(255,255,255,.1)' }}
              >
                開始
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-2xl mx-auto px-6 py-14">
        <h2 className="text-2xl font-bold mb-6 text-center">常見問題</h2>
        <div className="space-y-2">
          {FAQ.map((f, i) => (
            <div key={i} className="border border-white/10 rounded-xl bg-white/[.03]">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full text-left px-4 py-3 flex justify-between items-center text-sm font-medium"
              >
                {f.q}
                <span className="text-white/40">{openFaq === i ? '−' : '+'}</span>
              </button>
              {openFaq === i && <p className="px-4 pb-3 text-sm text-white/60">{f.a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* 專家 */}
      <section className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex flex-wrap gap-6 justify-center">
          {EXPERTS.map((e) => (
            <div key={e.name} className="flex items-center gap-2 text-sm text-white/60">
              <span className="text-lg">{e.icon}</span>
              <span>
                {e.name} · <span className="text-white/40">{e.title}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-white/30">
        © 2026 Kuby · 由 AI 團隊驅動
      </footer>
    </div>
  )
}
