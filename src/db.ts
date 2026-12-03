import { createClient } from '@supabase/supabase-js'
import { v4 as uuid } from 'uuid'


// 延迟创建：缺 URL/key 时不抛错（例如生产构建没注入 env 时），
// 让应用仍能渲染；真正用到 DB 时才报错并回退。
let _client: ReturnType<typeof createClient> | null = null
export function getSupabase() {
  if (_client) return _client
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  if (!url || !key) {
    // 返回一个 no-op client，避免调用处崩溃
    _client = createClient('http://localhost:0', 'public-placeholder')
  } else {
    _client = createClient(url, key)
  }
  return _client
}
// 调用处用 db() 取 client：缺 URL/key 时回退 no-op client，不崩溃。
// 返回 any 避免 Supabase 泛型在无表类型时把 insert 推导成 never[]。
export function db(): any {
  return getSupabase()
}

// 免註冊：用瀏覽器端 uuid 當 owner
export function getAnonId(): string {
  let id = localStorage.getItem('kuby_anon_id')
  if (!id) {
    id = uuid()
    localStorage.setItem('kuby_anon_id', id)
  }
  return id
}

// 對 FK 競爭（新寫入的 row 尚未對後續查詢可見）做短暫重試
async function withRetry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  let lastErr: any
  for (let i = 0; i < tries; i++) {
    try {
      return await fn()
    } catch (e) {
      lastErr = e
      const msg = String((e as any)?.message || e || '')
      if (msg.includes('23503') || msg.includes('foreign key')) {
        await new Promise((r) => setTimeout(r, 250 * (i + 1)))
        continue
      }
      throw e
    }
  }
  throw lastErr
}

export async function createProject(name: string, platform: 'web' | 'android' = 'web') {
  const { data, error } = await db()
    .from('projects')
    .insert({ anon_id: getAnonId(), name, platform, status: 'planning' })
    .select()
    .single()
  if (error) throw new Error('createProject: ' + (error.message || error.code || 'unknown'))
  return data as any
}

export async function createConversation(projectId: string, mode: 'team' | 'engineer' = 'team') {
  const { data, error } = await db()
    .from('conversations')
    .insert({ project_id: projectId, anon_id: getAnonId(), mode })
    .select()
    .single()
  if (error) throw new Error('createConversation: ' + (error.message || error.code || 'unknown'))
  return data as any
}

export async function updateProjectStatus(id: string, status: string, extra: any = {}) {
  const { error } = await db().from('projects').update({ status, ...extra }).eq('id', id)
  if (error) throw new Error('updateProjectStatus: ' + (error.message || error.code || 'unknown'))
  return true
}

export async function addMessage(conversationId: string, sender: string, content: string) {
  const { error } = await db()
    .from('messages')
    .insert({ conversation_id: conversationId, sender, content })
  if (error) throw new Error('addMessage: ' + (error.message || error.code || 'unknown'))
  return true
}

export async function addArtifact(
  projectId: string,
  kind: string,
  contentRef: string,
  meta: any = {},
) {
  // 對 FK 競爭重試：新寫入的 project 行可能尚未對後續 artifact 插入可見
  await withRetry(async () => {
    const { error } = await db()
      .from('artifacts')
      .insert({ project_id: projectId, kind, content_ref: contentRef, meta })
    if (error) throw new Error(error.message || error.code || 'unknown')
  })
  return true
}