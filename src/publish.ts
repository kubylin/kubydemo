// ── 發佈層：把生成的 HTML 存到 Supabase 公開 bucket，外部就能用連結查看 ──
// 需要 service_role key（VITE_SUPABASE_SERVICE_KEY）才能自動建立 bucket 與設 RLS。
// 沒有 service key 時回退：產生本地預覽 URL（同機 dev server）+ 提供下載。

import { createClient } from '@supabase/supabase-js'
import { supabase } from './db'
import { v4 as uuid } from 'uuid'

const BUCKET = 'artifacts'
const serviceKey = import.meta.env.VITE_SUPABASE_SERVICE_KEY as string | undefined

// 用 service_role key 建一個獨立 client（有權限建 bucket / 設 RLS / 寫公開檔案）
function svc() {
  if (!serviceKey) return null
  const url = import.meta.env.VITE_SUPABASE_URL as string
  return createClient(url, serviceKey)
}

let bucketReady = false

async function ensureBucket(): Promise<boolean> {
  if (!serviceKey) return false
  if (bucketReady) return true
  try {
    const client = svc()
    if (!client) {
      // 用 anon client 嘗試建立（有些專案允許）
      const { error } = await supabase.storage.createBucket(BUCKET, { public: true })
      if (error) return false
    } else {
      const { error } = await client.storage.createBucket(BUCKET, { public: true })
      // 409 = 已存在，不算失敗
      if (error && !String(error.message || error).includes('already exists')) return false
    }
    bucketReady = true
    return true
  } catch {
    return false
  }
}

export interface PublishResult {
  url: string
  path: string
  mode: 'public' | 'local'
  note: string
}

// 發佈一個 artifact：回傳可分享的連結
export async function publishArtifact(projectId: string, html: string, title: string): Promise<PublishResult> {
  const ext = 'html'
  const path = `${projectId}/${uuid()}.${ext}`

  // 嘗試存到公開 bucket
  try {
    const ok = await ensureBucket()
    const { error } = await supabase.storage.from(BUCKET).upload(path, html, {
      contentType: 'text/html; charset=utf-8',
      upsert: true,
    })
    if (ok && !error) {
      const url = `${(import.meta.env.VITE_SUPABASE_URL as string).replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}/${path}`
      return {
        url,
        path,
        mode: 'public',
        note: `已發佈到 Supabase 公開 bucket「${BUCKET}」，外部可直接開。`,
      }
    }
    // 有 error 但有 service key：可能 bucket 存在但 RLS 擋住，仍嘗試給 public url
    if (error) {
      const msg = String((error as any).message || error)
      if (serviceKey && msg.includes('permission') || msg.includes('RLS') || msg.includes('policy')) {
        // 嘗試用 service key 上傳
        const client = svc()
        if (client) {
          const r = await client.storage.from(BUCKET).upload(path, html, { contentType: 'text/html; charset=utf-8', upsert: true })
          if (!r.error) {
            const url = `${(import.meta.env.VITE_SUPABASE_URL as string).replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}/${path}`
            return { url, path, mode: 'public', note: '已用 service key 發佈。' }
          }
        }
      }
    }
  } catch {
    /* 落到本地回退 */
  }

  // ── 回退：本地預覽 + 下載 ──
  const blob = new Blob([html], { type: 'text/html; charset=utf-8' })
  const localUrl = URL.createObjectURL(blob)
  return {
    url: localUrl,
    path,
    mode: 'local',
    note: `⚠ 未能發佈到公開連結（需設定 VITE_SUPABASE_SERVICE_KEY）。已改為本地預覽，可點下方「下載 HTML」分享。標題：${title}`,
  }
}

// 下載為 .html 檔（給本地回退時分享用）
export function downloadHtml(html: string, name: string) {
  const blob = new Blob([html], { type: 'text/html; charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${name || 'kuby'}.html`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
