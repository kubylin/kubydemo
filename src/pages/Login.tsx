import { useState } from 'react'
import { useAuth, DEMO_USER } from '../auth'

// 登入頁：測試帳號 demo@kuby.dev / kuby1234
// 對應 產品信息「點擊想法或登錄 → 用測試帳號登入」。
export default function Login({ onBack }: { onBack: () => void }) {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    setErr('')
    setLoading(true)
    const r = await signIn(email, password)
    setLoading(false)
    if (!r.ok) setErr(r.error || '登入失敗')
    // 成功時 AuthProvider 會 setUser，App 會自動切換到 Workspace
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: 'radial-gradient(1000px 600px at 50% 0%, rgba(139,92,246,.18), #0a0a12)' }}
    >
      <div className="w-full max-w-sm">
        <button onClick={onBack} className="text-white/50 text-sm mb-6 hover:text-white">
          ← 返回首頁
        </button>

        <div
          className="rounded-3xl p-8"
          style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)', boxShadow: '0 0 80px -30px rgba(139,92,246,.6)' }}
        >
          <div className="flex items-center gap-2 mb-6">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6,#ec4899)' }}
            >
              ✦
            </span>
            <span className="font-bold text-lg text-white">Kuby</span>
          </div>

          <h1 className="text-white text-xl font-semibold mb-1">登入 Kuby</h1>
          <p className="text-white/50 text-sm mb-6">用測試帳號體驗完整功能</p>

          <button
            onClick={() => signIn()}
            disabled={loading}
            className="w-full py-2.5 rounded-xl text-sm font-medium text-white mb-4 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
          >
            {loading ? '登入中…' : '⚡ 一鍵用測試帳號登入'}
          </button>

          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-xs text-white/30">或</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="text-xs text-white/50">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo@kuby.dev"
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-indigo-400/60 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-white/50">密碼</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="kuby1234"
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-indigo-400/60 text-sm"
              />
            </div>

            {err && <p className="text-rose-400 text-xs">{err}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
            >
              {loading ? '登入中…' : '登入'}
            </button>
          </form>

          <p className="text-white/40 text-xs mt-5 leading-relaxed">
            測試帳號：<b className="text-white/70">{DEMO_USER.email}</b> / <b className="text-white/70">{DEMO_USER.password}</b>
            <br />
            （任意 @kuby.dev 的 email 搭配 4 碼以上密碼皆可）
          </p>

          <button
            onClick={onBack}
            className="w-full text-center text-white/40 text-xs mt-4 hover:text-white/70"
          >
            返回宣傳頁
          </button>
        </div>
      </div>
    </div>
  )
}
