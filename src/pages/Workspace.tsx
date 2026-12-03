import { useState } from 'react'
import { TEMPLATES, TRUST, ROLES, EXPLORE, AUTOMATIONS_SEED, type Automation } from '../data'
import { useAuth } from '../auth'
import { Thumbnail } from '../thumbnail'
import { loadAiConfig, aiIsConfigured } from '../ai'

// 登入後的工作台首頁：對應 產品信息「登陸狀態 → 首頁」。
// 與未登入的 Marketing 不同：有側邊欄、想法輸入（含 more 選項）、範例專欄。
// 側邊欄「探索/專案/自動化」為三個獨立視圖（不再都跳創造）。
const CONNECTORS = ['Supabase', 'GitHub', 'Stripe', 'Asana', 'Box', 'Dropbox', 'Linear', 'Google Analytics']

type View = 'home' | 'explore' | 'projects' | 'automation'

export default function Workspace({ onStart }: { onStart: (idea: string) => void }) {
  const { user, signOut } = useAuth()
  const [idea, setIdea] = useState('')
  const [showMore, setShowMore] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [view, setView] = useState<View>('home')
  const [activeCat, setActiveCat] = useState('全部')
  const [automations, setAutomations] = useState<Automation[]>(AUTOMATIONS_SEED)
  const [newAutoName, setNewAutoName] = useState('')
  const ai = loadAiConfig()
  const aiOn = aiIsConfigured(ai)

  const cats = ['全部', '落地頁', '電商', '遊戲', '完整網站']
  const shown = TEMPLATES.filter((t) => activeCat === '全部' || t.cat === activeCat)

  function submit() {
    if (idea.trim()) onStart(idea)
  }

  // 側邊欄導覽
  const nav: { id: View; label: string; icon: string }[] = [
    { id: 'home', label: '首頁', icon: '🏠' },
    { id: 'explore', label: '探索', icon: '🧭' },
    { id: 'projects', label: '專案', icon: '📁' },
    { id: 'automation', label: '自動化', icon: '⚙' },
  ]

  return (
    <div className="min-h-screen bg-[#0a0a12] text-white flex">
      {/* 側邊欄 */}
      <aside className="hidden md:flex flex-col w-56 border-r border-white/10 p-3 gap-1 text-sm">
        <div className="flex items-center gap-2 font-bold p-2 mb-2">
          <span className="w-6 h-6 rounded-md" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }} />
          Kuby
        </div>
        {nav.map((n) => (
          <button
            key={n.id}
            onClick={() => {
              setView(n.id)
              setIdea('')
            }}
            className={`text-left px-2 py-1.5 rounded-lg transition ${view === n.id ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5'}`}
          >
            {n.icon} {n.label}
          </button>
        ))}
        <div className="mt-4 text-xs text-white/30 px-2 mb-1">最近</div>
        <div className="px-2 py-1 text-white/40 text-xs">（尚無專案）</div>
        <div className="mt-auto border-t border-white/10 pt-3">
          <button onClick={signOut} className="w-full text-left px-2 py-1.5 rounded-lg text-white/60 hover:bg-white/5 text-sm">
            登出
          </button>
        </div>
      </aside>

      {/* 主區 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 頂部 */}
        <header className="flex items-center justify-between px-6 py-3 border-b border-white/10">
          <div className="text-sm text-white/60">
            歡迎，<b className="text-white/90">{user?.name || '使用者'}</b> · {user?.plan} 方案
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${aiOn ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}
              title="AI 引擎（設定於 .env）"
            >
              {aiOn ? `🤖 ${ai.model}` : '⚠ 未連 AI'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-white/50 hidden sm:inline">⚡ 剩餘 240 點</span>
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
              >
                {user?.initials || 'K'}
              </button>
              {showMenu && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl p-1 text-sm border border-white/10 bg-[#12121c] shadow-xl z-20">
                  <div className="px-3 py-2 text-xs text-white/40 border-b border-white/10">{user?.email}</div>
                  {['設定', '方案', '個人檔案', '外觀', '說明中心', '社群'].map((m) => (
                    <button key={m} className="w-full text-left px-3 py-1.5 text-white/70 hover:bg-white/5 rounded-lg">
                      {m}
                    </button>
                  ))}
                  <button onClick={signOut} className="w-full text-left px-3 py-1.5 text-rose-300 hover:bg-white/5 rounded-lg">
                    登出
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto w-full p-6 flex-1">
          {/* ===== HOME ===== */}
          {view === 'home' && (
            <>
              <h1 className="text-2xl font-bold mb-6">想做點什麼？</h1>

              {/* 想法輸入 + more 選項 */}
              <div className="rounded-2xl p-3 mb-2" style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)' }}>
                <textarea
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      submit()
                    }
                  }}
                  placeholder="描述你的想法… 例：做一個咖啡品牌電商、預約網站、可遊玩的遊戲、投資簡報"
                  className="w-full h-20 bg-transparent resize-none outline-none text-white placeholder:text-white/40"
                  rows={2}
                />
                <div className="flex items-center gap-2 mt-2">
                  {/* more 選單 */}
                  <div className="relative">
                    <button
                      onClick={() => setShowMore(!showMore)}
                      className="px-2 py-1 text-xs text-white/60 border border-white/15 rounded-lg hover:bg-white/5"
                    >
                      ⋯ 更多
                    </button>
                    {showMore && (
                      <div className="absolute bottom-full mb-2 left-0 w-52 rounded-xl p-1 text-sm border border-white/10 bg-[#12121c] shadow-xl z-20">
                        {[
                          { t: '團隊模式（多 agent）', act: () => setShowMore(false) },
                          { t: '使用範本建立', act: () => { setShowMore(false); setView('explore') } },
                          { t: '建立自動化', act: () => { setShowMore(false); setView('automation') } },
                          { t: '深入研究商業企劃', act: () => { setShowMore(false); onStart('商業企劃') } },
                        ].map((m) => (
                          <button
                            key={m.t}
                            onClick={() => {
                              m.act()
                            }}
                            className="w-full text-left px-3 py-1.5 text-white/70 hover:bg-white/5 rounded-lg"
                          >
                            {m.t}
                          </button>
                        ))}
                        <div className="border-t border-white/10 mt-1 pt-1">
                          <div className="px-3 py-1 text-xs text-white/30">連接器</div>
                          <div className="flex flex-wrap gap-1 px-2 pb-1">
                            {CONNECTORS.slice(0, 6).map((c) => (
                              <span key={c} className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/50">
                                {c}
                              </span>
                            ))}
                            <button className="text-[10px] px-2 py-0.5 rounded-full text-indigo-300">+ 新增</button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 團隊/一般 切換 */}
                  <div className="flex rounded-lg border border-white/15 overflow-hidden text-xs">
                    <button className="px-2 py-1 bg-white/10 text-white">一般</button>
                    <button className="px-2 py-1 text-white/50">Nova 規劃</button>
                  </div>

                  <button
                    onClick={submit}
                    disabled={!idea.trim()}
                    className="ml-auto w-9 h-9 rounded-lg flex items-center justify-center disabled:opacity-30 text-white text-lg"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    ↑
                  </button>
                </div>
              </div>
              <p className="text-white/30 text-xs mb-8">
                提示：輸入「遊戲 / 電商 / 預約 / 簡報 / 作品集」會產生對應類型。按 Enter 建立。
              </p>

              {/* 範例專欄：平台範本（有縮圖） */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-semibold">範例</h2>
                  <button onClick={() => setView('explore')} className="text-xs text-white/50 hover:text-white">
                    查看全部
                  </button>
                </div>
                <div className="flex gap-2 mb-3 flex-wrap">
                  {cats.map((c) => (
                    <button
                      key={c}
                      onClick={() => setActiveCat(c)}
                      className={`px-3 py-1 rounded-full text-xs ${activeCat === c ? 'text-white' : 'text-white/50 border border-white/15'}`}
                      style={activeCat === c ? { background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' } : undefined}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {shown.slice(0, 6).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onStart(t.name)}
                      className="group rounded-2xl overflow-hidden border border-white/10 bg-white/[.03] hover:border-indigo-400/60 hover:-translate-y-0.5 transition text-left"
                    >
                      <Thumbnail from={t.cover[0]} to={t.cover[1]} kind={t.kind} className="h-24" />
                      <div className="p-3">
                        <div className="text-sm font-medium">{t.name}</div>
                        <div className="text-xs text-white/40">{t.cat}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 信任數字 */}
              <div className="grid grid-cols-4 gap-3">
                {TRUST.map((t) => (
                  <div key={t.l} className="text-center p-3 rounded-xl border border-white/10 bg-white/[.03]">
                    <div className="text-lg font-bold">{t.n}</div>
                    <div className="text-xs text-white/50">{t.l}</div>
                  </div>
                ))}
              </div>

              {/* AI 團隊 */}
              <div className="mt-8">
                <h2 className="text-sm text-white/50 mb-3">在線 AI 團隊</h2>
                <div className="flex gap-2 flex-wrap">
                  {ROLES.map((r) => (
                    <span key={r.id} className="px-3 py-1.5 rounded-full text-xs border border-white/10 bg-white/[.03] text-white/70">
                      {r.icon} {r.name}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ===== 探索：全平台公開專案 + 平台範例 ===== */}
          {view === 'explore' && (
            <div>
              <h1 className="text-2xl font-bold mb-1">探索</h1>
              <p className="text-white/40 text-sm mb-6">全平台公開專案 + 平台提供的範例</p>
              <h2 className="text-sm text-white/50 mb-3 mt-6">🧭 公開專案</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {EXPLORE.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => onStart(e.name)}
                    className="group rounded-2xl overflow-hidden border border-white/10 bg-white/[.03] hover:border-indigo-400/60 transition text-left"
                  >
                    <Thumbnail from={e.cover[0]} to={e.cover[1]} kind={e.kind} className="h-24" />
                    <div className="p-3">
                      <div className="text-sm font-medium">{e.name}</div>
                      <div className="flex items-center gap-2 text-xs text-white/40 mt-1">
                        <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px]" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                          {e.authorInitial}
                        </span>
                        {e.author} · 👁 {e.views.toLocaleString()}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <h2 className="text-sm text-white/50 mb-3 mt-8">📦 平台範例</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onStart(t.name)}
                    className="group rounded-2xl overflow-hidden border border-white/10 bg-white/[.03] hover:border-indigo-400/60 transition text-left"
                  >
                    <Thumbnail from={t.cover[0]} to={t.cover[1]} kind={t.kind} className="h-24" />
                    <div className="p-3">
                      <div className="text-sm font-medium">{t.name}</div>
                      <div className="text-xs text-white/40">{t.cat}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ===== 專案：當前用戶創造的專案 ===== */}
          {view === 'projects' && (
            <div>
              <h1 className="text-2xl font-bold mb-1">我的專案</h1>
              <p className="text-white/40 text-sm mb-6">你創造的專案（尚無專案）</p>
              <div className="text-center py-16 border border-dashed border-white/10 rounded-2xl">
                <div className="text-4xl mb-3">📁</div>
                <p className="text-white/50 mb-4">還沒有任何專案</p>
                <button
                  onClick={() => setView('home')}
                  className="px-4 py-2 rounded-xl text-sm text-white"
                  style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                >
                  建立第一個專案
                </button>
              </div>
            </div>
          )}

          {/* ===== 自動化：當前用戶創造的自動化 ===== */}
          {view === 'automation' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <h1 className="text-2xl font-bold">自動化</h1>
              </div>
              <p className="text-white/40 text-sm mb-6">你建立的排程任務</p>

              {/* 新增自動化 */}
              <div className="p-4 rounded-2xl border border-white/10 bg-white/[.03] mb-6">
                <div className="flex gap-2">
                  <input
                    value={newAutoName}
                    onChange={(e) => setNewAutoName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && newAutoName.trim() && addAuto()}
                    placeholder="例：每週 SEO 健康檢查"
                    className="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm outline-none focus:border-indigo-400/60"
                  />
                  <button
                    onClick={addAuto}
                    disabled={!newAutoName.trim()}
                    className="px-4 py-2 rounded-lg text-sm text-white disabled:opacity-40"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    + 建立
                  </button>
                </div>
                <p className="text-xs text-white/30 mt-2">排程：每日 / 每週 / 每月 · 通知：完成或失敗時提醒（demo）</p>
              </div>

              <div className="space-y-3">
                {automations.map((a) => (
                  <div key={a.id} className="flex items-center justify-between p-4 rounded-2xl border border-white/10 bg-white/[.03]">
                    <div>
                      <div className="font-medium text-sm">{a.name}</div>
                      <div className="text-xs text-white/40 mt-1">🕐 {a.schedule} · 上次執行 {a.lastRun}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${a.status === 'active' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/10 text-white/50'}`}>
                        {a.status === 'active' ? '執行中' : '已暫停'}
                      </span>
                      <button
                        onClick={() => toggleAuto(a.id)}
                        className="text-xs px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20"
                      >
                        {a.status === 'active' ? '暫停' : '啟動'}
                      </button>
                      <button
                        onClick={() => removeAuto(a.id)}
                        className="text-xs px-2 py-1 rounded-lg bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                      >
                        刪除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )

  // ── 自動化 CRUD（本地 state demo）──
  function addAuto() {
    if (!newAutoName.trim()) return
    setAutomations((prev) => [
      { id: 'a' + Date.now(), name: newAutoName.trim(), schedule: '每日 09:00', status: 'active', lastRun: '尚未執行' },
      ...prev,
    ])
    setNewAutoName('')
  }
  function toggleAuto(id: string) {
    setAutomations((prev) => prev.map((a) => (a.id === id ? { ...a, status: a.status === 'active' ? 'paused' : 'active' } : a)))
  }
  function removeAuto(id: string) {
    setAutomations((prev) => prev.filter((a) => a.id !== id))
  }
}
