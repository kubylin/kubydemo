import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './auth'
import Marketing from './pages/Marketing'
import Login from './pages/Login'
import Workspace from './pages/Workspace'
import Creating from './pages/Creating'

// 認證感知的路由器：
// 未登入 → Marketing（宣傳頁）/ Login
// 已登入 → Workspace（工作台）
// 任何地方 → Creating（依輸入創造對應產物，可返回首頁）
type View = 'home' | 'login' | 'workspace' | 'creating'

function Shell() {
  const { user } = useAuth()
  const [view, setView] = useState<View>(user ? 'workspace' : 'home')
  const [idea, setIdea] = useState('')
  const [pendingIdea, setPendingIdea] = useState<string | null>(null)

  // 登入成功 → 若帶著想法則直接進創造，否則進工作台；登出 → 首頁。創造流程中不被打断。
  useEffect(() => {
    if (view === 'creating') return
    if (user) {
      if (pendingIdea !== null) {
        setIdea(pendingIdea)
        setPendingIdea(null)
        setView('creating')
      } else {
        setView('workspace')
      }
    } else {
      setView('home')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  // 啟動創造：已登入直接創造；未登入則先登入（保留想法）
  function startCreating(ideaText: string) {
    if (user) {
      setIdea(ideaText)
      setView('creating')
    } else {
      setPendingIdea(ideaText)
      setView('login')
    }
  }

  function goHome() {
    setView(user ? 'workspace' : 'home')
  }

  switch (view) {
    case 'login':
      return <Login onBack={() => setView('home')} />
    case 'creating':
      return <Creating idea={idea} onHome={goHome} />
    case 'workspace':
      return <Workspace onStart={startCreating} />
    default:
      return <Marketing onStart={startCreating} onLogin={() => setView('login')} />
  }
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}
