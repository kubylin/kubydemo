// 把使用者的一句話「想法」轉成可對應的產物類型與設定。
// 這是整個平台的核心：依輸入內容創造對應的東西，而不只是預約頁。

export type ProductKind =
  | 'saas'
  | 'ecommerce'
  | 'booking'
  | 'portfolio'
  | 'game'
  | 'deck'
  | 'generic'

export interface Intent {
  kind: ProductKind
  title: string
  summary: string
  color: string
  // 給 question cards 用的關鍵字，決定要問什麼
  keywords: string[]
}

import { ARTIFACT_COLORS, DEFAULT_ARTIFACT_COLOR } from './theme'
import type { QuestionCard } from './data'

const KIND_LABEL: Record<ProductKind, string> = {
  saas: 'SaaS 落地頁',
  ecommerce: '電商',
  booking: '預約 / 排程系統',
  portfolio: '個人 / 品牌作品集',
  game: '小遊戲',
  deck: '簡報',
  generic: '品牌網站',
}

// 每個 kind 的判定關鍵字（含繁中＋常見英文）
const PATTERNS: { kind: ProductKind; re: RegExp }[] = [
  { kind: 'game', re: /(遊戲|game|arcade|射擊|競速|跳躍|platformer|puzzle|解謎|卡牌|塔防|體育|競技|打磚塊|貪食蛇|snake|2048|棋|象棋|圍棋)/i },
  { kind: 'deck', re: /(簡報|投影片|slidedeck|slides|pitch|報告|presentation|路演|商業計劃|商業企劃|bp)/i },
  { kind: 'saas', re: /(saas|訂閱|計費|billing|dashboard|後台|管理系統|工具|平台|app|應用程式|登入|會員|排程|排班|工單|ticket|crm|客服|團隊|協作)/i },
  { kind: 'booking', re: /(預約|約課|課程|家教|健身|gym|診所|牙醫|醫生|doctor|dentist|salon|美髮|美容|按摩|spa|餐廳|预约|約診|挂号|排班|排課)/i },
  { kind: 'ecommerce', re: /(電商|商城|商店|shop|store|購物車|cart|購買|商品|產品目錄|咖啡|cafe|coffee|花店|花|flower|烘焙|蛋糕|茶|餐|外送|批發|品牌)/i },
  { kind: 'portfolio', re: /(作品集|portfolio|個人|resume|履歷|cv|設計師|designer|攝影師|photograph|電影|film|studio|動畫|個人網站|個人主頁|官網|介紹自己|自我介紹|介紹我|認識我|關於我|個人簡介|個人資料|我的故事|about me|about page|about section)/i },
]

export function classifyIdea(idea: string): Intent {
  const t = idea.trim()
  const base = t ? t.slice(0, 40) : '我的新產品'

  // 依順序匹配（game/deck 較特別，優先）
  for (const p of PATTERNS) {
    if (p.re.test(t)) {
      return {
        kind: p.kind,
        title: titleFor(t, p.kind),
        summary: summaryFor(t, p.kind),
        color: colorForKind(t, p.kind),
        keywords: keywordsFor(p.kind),
      }
    }
  }

  // 未命中 → 通用品牌網站（仍依關鍵字取色）
  return {
    kind: 'generic',
    title: titleFor(t, 'generic'),
    summary: `為「${base}」打造一個乾淨、專業的品牌網站，含首頁、亮點、CTA 與表單。`,
    color: colorForKind(t, 'generic'),
    keywords: ['品牌', '官網', 'landing'],
  }
}

function titleFor(t: string, kind: ProductKind): string {
  const words = t.match(/[一-龥a-zA-Z0-9]{2,10}/g)
  if (words && words.length) {
    const clean = words[0].replace(/[，。！？、,.!?]*/g, '')
    if (clean.length >= 2) {
      const label = KIND_LABEL[kind]
      return t.length <= 16 ? t : `${clean} ${label}`.trim()
    }
  }
  return KIND_LABEL[kind]
}

function summaryFor(t: string, kind: ProductKind): string {
  switch (kind) {
    case 'saas':
      return `為「${t}」打造 SaaS 落地頁：功能亮點、計費方案、登入/註冊 CTA，並附上儀表板預覽。`
    case 'ecommerce':
      return `為「${t}」建立電商：商品目錄、購物車、結帳，含優惠與品牌展示。`
    case 'booking':
      return `為「${t}」打造預約系統：排班/時段選擇、會員登入、線上付款。`
    case 'portfolio':
      return `為「${t}」建立個人/品牌作品集：作品展示、關於、聯繫。`
    case 'game':
      return `為「${t}」做一個可在瀏覽器遊玩的互動小遊戲。`
    case 'deck':
      return `把「${t}」轉成一組可翻頁的簡報，含重點頁與數據。`
    default:
      return `為「${t}」打造品牌網站：首頁、亮點、CTA、表單。`
  }
}

function keywordsFor(kind: ProductKind): string[] {
  switch (kind) {
    case 'saas':
      return ['功能', '計費', '會員', '儀表板', 'SEO']
    case 'ecommerce':
      return ['商品', '購物車', '物流', '優惠', '品牌']
    case 'booking':
      return ['時段', '會員', '付款', '排班', '通知']
    case 'portfolio':
      return ['作品', '關於', '聯繫', '品牌', 'SEO']
    case 'game':
      return ['關卡', '分數', '難度', '音效', '分享']
    case 'deck':
      return ['大綱', '頁數', '風格', '數據', '結尾']
    default:
      return ['首頁', '亮點', 'CTA', '表單', 'SEO']
  }
}

function colorForKind(t: string, _kind: ProductKind): string {
  const low = t.toLowerCase()
  if (/咖啡|cafe|coffee|茶|餐|food|餐廳|美食|花/.test(low)) return ARTIFACT_COLORS.coral
  if (/健康|health|醫療|醫生|doctor|診所|牙|gym|健身/.test(low)) return ARTIFACT_COLORS.emerald
  if (/遊戲|game|arcade|射擊|競速|跳躍|puzzle|解謎/.test(low)) return ARTIFACT_COLORS.violet
  if (/電影|film|video|影片|動畫|studio/.test(low)) return ARTIFACT_COLORS.cyan
  if (/花|flower|wedding|婚禮|美容|salon|設計|design/.test(low)) return ARTIFACT_COLORS.rose
  if (/銀行|finance|投顧|投資|crypto|saas|平台/.test(low)) return ARTIFACT_COLORS.indigo
  return DEFAULT_ARTIFACT_COLOR
}

// 依產物類型產生問題卡片（讓確認步驟跟類型相關，而非永遠問英語家教）
export function questionCardsFor(kind: ProductKind): QuestionCard[] {
  const colorCards: QuestionCard = {
    id: 'qc_color',
    question: '品牌主色？',
    options: [
      { id: 'indigo', label: '靛藍 #4F46E5', recommended: true },
      { id: 'emerald', label: '森林綠 #059669' },
      { id: 'coral', label: '珊瑚橘 #F97316' },
      { id: 'violet', label: '紫 #7C3AED' },
      { id: 'rose', label: '玫紅 #E11D48' },
    ],
  }

  switch (kind) {
    case 'saas':
      return [
        {
          id: 'qc_auth',
          question: '需要會員登入嗎？',
          options: [
            { id: 'full', label: 'Email + Google 登入', recommended: true },
            { id: 'email', label: '只要 Email' },
            { id: 'none', label: '免登入直接用' },
          ],
        },
        {
          id: 'qc_billing',
          question: '計費方式？',
          options: [
            { id: 'saas', label: '訂閱制（月/年）', recommended: true },
            { id: 'oneoff', label: '一次性付費' },
            { id: 'free', label: '全免費 + 廣告' },
          ],
        },
        colorCards,
      ]
    case 'ecommerce':
      return [
        {
          id: 'qc_pay',
          question: '付款方式？',
          options: [
            { id: 'stripe', label: '線上刷卡（Stripe）', recommended: true },
            { id: 'cod', label: '到貨付款' },
            { id: 'free', label: '免費體驗' },
          ],
        },
        {
          id: 'qc_shop',
          question: '商品規模？',
          options: [
            { id: 'small', label: '少量精選（<20）', recommended: true },
            { id: 'mid', label: '中等目錄' },
            { id: 'large', label: '大型批發' },
          ],
        },
        colorCards,
      ]
    case 'booking':
      return [
        {
          id: 'qc_auth',
          question: '需要會員登入嗎？',
          options: [
            { id: 'full', label: 'Email + Google', recommended: true },
            { id: 'email', label: '只要 Email' },
            { id: 'none', label: '免登入' },
          ],
        },
        {
          id: 'qc_pay',
          question: '付款方式？',
          options: [
            { id: 'stripe', label: '線上刷卡', recommended: true },
            { id: 'later', label: '約後再付' },
            { id: 'free', label: '免費體驗' },
          ],
        },
        colorCards,
      ]
    case 'game':
      return [
        {
          id: 'qc_genre',
          question: '遊戲類型？',
          options: [
            { id: 'casual', label: '休閒（打磚塊）', recommended: true },
            { id: 'puzzle', label: '解謎' },
            { id: 'action', label: '動作' },
          ],
        },
        colorCards,
      ]
    case 'deck':
      return [
        {
          id: 'qc_pages',
          question: '簡報頁數？',
          options: [
            { id: '5', label: '精簡 5 頁', recommended: true },
            { id: '10', label: '標準 10 頁' },
            { id: '15', label: '詳細 15 頁' },
          ],
        },
        {
          id: 'qc_style',
          question: '風格？',
          options: [
            { id: 'minimal', label: '極簡', recommended: true },
            { id: 'bold', label: '大字報' },
            { id: 'data', label: '數據導向' },
          ],
        },
        colorCards,
      ]
    case 'portfolio':
      return [
        {
          id: 'qc_type',
          question: '作品集類型？',
          options: [
            { id: 'personal', label: '個人履歷', recommended: true },
            { id: 'brand', label: '品牌官網' },
            { id: 'creative', label: '創意/影片' },
          ],
        },
        colorCards,
      ]
    default:
      return [
        {
          id: 'qc_goal',
          question: '網站主要目標？',
          options: [
            { id: 'lead', label: '收集名單', recommended: true },
            { id: 'sales', label: '直接轉換銷售' },
            { id: 'brand', label: '建立品牌' },
          ],
        },
        colorCards,
      ]
  }
}
