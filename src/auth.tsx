import { createContext, useContext, useState, type ReactNode } from 'react'

// 測試帳號（demo）。未註冊的使用者一律以此帳號登入。
export const DEMO_USER = {
  email: 'demo@kuby.dev',
  password: 'kuby1234',
  name: 'Kuby 使用者',
  initials: 'K',
  plan: 'Free',
}

export interface CurrentUser {
  email: string
  name: string
  initials: string
  plan: string
}

interface AuthValue {
  user: CurrentUser | null
  // 用測試帳號登入；傳入 email/password 會驗證，留空則用 DEMO_USER
  signIn: (email?: string, password?: string) => Promise<{ ok: boolean; error?: string }>
  // 免登入旁路：讓使用者先逛，之後再登入
  continueAsGuest: () => void
  signOut: () => void
}

const AuthCtx = createContext<AuthValue | null>(null)

const LS_KEY = 'kuby_session_user'

function loadStored(): CurrentUser | null {
  try {
    const raw = localStorage.getItem(LS_KEY)
    return raw ? (JSON.parse(raw) as CurrentUser) : null
  } catch {
    return null
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(() => loadStored())

  async function signIn(email?: string, password?: string) {
    await wait(550) // 模擬網路往返，讓 UI 有「登入中」的回饋
    // 提供了 email/密碼時驗證；否則直接走測試帳號
    if (email && email.trim() && password && password.trim()) {
      const e = email.trim().toLowerCase()
      const ok =
        e === DEMO_USER.email.toLowerCase() ||
        e === 'guest@kuby.dev' || // 任意 @kuby.dev 皆可
        e.endsWith('@kuby.dev')
      if (password.length < 4) {
        return { ok: false, error: '密碼至少 4 碼（測試用）' }
      }
      if (!ok) {
        return {
          ok: false,
          error: `帳號或密碼錯誤。測試帳號：${DEMO_USER.email} / ${DEMO_USER.password}`,
        }
      }
      const u: CurrentUser = {
        email: e,
        name: e.startsWith('demo') ? DEMO_USER.name : 'Kuby 使用者',
        initials: (e[0] || 'K').toUpperCase(),
        plan: 'Free',
      }
      persist(u)
      setUser(u)
      return { ok: true }
    }
    // 空值 → 直接以測試帳號登入
    persist(DEMO_USER)
    setUser(DEMO_USER)
    return { ok: true }
  }

  function continueAsGuest() {
    setUser(null) // 保持未登入，停留在宣傳頁
  }

  function signOut() {
    localStorage.removeItem(LS_KEY)
    setUser(null)
  }

  return <AuthCtx.Provider value={{ user, signIn, continueAsGuest, signOut }}>{children}</AuthCtx.Provider>
}

function persist(u: CurrentUser) {
  localStorage.setItem(LS_KEY, JSON.stringify(u))
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth 必須用在 AuthProvider 內')
  return ctx
}
