export interface Option {
  id: string
  label: string
  recommended?: boolean
}
export interface QuestionCard {
  id: string
  question: string
  options: Option[]
}
export interface PipelineStep {
  agent: string
  text: string
  ms: number
}
export interface Scenario {
  id: string
  title: string
  mode: 'team' | 'engineer'
  questionCards: QuestionCard[]
  pipeline: PipelineStep[]
  color?: string
}

// Kuby 原創 AI 團隊（刻意不沿用 atoms.dev 的 Mike/Emma/… 命名）
export const ROLES = [
  { id: 'lead', name: 'Nova · 領航員', icon: '🎯' },
  { id: 'product', name: 'Yuki · 產品官', icon: '📋' },
  { id: 'architect', name: 'Riko · 架構師', icon: '🏛' },
  { id: 'engineer', name: 'Kai · 工程師', icon: '⚙️' },
  { id: 'analyst', name: 'Mira · 數據分析', icon: '📊' },
  { id: 'seo', name: 'Sena · 行銷官', icon: '🔍' },
  { id: 'growth', name: 'Rio · 增長官', icon: '📈' },
]

// 依類型產生 pipeline 文字，讓「創造」過程跟類型相關
export function pipelineFor(kind: string, idea: string): PipelineStep[] {
  const name = idea ? idea.slice(0, 28) : '你的專案'
  switch (kind) {
    case 'game':
      return [
        { agent: 'lead', text: '收到需求，判定為互動遊戲，啟動 Plan 規劃。', ms: 700 },
        { agent: 'product', text: `完成 PRD：${name} 的核心玩法、分數與關卡。`, ms: 800 },
        { agent: 'architect', text: '系統設計：Canvas 2D 遊戲迴圈 + 碰撞偵測。', ms: 800 },
        { agent: 'engineer', text: '實作可遊玩的瀏覽器遊戲；建置通過。', ms: 1000 },
      ]
    case 'deck':
      return [
        { agent: 'lead', text: '收到需求，判定為簡報，啟動 Plan 規劃。', ms: 700 },
        { agent: 'product', text: `完成大綱：${name} 的 5 頁重點結構。`, ms: 800 },
        { agent: 'architect', text: '版式設計：頁切換動畫與配色系統。', ms: 700 },
        { agent: 'engineer', text: '實作可翻頁簡報；建置通過。', ms: 900 },
      ]
    case 'ecommerce':
      return [
        { agent: 'lead', text: '收到需求，判定為電商，啟動 Plan 規劃。', ms: 700 },
        { agent: 'product', text: `完成 PRD：${name} 的商品目錄、購物車、結帳。`, ms: 850 },
        { agent: 'architect', text: '系統設計：商品/訂單/購物車資料表 + Stripe 串接。', ms: 850 },
        { agent: 'engineer', text: '實作商品頁、購物車、結帳；建置通過。', ms: 1000 },
      ]
    case 'saas':
      return [
        { agent: 'lead', text: '收到需求，判定為 SaaS，啟動 Plan 規劃。', ms: 700 },
        { agent: 'product', text: `完成 PRD：${name} 的功能亮點、計費、儀表板。`, ms: 850 },
        { agent: 'architect', text: '系統設計：Auth + 計費 + 後端 API。', ms: 850 },
        { agent: 'engineer', text: '實作落地頁、計費、儀表板；建置通過。', ms: 1000 },
      ]
    case 'portfolio':
      return [
        { agent: 'lead', text: '收到需求，判定為作品集，啟動 Plan 規劃。', ms: 700 },
        { agent: 'product', text: `完成 PRD：${name} 的作品展示與關於。`, ms: 800 },
        { agent: 'architect', text: '版式設計：響應式 grid + 品牌色。', ms: 700 },
        { agent: 'engineer', text: '實作作品集頁面；建置通過。', ms: 900 },
      ]
    default:
      return [
        { agent: 'lead', text: '收到需求，判定為品牌/預約網站，啟動 Plan 規劃。', ms: 700 },
        { agent: 'product', text: `完成 PRD：${name} 的功能、流程、使用者故事。`, ms: 850 },
        { agent: 'architect', text: '系統設計：React+Tailwind 前端 + 後端 Auth/DB。', ms: 850 },
        { agent: 'engineer', text: '實作落地頁、功能、表單；建置通過。', ms: 1000 },
      ]
  }
}

// 舊 S1 保留供後向相容
export const S1: Scenario = {
  id: 's1',
  title: '線上英語家教預約平台',
  mode: 'team',
  color: '#4F46E5',
  questionCards: [
    {
      id: 'qc1',
      question: '需要會員登入嗎？',
      options: [
        { id: 'full', label: 'Email + Google 登入', recommended: true },
        { id: 'email', label: '只要 Email 註冊' },
        { id: 'none', label: '免註冊直接用' },
      ],
    },
    {
      id: 'qc2',
      question: '付款方式？',
      options: [
        { id: 'stripe', label: '線上刷卡（Stripe）', recommended: true },
        { id: 'later', label: '課後再付' },
        { id: 'free', label: '免費體驗' },
      ],
    },
    {
      id: 'qc3',
      question: '品牌主色？',
      options: [
        { id: 'indigo', label: '靛藍 #4F46E5', recommended: true },
        { id: 'emerald', label: '森林綠 #059669' },
        { id: 'coral', label: '珊瑚橘 #F97316' },
      ],
    },
  ],
  pipeline: [
    { agent: 'lead', text: '收到需求，判定為新產品，啟動 Plan 規劃。', ms: 700 },
    { agent: 'product', text: '完成 PRD：約課 / 排課表 / 會員 / 付款；3 則使用者故事。', ms: 900 },
    { agent: 'architect', text: '系統設計：React+Tailwind 前端，後端 Auth+DB。', ms: 900 },
    { agent: 'engineer', text: '實作落地頁、課表、預約表單、會員、付款；建置通過。', ms: 1100 },
  ],
}

// 範本卡片（首頁 / 範本頁展示用）
export interface Template {
  id: string
  name: string
  cat: string
  kind: ProductKind
  cover: [string, string] // 漸層兩端
  views?: number
  author?: string
}
import type { ProductKind } from './intent'
export const TEMPLATES: Template[] = [
  { id: 't1', name: 'SaaS 登入落地頁', cat: '落地頁', kind: 'saas', cover: ['#6366f1', '#8b5cf6'], views: 1203, author: 'Nova' },
  { id: 't2', name: '咖啡品牌電商', cat: '電商', kind: 'ecommerce', cover: ['#f59e0b', '#ef4444'], views: 980, author: 'Kai' },
  { id: 't3', name: '電影工作室網站', cat: '完整網站', kind: 'portfolio', cover: ['#0ea5e9', '#14b8a6'], views: 742, author: 'Yuki' },
  { id: 't4', name: '健身預約系統', cat: '落地頁', kind: 'booking', cover: ['#10b981', '#0891b2'], views: 610, author: 'Rio' },
  { id: 't5', name: '打磚塊遊戲', cat: '遊戲', kind: 'game', cover: ['#7c3aed', '#ec4899'], views: 2043, author: 'Kai' },
  { id: 't6', name: '個人作品集', cat: '完整網站', kind: 'portfolio', cover: ['#f43f5e', '#8b5cf6'], views: 512, author: 'Sena' },
  { id: 't7', name: '投資簡報', cat: '落地頁', kind: 'deck', cover: ['#0ea5e9', '#6366f1'], views: 388, author: 'Mira' },
  { id: 't8', name: '花店電商', cat: '電商', kind: 'ecommerce', cover: ['#ec4899', '#f97316'], views: 845, author: 'Kai' },
  { id: 't9', name: '線上課程平台', cat: '落地頁', kind: 'saas', cover: ['#8b5cf6', '#ec4899'], views: 1100, author: 'Nova' },
  { id: 't10', name: '競速賽車遊戲', cat: '遊戲', kind: 'game', cover: ['#f97316', '#ef4444'], views: 1560, author: 'Kai' },
  { id: 't11', name: '牙醫預約系統', cat: '落地頁', kind: 'booking', cover: ['#0ea5e9', '#6366f1'], views: 430, author: 'Rio' },
  { id: 't12', name: '科技創業簡報', cat: '落地頁', kind: 'deck', cover: ['#6366f1', '#0ea5e9'], views: 990, author: 'Mira' },
]

// 探索：全平台公開專案（對應 產品信息「資源→探索」）
export interface ExploreItem {
  id: string
  name: string
  author: string
  authorInitial: string
  cat: string
  kind: ProductKind
  cover: [string, string]
  views: number
}
export const EXPLORE: ExploreItem[] = [
  { id: 'e1', name: 'AI 客服機器人企劃', author: '陳志豪', authorInitial: '陳', cat: '生產力', kind: 'saas', cover: ['#6366f1', '#8b5cf6'], views: 3201 },
  { id: 'e2', name: '手作咖啡電商概念', author: '林美玲', authorInitial: '林', cat: 'E-commerce', kind: 'ecommerce', cover: ['#f59e0b', '#ef4444'], views: 2870 },
  { id: 'e3', name: '像素風格冒險遊戲', author: '王大文', authorInitial: '王', cat: '遊戲', kind: 'game', cover: ['#7c3aed', '#ec4899'], views: 5410 },
  { id: 'e4', name: '投資募資簡報', author: '張小芸', authorInitial: '張', cat: '深度研究', kind: 'deck', cover: ['#0ea5e9', '#6366f1'], views: 1290 },
  { id: 'e5', name: '攝影師作品集', author: '李政', authorInitial: '李', cat: '網站', kind: 'portfolio', cover: ['#f43f5e', '#8b5cf6'], views: 880 },
  { id: 'e6', name: '美髮預約系統', author: '王美琪', authorInitial: '王', cat: '原型', kind: 'booking', cover: ['#10b981', '#0891b2'], views: 640 },
]

// 自動化：使用者建立的排程任務（對應 產品信息「資源→自動化」）
export interface Automation {
  id: string
  name: string
  schedule: string
  status: 'active' | 'paused'
  lastRun: string
}
export const AUTOMATIONS_SEED: Automation[] = [
  { id: 'a1', name: '每週 SEO 健康檢查', schedule: '每週一 09:00', status: 'active', lastRun: '2 天前' },
  { id: 'a2', name: '每日新專案掃描', schedule: '每日 08:00', status: 'active', lastRun: '1 天前' },
  { id: 'a3', name: '每月營收彙總報告', schedule: '每月 1 日 10:00', status: 'paused', lastRun: '1 週前' },
]

// 專家展示（Kuby 社群專家，原創命名）
export const EXPERTS = [
  { name: 'Sena', title: '行銷官', icon: '🔍' },
  { name: 'Mira', title: '數據分析', icon: '📊' },
  { name: 'Yuki', title: '產品官', icon: '📋' },
  { name: 'Rio', title: '增長官', icon: '📈' },
]

// 信任數字
export const TRUST = [
  { n: '120+', l: '國家與地區' },
  { n: '48 萬', l: '使用者' },
  { n: '9,200', l: '社群人數' },
  { n: '3.4k', l: 'GitHub Star' },
]

export const LOGOS = ['Acme', 'Northwind', 'Globex', 'Initech', 'Umbrella', 'Stark', 'Wayne', 'Hooli']

export const TESTIMONIALS = [
  { q: '兩小時做出可上線的 MVP，省了整個團隊。', a: '— 創業者，張先生' },
  { q: 'SEO 功能讓我們的自然流量翻了 3 倍。', a: '— 行銷，林小姐' },
  { q: '不會寫程式也能做出全端應用。', a: '— 學生，陳同學' },
]

export const FAQ = [
  { q: '什麼是 Kuby 這個平台？', a: 'Kuby 是一個 AI 團隊平台，用一句話就能把想法變成可上線的網站、遊戲、簡報或電商。' },
  { q: '我可以用它建立什麼？', a: 'SaaS 落地頁、電商、預約系統、個人作品集、小遊戲、簡報，以及通用品牌網站。' },
  { q: '需要具備程式或技術能力嗎？', a: '不需要。用自然語言描述需求，AI 團隊（產品、架構、工程師、SEO）會處理其餘的事。' },
  { q: '可以發布到自有網域嗎？', a: '可以，Pro 以上方案支援自訂網域與 CDN。' },
]
