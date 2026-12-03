// 用 CSS 產生「看起來像螢幕截圖」的縮圖，不需要外部圖片、永遠能載入。
// 一個小瀏覽器外框 + 漸層 hero + 內容條，依產物類型給不同佈局。
import type { ProductKind } from './intent'

const KIND_ICON: Record<string, string> = {
  saas: '📊',
  ecommerce: '🛒',
  booking: '📅',
  portfolio: '🎨',
  game: '🎮',
  deck: '📑',
  generic: '🌐',
}

export function Thumbnail({
  from,
  to,
  kind = 'generic',
  label,
  className,
}: {
  from: string
  to: string
  kind?: string
  label?: string
  className?: string
}) {
  const icon = KIND_ICON[kind] ?? '🌐'
  // 依類型換不同「內容條」形狀，讓縮圖看起來不同
  const layout = layoutFor(kind)
  return (
    <div
      className={className}
      style={{
        background: `linear-gradient(135deg, ${from}, ${to})`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 瀏覽器外框 */}
      <div
        style={{
          position: 'absolute',
          inset: '12%',
          background: '#0f1220',
          borderRadius: 8,
          boxShadow: '0 10px 30px -8px rgba(0,0,0,.5)',
          overflow: 'hidden',
        }}
      >
        {/* 標題列 */}
        <div style={{ height: 14, background: 'rgba(255,255,255,.06)', display: 'flex', alignItems: 'center', gap: 3, padding: '0 6px' }}>
          <span style={{ width: 4, height: 4, borderRadius: 99, background: '#ff5f57' }} />
          <span style={{ width: 4, height: 4, borderRadius: 99, background: '#febc2e' }} />
          <span style={{ width: 4, height: 4, borderRadius: 99, background: '#28c840' }} />
        </div>
        {/* 內容 */}
        <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div
            style={{
              height: '38%',
              borderRadius: 5,
              background: `linear-gradient(135deg, ${from}, ${to})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 20,
            }}
          >
            {icon}
          </div>
          {layout.map((n, i) => (
            <div
              key={i}
              style={{
                height: 6,
                borderRadius: 99,
                width: n,
                background: 'rgba(255,255,255,.18)',
              }}
            />
          ))}
        </div>
      </div>
      {label && (
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            left: 10,
            right: 10,
            fontSize: 11,
            color: '#fff',
            textShadow: '0 1px 4px rgba(0,0,0,.5)',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </div>
      )}
    </div>
  )
}

function layoutFor(kind: string): string[] {
  switch (kind) {
    case 'saas':
      return ['70%', '90%', '55%', '80%']
    case 'ecommerce':
      return ['50%', '50%', '50%']
    case 'game':
      return ['100%', '100%', '60%']
    case 'deck':
      return ['85%', '85%', '40%']
    case 'portfolio':
      return ['40%', '40%', '40%', '70%']
    default:
      return ['70%', '85%', '55%']
  }
}

// 給 marketing / workspace 共用：每個 build 項目對應一個產物類型 + 漸層
export const BUILD_CARDS: { title: string; desc: string; from: string; to: string; kind: ProductKind; tag?: string }[] = [
  { title: 'SaaS 登入落地頁', desc: '訂閱制落地頁 + 計費', from: '#6366f1', to: '#8b5cf6', kind: 'saas', tag: '熱門' },
  { title: '獨立品牌與批發', desc: '電商目錄 + 購物車', from: '#f59e0b', to: '#ef4444', kind: 'ecommerce' },
  { title: '電影工作室網站', desc: '影片展示 + 作品集', from: '#0ea5e9', to: '#14b8a6', kind: 'portfolio' },
  { title: '創意影片', desc: 'AI 產生影片', from: '#ec4899', to: '#8b5cf6', kind: 'generic', tag: '新' },
  { title: '射擊遊戲', desc: '一鍵可遊玩', from: '#7c3aed', to: '#ec4899', kind: 'game' },
  { title: '簡報生成', desc: '需求轉成簡報', from: '#0891b2', to: '#6366f1', kind: 'deck' },
]
