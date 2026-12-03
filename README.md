# Kuby

Kuby 是一個 **AI 創造平台**：輸入一句想法，多個 agent 依難度協作，產出**可執行的網頁**，並發佈成**外部可分享的連結**。

> **線上 Demo（外網可直連、已連上免 key 的公共 LLM）：** https://kubylin.github.io/kubydemo/
>
> 任何人打開即可用，無需任何 key、無需暴露任何本機服務。

介面是**雙狀態（dual-state）**設計：

- **登錄前**：行銷宣傳首頁（範本、產品、使用案例、提示詞、資源、定價），讓訪客了解 Kuby 能做什麼。
- **登錄後**：工作區（探索 / 專案 / 自動化 / 建立），用測試帳號即可進入、輸入想法並真正創造。

靈感參考 [atoms.dev](https://atoms.dev/)：登錄前後的樣式明顯不同、吸引力強。

---

## 快速開始

```bash
npm install
npm run dev      # 開發伺服器：http://localhost:5173/kuby/
npm run build    # 型別檢查 + 建置到 dist/
npm run preview  # 預覽建置結果
npm run lint     # oxlint
```

> 部署時 `vite.config.ts` 的 `base` 設為 `/kuby/`；若要部署到根路徑，把它改成 `'/'`。

### 測試帳號

任何 `@kuby.dev` 的信箱、4 碼以上密碼即可進入，例如：

- 帳號：`demo@kuby.dev`
- 密碼：`kuby1234`

（也可用你在 Open WebUI 端建立的帳號，例如 `kuby@demo.com`。）

---

## 核心功能

### 1. 依想法產出對應產品（不只是預約頁）

`src/intent.ts` 把輸入的想法分類成 7 種產品類型：

| 類型 | 範例關鍵字 |
| --- | --- |
| SaaS 落地頁 | 訂閱、計費、後台、工具、平台、app、CRM |
| 電商 | 購物車、商店、咖啡、花店、烘焙、品牌 |
| 預約 / 排程 | 約課、家教、健身、診所、餐廳、排班 |
| 個人 / 品牌作品集 | 作品集、resume、設計師、攝影師、官網 |
| 小遊戲 | 射擊、競速、解謎、卡牌、snake、2048 |
| 簡報 | pitch、報告、presentation、商業企劃 |
| 品牌網站（預設） | 其他 |

分類後會問對應的 question cards，再交由 AI 產生對應的產物。

### 2. 多 agent 依難度協作（不是每次都全部上場）

`src/ai.ts` 的 `assessDifficulty()` 依想法難度決定調用哪些角色，節省時間：

- **簡單**（遊戲 / 簡報 / 一般）：領航員 1 位
- **中等**（SaaS / 電商 / 預約 / 作品集）：領航員 + 產品官（或架構師）
- **複雜**（SaaS / 電商 / 預約）：領航員 + 產品官 + 架構師

角色名稱（原創，非複製 atoms）：

- **Nova**（領航員）— 拆解想法、定方向
- **Yuki**（產品官）— 功能、流程、內容
- **Riko**（架構師）— 技術結構、實作規劃
- 其餘專家：Kai / Mira / Sena / Rio

工程師角色產出**可執行 HTML**，並經 `src/publish.ts` 發佈成外部連結。

### 3. 健壯的 AI 執行（等 vs 降級）

- 每個 agent 有 50 秒逾時；**若 LLM 還在跑就繼續等，只有真正中斷 / 逾時 / 網路失敗才降級**。
- 移除 `max_tokens` 限制（小模型會回 400）。
- 動態 model：`chatOnce` 在收到 "Model not found" 時自動用 `listModels()` 換一個可用 model 重試（因為使用者會在 Open WebUI 端切換 model）。
- 完全不可用時，回退到本地範本產生器，**保證永遠有產物**。
- UI 上以徽章顯示「AI 實作」或「內建範本」。

### 4. 發佈成外部連結

`src/publish.ts` 把產生的 HTML 存到 Supabase 的**公開 bucket `artifacts`**，回傳可直接分享的連結：

```
https://<你的-project>.supabase.co/storage/v1/object/public/artifacts/<id>/<uuid>.html
```

- 需要 `VITE_SUPABASE_SERVICE_KEY` 才能自動建 bucket 並上傳；沒有則回退到「本地預覽 + 下載 HTML」。

> 注意：Supabase 公開 Storage 對 `.html` 一律回傳 `content-type: text/plain` + `nosniff`，瀏覽器**不會執行**它。因此 demo 階段「發佈」主要走**內嵌預覽 + 下載 HTML**；若要外部可執行，請改部署到靜態主機（見下方部署）。

---

## 環境變數

複製 `.env.example` 為 `.env.local`（已被 gitignore）再填值：

```bash
cp .env.example .env.local
```

| 變數 | 說明 | 是否敏感 |
| --- | --- | --- |
| `VITE_AI_BASE_URL` | OpenAI 相容 API。**預設免 key 的 `https://text.pollinations.ai`**（外網即可用）；要接自己的 Open WebUI 改 `http://localhost:3000` | 否 |
| `VITE_AI_API_KEY` | 該 API 的 key。**pollinations 免 key，留空即可**；Open WebUI 才需要 `sk-...` | 是（放 .env.local） |
| `VITE_AI_MODEL` | 預設 model。pollinations 用 `openai`；Open WebUI 用 `qwen3.5:4b` 等 | 否 |
| `VITE_SUPABASE_URL` | Supabase project URL | 否（在 .env） |
| `VITE_SUPABASE_ANON_KEY` | Supabase 公開 key | 否（在 .env） |
| `VITE_SUPABASE_SERVICE_KEY` | 用於建 bucket / 上傳 | 是（放 .env.local） |

改完 `.env.local` 要**重新啟動** `npm run dev` 才會讀到新值。

### 免 key 的公共 LLM（pollinations，預設）

- `https://text.pollinations.ai` 是 **OpenAI 相容、免 key、免地區限制、CORS 開放** 的公共端點，外網訪客在瀏覽器端即可直接呼叫。
- 前端偵測到 baseUrl 是 pollinations 時會自動走 `/openai/chat/completions` 且**不帶 Authorization 頭**（見 `src/ai.ts` 的 `isKeyless()` / `authHeaders()`）。
- 預設 model 為 `openai`（pollinations 內部對應一個大模型）；`chatOnce` 遇到 "Model not found" 會自動 `listModels()` 換一個可用 model 重試。

### 改回自己的 Open WebUI（選配）

把 `.env.local` 改回：

```
VITE_AI_BASE_URL=http://localhost:3000
VITE_AI_API_KEY=你的key
VITE_AI_MODEL=qwen3.5:4b
```

- 前端只能打到 `POST /api/v1/chat/completions`；Open WebUI 的反向代理**只轉發這個端點**（`/api/v1/message` 會回 405）。
- 需要 CORS 允許 `http://localhost:5173`（帶 credentials）。
- model 可動態切換；`qwen3.5:4b` 較快，`qwen3.8:27b` 有 reasoning 較慢。

---

## 專案結構

```
src/
  main.tsx            入口
  App.tsx             路由 / 狀態機（登錄前 → 登錄後）
  theme.ts            主題、顏色
  data.ts             角色、專家、範本、探索、自動化 seed
  intent.ts           想法 → 產品類型分類
  ai.ts               AI 層：規劃 / 產碼 / 難度 / 降級 / model 自動重試
  artifacts.ts        本地範本產生器（fallback）
  publish.ts          發佈到 Supabase 公開 bucket + 下載
  auth.tsx            測試帳號登入（@kuby.dev）
  db.ts               Supabase CRUD（projects / conversations / messages / artifacts）
  thumbnail.tsx       CSS 縮圖（無外部圖片）
  pages/
    Marketing.tsx     登錄前：行銷首頁（可點 nav + 縮圖卡 + 案例/提示詞/資源）
    Login.tsx         登入
    Workspace.tsx     登錄後：探索 / 專案 / 自動化 / 建立（4 個獨立畫面）
    Creating.tsx      建立流程：規劃 → 產碼 → 發佈 + 外部連結
```

---

## 技術棧

- **React 19 + Vite 8 + TypeScript 7**
- **Tailwind CSS 4**
- **Supabase**（Postgres + Storage）
- **Open WebUI / OpenAI 相容 API**（多 agent）
- 縮圖用純 CSS 瀏覽器外框繪製，無外部圖片依賴。

---

## 部署（GitHub Pages + 免 key LLM）

App 本身已部署到 **GitHub Pages**：

```
https://kubylin.github.io/kubydemo/
```

- 每次 `push` 到 `main` 會觸發 `.github/workflows/deploy.yml`：`npm ci` → `npm run build -- --base=./` → 部署 `dist/` 到 Pages。
- 建置時 CI 注入免 key 的 LLM 設定（`VITE_AI_BASE_URL=https://text.pollinations.ai`、`VITE_AI_API_KEY=''`、`VITE_AI_MODEL=openai`），所以**外網訪客打開就能用 AI，不需任何 key、不需暴露任何本機服務**。
- 敏感值（如 Open WebUI 的 `sk-`、Supabase service key）**絕不進 repo**；pollinations 免 key，Supabase URL/anon key 為公開值。
- 建置用 `--base=./`（相對路徑），不依賴 base 配置，最穩。

### 想換自己的 LLM（選配）

修改 `.github/workflows/deploy.yml` 的 `VITE_AI_BASE_URL` / `VITE_AI_MODEL` 後重跑即可；**切勿把 `sk-` 寫進 repo**，改用 GitHub Actions Secrets。

---

## 授權

Demo 專案。
