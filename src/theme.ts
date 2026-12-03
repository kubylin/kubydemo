// 品牌與設計系統：參考 atoms.dev 的深空色調與發光漸層。
export const BRAND = {
  // 品牌主漸層（深靛 → 紫），用於主 CTA 與重點区块
  gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #ec4899 100%)',
  gradientSoft: 'linear-gradient(135deg, rgba(99,102,241,.15), rgba(139,92,246,.15) 50%, rgba(236,72,153,.12))',
  glow: '0 0 80px -20px rgba(139,92,246,.5)',
  // 背景分層：由深到淺的深色，讓區塊有層次
  bg: '#0a0a12',
  bg2: '#0f0f1a',
  card: 'rgba(255,255,255,0.035)',
  cardBorder: 'rgba(255,255,255,0.08)',
  text: '#f5f5fa',
  textMuted: 'rgba(233,233,246,0.62)',
  textFaint: 'rgba(233,233,246,0.40)',
}

// 產物品牌色板（給 generated artifact 用）
export const ARTIFACT_COLORS: Record<string, string> = {
  indigo: '#4F46E5',
  emerald: '#059669',
  coral: '#F97316',
  violet: '#7C3AED',
  rose: '#E11D48',
  cyan: '#0891B2',
}
export const DEFAULT_ARTIFACT_COLOR = '#4F46E5'

// 把想法中的關鍵字映射到品牌色，讓產物風格跟需求有關聯
export function colorForIdea(idea: string): string {
  const t = idea.toLowerCase()
  if (/咖啡|cafe|coffee|茶|餐|food|餐廳|美食/.test(t)) return ARTIFACT_COLORS.coral
  if (/健康|health|醫療|醫生|doctor|診所|牙/.test(t)) return ARTIFACT_COLORS.emerald
  if (/遊戲|game|arcade|射擊|競速|跳躍/.test(t)) return ARTIFACT_COLORS.violet
  if (/電影|電影|studio|film|video|影片|動畫/.test(t)) return ARTIFACT_COLORS.cyan
  if (/花|flower|花店|wedding|婚禮|美容|salon|設計|design/.test(t)) return ARTIFACT_COLORS.rose
  if (/銀行|finance|finance|投資|投顧|crypto/.test(t)) return ARTIFACT_COLORS.cyan
  return DEFAULT_ARTIFACT_COLOR
}
