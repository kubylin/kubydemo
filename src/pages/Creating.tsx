import { useEffect, useRef, useState } from 'react'
import { classifyIdea, questionCardsFor } from '../intent'
import { generateCode, loadAiConfig, aiIsConfigured, runPlanning, assessDifficulty, type AgentLog, type Difficulty } from '../ai'
import { publishArtifact, downloadHtml } from '../publish'
import { createProject, createConversation, addMessage, addArtifact, updateProjectStatus } from '../db'

// 創造流程：
//  1) planning：依想法難度決定調用哪些 agent（領航員/產品官/架構師），並行執行，逾時則降級
//  2) answering：依類型問專屬問題
//  3) building：工程師 agent 產出可執行 HTML（帶上規劃上下文），並發佈到 Supabase
//  4) done：顯示產物 + 外部可分享的連結
type Phase = 'planning' | 'answering' | 'building' | 'done' | 'error'

const DIFF_LABEL: Record<Difficulty, string> = {
  simple: '簡單 · 直接實作',
  medium: '中等 · 規劃 + 設計',
  complex: '複雜 · 全團隊協作',
}

export default function Creating({ idea, onHome }: { idea: string; onHome: () => void }) {
  const [phase, setPhase] = useState<Phase>('planning')
  const [logs, setLogs] = useState<AgentLog[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [artifact, setArtifact] = useState('')
  const [usedAi, setUsedAi] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [publishUrl, setPublishUrl] = useState('')
  const [publishMode, setPublishMode] = useState<'public' | 'local'>('public')
  const pidRef = useRef('')
  const cidRef = useRef('')
  const planTextsRef = useRef<Record<string, string>>({})
  const startedRef = useRef(false)

  // 由 idea 導出（純函式，render 期安全）
  const intent = classifyIdea(idea)
  const cards = questionCardsFor(intent.kind)
  const name = intent.title
  const ai = loadAiConfig()
  const aiOn = aiIsConfigured(ai)
  const { level, agents } = assessDifficulty(idea, intent)

  // 依難度決定 planning 要顯示哪些 agent；工程師永遠在最後
  const planAgentIds = agents.length ? agents : ['lead']

  // 更新某 agent 的 log（串流時會頻繁呼叫）
  function upsertLog(log: AgentLog) {
    setLogs((prev) => {
      const idx = prev.findIndex((x) => x.agent === log.agent)
      if (idx === -1) return [...prev, log]
      const copy = prev.slice()
      copy[idx] = log
      return copy
    })
  }

  // 進入頁面自動跑一次
  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function start() {
    setPhase('planning')
    setNote('')
    setError('')
    setArtifact('')
    planTextsRef.current = {}

    // 先建立 project/conversation（失敗不卡住流程）
    try {
      const p = await createProject(name, 'web')
      pidRef.current = p.id
      const c = await createConversation(p.id, 'team')
      cidRef.current = c.id
      await updateProjectStatus(p.id, 'planning')
    } catch {
      /* 持久化失敗不阻斷 */
    }

    // 初始化 logs（依難度）
    const init: AgentLog[] = planAgentIds.map((id) => ({
      agent: id,
      role: id === 'lead' ? 'Nova · 領航員' : id === 'product' ? 'Yuki · 產品官' : 'Riko · 架構師',
      text: '',
      status: 'idle',
    }))
    setLogs(init)

    // 跑規劃（依難度並行；ai 未設定時 runPlanning 自動用預設內容）
    try {
      const res = await runPlanning(loadAiConfig(), idea, intent, answers, (log) => upsertLog(log))
      planTextsRef.current = res.agentTexts
      if (res.agentTexts) {
        Object.entries(res.agentTexts).forEach(([id, text]) => addMessage(cidRef.current, id, text).catch(() => {}))
      }
      if (res.note) setNote(res.note)
    } catch (e: any) {
      setNote('規劃階段出錯：' + (e?.message || String(e)) + '，已用預設內容。')
    }
    setPhase('answering')
  }

  // 確認答案 → building
  async function confirmAnswers() {
    setPhase('building')
    const a = { ...answers }
    cards.forEach((qc) => {
      if (!a[qc.id]) a[qc.id] = (qc.options.find((o) => o.recommended) ?? qc.options[0]).id
    })
    setAnswers(a)
    setNote('')
    setPublishUrl('')
    try {
      const res = await generateCode(
        loadAiConfig(),
        idea,
        intent,
        a,
        planTextsRef.current,
        () => {},
      )
      setArtifact(res.html)
      setUsedAi(res.usedAi)
      if (res.error) setNote(res.error)

      // 持久化 + 發佈
      try {
        await addArtifact(pidRef.current, 'app', 'kuby-' + Date.now(), {
          kind: intent.kind,
          productKind: intent.kind,
          color: intent.color,
          title: name,
          usedAi: res.usedAi,
          agentTexts: planTextsRef.current,
        })
        await updateProjectStatus(pidRef.current, 'published', { published_at: new Date().toISOString() })
        const pub = await publishArtifact(pidRef.current, res.html, name)
        setPublishUrl(pub.url)
        setPublishMode(pub.mode)
        setNote(
          (pub.note || '') + (res.usedAi ? ' 產物由 AI 團隊實作。' : ' 已用內建範本。'),
        )
      } catch (e: any) {
        setNote('⚠ 持久化/發佈失敗：' + (e?.message || String(e)))
      }
      setPhase('done')
    } catch (e: any) {
      setError('產物產生失敗：' + (e?.message || String(e)))
      setPhase('error')
    }
  }

  const Header = (
    <div className="flex items-center justify-between px-6 py-3 border-b border-white/10 bg-[#0a0a12]">
      <button onClick={onHome} className="flex items-center gap-2 text-sm text-white/80 hover:text-white">
        <span className="w-6 h-6 rounded-md flex items-center justify-center text-xs" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
          ✦
        </span>
        Kuby
        <span className="text-white/40">/</span>
        <span className="text-white/40 hover:text-white">返回首頁</span>
      </button>
      <div className="flex items-center gap-3">
        <span className={`text-xs px-2 py-1 rounded-full ${aiOn ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`} title={ai.baseUrl}>
          {aiOn ? `🤖 ${ai.model}` : '⚠ 未連 AI'}
        </span>
        <button onClick={onHome} className="text-xs text-white/60 hover:text-white border border-white/15 px-3 py-1 rounded-full">
          ← 首頁
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#0a0a12] text-white">
      {Header}
      <main className="max-w-3xl mx-auto p-6">
        {/* PLANNING */}
        {phase === 'planning' && (
          <div>
            <h2 className="text-lg font-semibold mb-1">{name || '建立中…'}</h2>
            <p className="text-white/40 text-sm mb-4">
              類型 <b className="text-indigo-300">{intent.kind}</b> · 難度
              <b className="ml-1 text-indigo-300">{DIFF_LABEL[level]}</b>
              · 依難度調用 {planAgentIds.length} 位角色，並行處理
            </p>
            <ul className="space-y-2">
              {logs.map((log) => (
                <li key={log.agent} className="flex items-start gap-3 p-3 rounded-xl bg-white/5">
                  <span className="w-4 mt-0.5">
                    {log.status === 'done' ? '✅' : log.status === 'running' ? '⏳' : log.status === 'skipped' ? '⚠' : '⚪'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-white/50 mb-1">{log.role}</div>
                    <div className="text-sm whitespace-pre-wrap break-words">{log.text || '思考中…'}</div>
                  </div>
                </li>
              ))}
              {/* 工程師預覽（實際在 building 階段跑） */}
              <li className="flex items-start gap-3 p-3 rounded-xl border border-dashed border-white/10 opacity-60">
                <span className="w-4 mt-0.5">⚙️</span>
                <div className="flex-1">
                  <div className="text-xs text-white/50 mb-1">Kai · 工程師</div>
                  <div className="text-sm text-white/40">確認後會依規劃產出可執行頁面</div>
                </div>
              </li>
            </ul>
            {note && <p className="text-amber-400 text-xs mt-3">{note}</p>}
          </div>
        )}

        {/* ANSWERING */}
        {phase === 'answering' && (
          <div>
            <h2 className="text-lg font-semibold mb-1">確認你的選擇</h2>
            <p className="text-white/40 text-sm mb-4">
              針對 <b className="text-indigo-300">{intent.kind}</b> 的專屬問題。沒選的會用建議值（綠框高亮）。
            </p>
            <div className="space-y-4">
              {cards.map((qc) => (
                <div key={qc.id} className="p-3 rounded-xl bg-white/5">
                  <p className="text-sm font-medium mb-2">{qc.question}</p>
                  <div className="flex flex-wrap gap-2">
                    {qc.options.map((o) => {
                      const active = answers[qc.id] === o.id
                      return (
                        <button
                          key={o.id}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qc.id]: o.id }))}
                          className={
                            (active ? 'px-3 py-1.5 rounded-full text-white ' : 'px-3 py-1.5 rounded-full border border-white/20 text-white/70 ') +
                            (o.recommended ? 'ring-1 ring-emerald-400/60' : '')
                          }
                          style={active ? { background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' } : undefined}
                        >
                          {o.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={start} className="px-3 py-2 rounded-xl border border-white/20 text-white/70">
                重看規劃
              </button>
              <button
                onClick={confirmAnswers}
                className="flex-1 py-2 rounded-xl text-white text-sm font-semibold"
                style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
              >
                確認並產出 + 發佈
              </button>
            </div>
          </div>
        )}

        {/* BUILDING */}
        {phase === 'building' && (
          <div className="text-center py-12">
            <div className="text-4xl mb-3 animate-pulse">🔨</div>
            <p className="text-white/60">工程師 Kai 正在實作「{name}」並發佈…</p>
            <p className="text-white/30 text-xs mt-2">若 AI 逾時會自動回退內建範本</p>
          </div>
        )}

        {/* DONE */}
        {phase === 'done' && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">{name}</h2>
              <div className="flex gap-2">
                <button onClick={confirmAnswers} className="px-3 py-1.5 rounded-xl border border-white/20 text-sm text-white/70">
                  重做
                </button>
                <button onClick={onHome} className="px-3 py-1.5 rounded-xl text-sm text-white" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                  返回首頁
                </button>
              </div>
            </div>
            <div className="flex gap-2 text-xs mb-3">
              <span className={`px-2 py-1 rounded-full ${usedAi ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                {usedAi ? '✅ AI 團隊實作' : '⚠ 內建範本'}
              </span>
              <span className="px-2 py-1 rounded-full bg-white/10 text-white/60">{intent.kind}</span>
            </div>
            {note && <p className={`text-sm mb-3 ${note.startsWith('⚠') ? 'text-amber-400' : 'text-emerald-400'}`}>{note}</p>}

            {/* 外部可分享的連結 */}
            {publishUrl && (
              <div className="mb-4 p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">🌍 外部查看連結{publishMode === 'local' ? '（本地預覽，非公開）' : '（公開）'}</span>
                  <div className="flex gap-2">
                    <a href={publishUrl} target="_blank" rel="noreferrer" className="text-xs px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30">
                      在新分頁開啟
                    </a>
                    <button onClick={() => downloadHtml(artifact, name)} className="text-xs px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20">
                      下載 HTML
                    </button>
                  </div>
                </div>
                <div className="text-xs text-white/40 break-all font-mono bg-black/30 rounded p-2">{publishUrl}</div>
              </div>
            )}
            {artifact && (
              <iframe
                title="artifact-preview"
                srcDoc={artifact}
                className="w-full h-[62vh] rounded-xl bg-white border border-white/10"
              />
            )}
          </div>
        )}

        {/* ERROR */}
        {phase === 'error' && (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">⚠️</div>
            <p className="text-rose-400 text-sm mb-4">{error || '發生錯誤'}</p>
            <div className="flex gap-2 justify-center">
              <button onClick={confirmAnswers} className="px-4 py-2 rounded-xl text-white text-sm" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                重試
              </button>
              <button onClick={onHome} className="px-4 py-2 rounded-xl border border-white/20 text-sm text-white/70">
                返回首頁
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
