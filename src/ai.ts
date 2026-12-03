// ── AI 整合層 ──
// 接 Open WebUI / OpenAI 相容的 chat completions（前端只能打到 /api/v1/chat/completions）。
// 依「階段」讓多個 agent 真實參與：規劃 → 設計 → 實作（工程師產出可執行 HTML）。
// 若 AI 不可用（未設定 / 403 / 逾時 / 網路），自動回退到本地範本產生器，保證 always 有產物。

import { buildArtifact, type ArtifactInput } from './artifacts'
import { ROLES } from './data'
import { colorForIdea } from './theme'
import type { Intent } from './intent'

// ── 設定 ──
export interface AiConfig {
  baseUrl: string
  apiKey: string
  model: string
}

const LS_KEY = 'kuby_ai_config'

function envConfig(): AiConfig {
  // 預設用免 key、免地區、CORS 開放的 pollinations（OpenAI 相容），讓部署版外網可直接用、
  // 不需暴露任何本機 LLM。本地若想用自己的 Open WebUI，在 .env.local 覆寫 VITE_AI_* 即可。
  return {
    baseUrl: (import.meta.env.VITE_AI_BASE_URL as string) || 'https://text.pollinations.ai',
    apiKey: (import.meta.env.VITE_AI_API_KEY as string) || '',
    model: (import.meta.env.VITE_AI_MODEL as string) || 'openai',
  }
}

// 免 key 的公開端點（pollinations）：不需 apiKey 也可用。
function isKeyless(c: AiConfig): boolean {
  return /pollinations\.ai/i.test(c.baseUrl)
}

// 端點路徑：Open WebUI 用 /api/v1/chat/completions；pollinations 用 /openai/chat/completions。
function completionsPath(c: AiConfig): string {
  return isKeyless(c) ? '/openai/chat/completions' : '/api/v1/chat/completions'
}
function modelsPath(c: AiConfig): string {
  return isKeyless(c) ? '/models' : '/api/v1/models'
}

export function loadAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return { ...envConfig(), ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return envConfig()
}

export function saveAiConfig(c: Partial<AiConfig>) {
  const next = { ...loadAiConfig(), ...c }
  localStorage.setItem(LS_KEY, JSON.stringify(next))
  return next
}

// 是否「有設定且可能可用」。免 key 端點（pollinations）只需 baseUrl；其他端點需要 key。
export function aiIsConfigured(c: AiConfig): boolean {
  return !!c.baseUrl && (isKeyless(c) || !!c.apiKey)
}

// 免 key 端點不带 Authorization header；其他端點帶 Bearer。
function authHeaders(c: AiConfig): Record<string, string> {
  if (isKeyless(c)) return {}
  return c.apiKey ? { Authorization: `Bearer ${c.apiKey}` } : {}
}

// 拉可用 model 清單（動態：使用者可能切換模型）。免 key 端點用 /models。
export async function listModels(c: AiConfig): Promise<string[]> {
  if (!aiIsConfigured(c)) return []
  try {
    const res = await fetch(`${c.baseUrl.replace(/\/$/, '')}${modelsPath(c)}`, {
      headers: authHeaders(c),
    })
    if (!res.ok) return []
    const data = await res.json()
    const arr = Array.isArray(data) ? data : data?.data
    if (!Array.isArray(arr)) return []
    return arr.map((m: any) => m?.id || m?.name).filter(Boolean)
  } catch {
    return []
  }
}

// ── 單次 chat 呼叫 ──
interface ChatMsg {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// 核心：一次 chat 呼叫（不做 model 自動切換）
async function chatCore(
  c: AiConfig,
  model: string,
  messages: ChatMsg[],
  onDelta?: (text: string) => void,
  timeoutMs = 120_000,
): Promise<string> {
  const url = `${c.baseUrl.replace(/\/$/, '')}${completionsPath(c)}`
  const body: any = {
    model,
    messages,
    stream: !!onDelta,
    temperature: 0.7,
  }
  // 不設 max_tokens：避免超過小模型 context 上限導致 400

  // 逾時控制：LLM 還在吐字就不斷線，只有超過 timeout 或連線中斷才 abort
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new DOMException('timeout', 'TimeoutError')), timeoutMs)
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(c),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (e: any) {
    // 網路中斷 / DNS / 連線 reset → 明確的 TimeoutError 語意，呼叫端會降級到範本
    clearTimeout(timer)
    const isAbort = e?.name === 'AbortError' || e?.name === 'TimeoutError'
    throw new AiError(isAbort ? '連線中斷，已降級到範本' : '無法連到 AI 服務，已降級到範本', 0, String(e?.message || e))
  }
  clearTimeout(timer)

  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new AiError(statusMessage(res.status), res.status, detail)
  }

  if (!onDelta) {
    const data = await res.json()
    return data?.choices?.[0]?.message?.content ?? ''
  }

  // ── 串流：解析 SSE（LLM 持續產出就不斷，只有連線中斷/逾時才丟錯）──
  const reader = res.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder()
  let full = ''
  let buf = ''
  while (true) {
    let chunk: ReadableStreamReadResult<Uint8Array>
    try {
      chunk = await reader.read()
    } catch (e: any) {
      throw new AiError('串流中斷，已降級到範本', 0, String(e?.message || e))
    }
    if (chunk.done) break
    buf += decoder.decode(chunk.value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() ?? ''
    for (const line of lines) {
      const t = line.trim()
      if (!t || !t.startsWith('data:')) continue
      const payload = t.slice(5).trim()
      if (payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload)
        const delta = json?.choices?.[0]?.delta?.content
        if (delta) {
          full += delta
          onDelta(delta)
        }
      } catch {
        /* 部分 chunk 可能跨行，忽略 */
      }
    }
  }
  return full
}

// 對外：若 model 找不到（使用者在 Open WebUI 切換了模型），自動改用可用 model 重試
async function chatOnce(
  c: AiConfig,
  messages: ChatMsg[],
  onDelta?: (text: string) => void,
  timeoutMs = 120_000,
): Promise<string> {
  try {
    return await chatCore(c, c.model, messages, onDelta, timeoutMs)
  } catch (e: any) {
    // 只在「model 找不到」時自動換 model 重試一次；其他錯誤直接丟出由呼叫端降級
    const detail = String(e?.detail || e?.message || '')
    if (e instanceof AiError && (e.status === 404 || /model not found/i.test(detail))) {
      const models = await listModels(c)
      if (models.length) {
        const model = models.find((m) => m !== c.model) || models[0]
        // 記一下，讓 UI 知道實際用了哪個 model
        ;(window as any).__kubyActiveModel = model
        return await chatCore(c, model, messages, onDelta, timeoutMs)
      }
    }
    throw e
  }
}

export class AiError extends Error {
  status: number
  detail: string
  constructor(msg: string, status: number, detail = '') {
    super(msg)
    this.name = 'AiError'
    this.status = status
    this.detail = detail
  }
}

function statusMessage(status: number): string {
  switch (status) {
    case 401:
      return 'API key 無效或未提供，請到「AI 設定」檢查 key。'
    case 403:
      return '此 API key 沒有權限存取該 model（403）。請在 Open WebUI 把這個 key 授權給 model，或換一個有權限的 key。'
    case 404:
      return '找不到該 model 或端點（404）。請確認 model 名稱與 baseUrl。'
    case 429:
      return '請求過於頻繁（429），請稍後再試。'
    case 405:
      return '端點不接受 POST（405）。請確認 baseUrl 指向 Open WebUI 根，而非前端 proxy。'
    default:
      return `AI 呼叫失敗（HTTP ${status}），已回退到範本產生器。`
  }
}

// ── 測試連線（給設定面板用）──
export async function testAi(c: AiConfig): Promise<{ ok: boolean; message: string }> {
  if (!aiIsConfigured(c)) return { ok: false, message: '尚未設定 API key 或 baseUrl。' }
  try {
    const out = await chatOnce(c, [{ role: 'user', content: 'ping' }], undefined)
    if (!out || !out.trim()) return { ok: false, message: '連線成功但回傳空內容。' }
    return { ok: true, message: `連線成功（model: ${c.model}）。回應：${out.slice(0, 40).trim()}…` }
  } catch (e: any) {
    if (e instanceof AiError) return { ok: false, message: e.message + (e.detail ? `（${e.detail.slice(0, 120)}）` : '') }
    return { ok: false, message: '無法連到 AI 服務：' + (e?.message || String(e)) }
  }
}

// ── 產物 HTML 抽取：把模型回傳的 code fence / 雜訊剝掉，只留一個完整 HTML 文件 ──
export function extractHtml(raw: string): string {
  let s = raw.trim()
  // 剝掉 ```html ... ``` 或 ``` ... ```
  const fence = s.match(/```(?:html|htm|xml)?\s*([\s\S]*?)```/)
  if (fence) s = fence[1].trim()
  // 若模型多講了話，抓 <html ...>...</html> 區段
  const htmlMatch = s.match(/<html[\s\S]*<\/html>/i)
  if (htmlMatch) s = htmlMatch[0]
  else if (s.startsWith('<')) {
    // 只有片段（已開頭標籤），包一層完整文件
    s =
      '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' +
      s +
      '</body></html>'
  }
  return s
}

// 依 agent id 取得角色中文名（含新命名）
function roleById(id: string) {
  return ROLES.find((r) => r.id === id)
}

// 把 idea + 答案整理成給 LLM 的任務背景（含使用者原始想法全文，讓產物貼合想法）
function brief(intent: Intent, answers: Record<string, string>, color: string, rawIdea = ''): string {
  const a = Object.entries(answers)
    .filter(([, v]) => v)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join('\n')
  return [
    `產品類型：${intent.kind}`,
    `使用者原始想法：${rawIdea || intent.title}`,
    `標題：${intent.title}`,
    `需求概述：${intent.summary}`,
    a ? `已確認選項：\n${a}` : '',
    `品牌主色：${color}`,
  ]
    .filter(Boolean)
    .join('\n')
}

// 單一 agent 階段的對話記錄（給 UI 顯示）
export interface AgentLog {
  agent: string
  role: string
  text: string
  status: 'idle' | 'running' | 'done' | 'skipped'
}

// 依想法難度決定「要調用哪些角色」——難度越高，參與的 agent 越多。
// 節省時間：簡單想法只叫工程師，複雜想法才叫齊規劃/產品/架構。
export type Difficulty = 'simple' | 'medium' | 'complex'

const AGENT_TASKS: Record<string, string> = {
  lead: '用 1-2 句說明你如何拆解這個需求、要交付什麼。',
  product: '用 2-3 句寫出核心功能與使用者故事（PRD 摘要）。',
  architect: '用 1-2 句說明前端技術與資料/後端設計。',
}

// 依 intent 類型 + 想法長度估算難度，回傳要參與的 agent 清單
export function assessDifficulty(idea: string, intent: Intent): { level: Difficulty; agents: string[] } {
  const t = idea.trim()
  const len = t.length
  // 複雜類型（需要計費/後端/多流程）→ 全部 agent
  if (intent.kind === 'saas' || intent.kind === 'ecommerce' || intent.kind === 'booking') {
    // 想法越長越複雜
    return len > 20 ? { level: 'complex', agents: ['lead', 'product', 'architect'] } : { level: 'medium', agents: ['lead', 'product'] }
  }
  // 中等類型（作品集）
  if (intent.kind === 'portfolio') {
    return { level: 'medium', agents: ['lead', 'architect'] }
  }
  // 簡單類型（遊戲/簡報/通用）→ 只要領航員 + 工程師，最快
  if (intent.kind === 'game' || intent.kind === 'deck' || intent.kind === 'generic') {
    // 很簡短 → 只有工程師直接做
    return len < 12 ? { level: 'simple', agents: [] } : { level: 'simple', agents: ['lead'] }
  }
  return { level: 'simple', agents: ['lead'] }
}

// 跑規劃階段：依難度選 agent，並行執行，每個 agent 獨立逾時 + 降級。
// onLog 在每個 agent 開始/更新/完成時被呼叫，UI 即時更新。
export async function runPlanning(
  c: AiConfig,
  idea: string,
  intent: Intent,
  answers: Record<string, string>,
  onLog: (log: AgentLog) => void,
): Promise<{ agentTexts: Record<string, string>; degraded: boolean; note?: string }> {
  const { agents } = assessDifficulty(idea, intent)
  const color = colorForIdea(idea) || intent.color
  const briefText = brief(intent, answers, color, idea)

  // 沒設定 AI → 全部預設內容，不呼叫
  if (!aiIsConfigured(c)) {
    const fallback: Record<string, string> = {
      lead: '收到需求，啟動 Plan 規劃。',
      product: '完成 PRD：核心功能與使用者故事（預設）。',
      architect: '系統設計：前端 + 後端（預設）。',
    }
    for (const id of agents) onLog({ agent: id, role: roleById(id)?.name || id, text: fallback[id], status: 'done' })
    return { agentTexts: fallback, degraded: false }
  }

  // 依難度選定的 agent 並行執行；每個獨立逾時，失敗/逾時則降級（不阻斷其他）
  const agentTimeout = 50_000 // 規劃 agent 是短輸出，50s 足夠
  const tasks = agents.map(async (id) => {
    const role = roleById(id)?.name || id
    onLog({ agent: id, role, text: '思考中…', status: 'running' })
    const task = AGENT_TASKS[id] || '針對這個需求給出你的專業意見。'
    try {
      let text = ''
      await chatOnce(
        c,
        [
          { role: 'system', content: `你是 Kuby 平台的「${role}」。請用簡潔繁體中文，只輸出你要給團隊看的內容，不要多餘前言。` },
          { role: 'user', content: `背景：\n${briefText}\n\n任務：${task}` },
        ],
        (d) => {
          text += d
          onLog({ agent: id, role, text, status: 'running' })
        },
        agentTimeout,
      )
      text = text.trim()
      if (!text) {
        onLog({ agent: id, role, text: '（此階段略過）', status: 'skipped' })
        return { id, text: '（此階段略過）', degraded: true }
      }
      onLog({ agent: id, role, text, status: 'done' })
      return { id, text, degraded: false }
    } catch (e: any) {
      const msg = e?.name === 'TimeoutError' ? '逾時，已降級' : e?.message || '失敗，已降級'
      onLog({ agent: id, role, text: '⚠ ' + msg, status: 'skipped' })
      return { id, text: '⚠ ' + msg, degraded: true }
    }
  })

  const settled = await Promise.allSettled(tasks)
  const agentTexts: Record<string, string> = {}
  let degraded = false
  let note: string | undefined
  settled.forEach((s, i) => {
    const id = agents[i]
    if (s.status === 'fulfilled') {
      agentTexts[id] = s.value.text
      if (s.value.degraded) degraded = true
    } else {
      agentTexts[id] = '（略過）'
      degraded = true
    }
  })
  if (degraded) note = '部分 agent 因逾時/失敗而降級，已用預設內容補齊。'
  return { agentTexts, degraded, note }
}

// ── 工程師階段：產出可執行 HTML。帶上規劃階段的上下文；失敗則回退範本 ──
export async function generateCode(
  c: AiConfig,
  idea: string,
  intent: Intent,
  answers: Record<string, string>,
  planContext?: Record<string, string>,
  onProgress?: (msg: string) => void,
): Promise<{ html: string; usedAi: boolean; error?: string }> {
  const color = colorForIdea(idea) || intent.color
  const briefText = brief(intent, answers, color, idea)
  onProgress?.('工程師 Kai 正在實作…')
  const planBlock = planContext
    ? Object.entries(planContext)
        .filter(([, v]) => v && !v.startsWith('⚠') && !v.includes('略過'))
        .map(([k, v]) => `- ${roleById(k)?.name || k}：${v}`)
        .join('\n')
    : ''
  const spec = [
    `請「完全依照使用者的想法」產出對應的網頁：${idea}`,
    '請產出「單一、完整、可獨立執行的 HTML 檔案」（含 <!DOCTYPE html>、內嵌 CSS 與 JS）。',
    `類型：${intent.kind}。品牌主色：${color}。`,
    '要求：響應式、現代設計、繁體中文文案、可在瀏覽器直接打開。',
    '請把使用者想法中的重點內容（名稱、主題、想呈現的東西）真實放進頁面，不要做成通用模板。',
    '如果是遊戲要可遊玩，是電商要有購物車互動，是簡報要可翻頁，是 SaaS 要有計費與功能區。',
    '只輸出 HTML 程式碼本身，不要任何解釋、不要用 markdown 围栏。',
    planBlock ? `\n團隊討論重點：\n${planBlock}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  // 沒設 AI 或 AI 不可用 → 直接回退範本（保證 always 有產物）
  if (!aiIsConfigured(c)) {
    return { html: buildArtifact({ idea, intent, answers } as ArtifactInput), usedAi: false, error: '尚未連接 AI，使用內建範本。' }
  }

  const engineTimeout = 120_000 // 產出整頁 HTML 較長，給 120s
  try {
    const out = await chatOnce(
      c,
      [
        { role: 'system', content: '你是 Kuby 平台的工程師 Kai，擅長把需求變成乾淨、可執行的前端程式碼。請直接輸出程式碼。' },
        { role: 'user', content: `背景：\n${briefText}\n\n${spec}` },
      ],
      undefined,
      engineTimeout,
    )
    const htmlOut = extractHtml(out)
    if (htmlOut && /<html/i.test(htmlOut) && /<\/body>/i.test(htmlOut)) {
      return { html: htmlOut, usedAi: true }
    }
    // 解析失敗 → 回退範本
    return { html: buildArtifact({ idea, intent, answers } as ArtifactInput), usedAi: false, error: 'AI 產物無法解析，已回退範本。' }
  } catch (e: any) {
    const msg = e?.name === 'TimeoutError' ? '工程師產出逾時，已回退範本。' : e?.message || String(e)
    return { html: buildArtifact({ idea, intent, answers } as ArtifactInput), usedAi: false, error: msg }
  }
}
