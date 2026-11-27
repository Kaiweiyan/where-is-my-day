# Where Is My Day? — 未來計畫

> 這份文件只放**還沒定案**的提案。提案定案後，從這裡移除，並把設計寫進 [spec.md](spec.md)；過程和完成的步驟記在 [CHANGELOG.md](CHANGELOG.md)。

## Phase 0 — 專案初始化

- [ ] 用 Vite 建立 React + TypeScript 專案骨架、`.gitignore`
- [ ] 確認 Node 版本（目前 WSL 為 v22）與套件管理工具（預設 npm）
- [ ] 基本的 lint / format 設定（ESLint + Prettier）
- [ ] 測試工具（預設 Vitest，資料層用 `fake-indexeddb` 測）
- [ ] 在手機上測試的方式：`vite --host` 走區網，或部署預覽版
- [ ] 決定部署位置：GitHub Pages 或 Cloudflare Pages（Android 安裝 PWA 需要 HTTPS）
- [ ] App icon

## 功能清單

第一批（A1–A4、B1–B3、C1–C2、D1、E1）已定案，設計在 [spec.md](spec.md)。

### A. 寫日記

- [x] **A1 新增 / 編輯 / 刪除日記**
- [x] **A2 標題 + 內文**
- [x] **A3 心情**：五種圓臉
- [x] **A4 照片**：每篇最多 4 張
- [ ] **A5 Markdown**：粗體、清單等格式
- [ ] **A6 標籤**：跨日期標記，例如 #travel
- [ ] **A7 日記模板**：例如「今天感謝的三件事」
- [ ] **A8 刪除後復原**：Snackbar 復原或垃圾桶

### B. 瀏覽

- [x] **B1 時間軸**
- [x] **B2 月曆**
- [x] **B3 檢視頁**：照片全螢幕瀏覽
- [ ] **B4 搜尋**：用標題、內文搜尋
- [ ] **B5 篩選**：依心情、標籤
- [ ] **B6 「那年今日」**：顯示過去同一天寫的日記

### C. 資料

- [x] **C1 匯出 zip**
- [x] **C2 匯入 zip**
- [ ] **C3 備份提醒**：太久沒匯出時提醒
- [ ] **C4 雲端同步**：Supabase / Firebase / 自架，或同步到 Google Drive；與「只存本機」有取捨
- [ ] **C5 清除全部資料**：二次確認

### D. 介面

- [x] **D1 四套主題**
- [ ] **D2 中文介面**
- [ ] **D3 字體大小設定**

### E. 平台

- [x] **E1 PWA 安裝與離線**
- [ ] **E2 上架 Play 商店**：用 TWA 或 Capacitor 包成 APK
- [ ] **E3 每日提醒通知**

### F. 統計

- [ ] **F1 心情趨勢圖**：按週 / 月
- [ ] **F2 連續寫作天數**

### G. 安全

- [ ] **G1 App 鎖**：PIN
- [ ] **G2 內容加密**：IndexedDB 內的資料加密
