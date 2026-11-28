# Where Is My Day? — 未來計畫

> 這份文件只放**還沒定案**的提案。提案定案後，從這裡移除，並把設計寫進 [spec.md](spec.md)；過程和完成的步驟記在 [CHANGELOG.md](CHANGELOG.md)。

## Phase 0 — 專案初始化

工具、手機測試方式與部署（GitHub Pages）已定案，寫在 [spec.md](spec.md)。

- [ ] App icon：目前暫定為奶茶色底 + `good` 圓臉（設計在 [spec.md](spec.md) 的「PWA」），可再換

## 功能清單

第一批（A1–A4、B1–B3、C1–C2、D1、E1）已定案並實作完成，設計在 [spec.md](spec.md)。打勾代表屬於第一批。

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
- [x] **C3 備份提醒**：設計在 [spec.md](spec.md)（時間軸提醒條、設定頁警告與上次備份時間）
- [ ] **C4 雲端同步**：Supabase / Firebase / 自架，或同步到 Google Drive；與「只存本機」有取捨
- [ ] **C5 清除全部資料**：二次確認
- [ ] **C6 備份到 Google Drive**（方向已定，等 OAuth 用戶端 ID）：
  - 設定頁 `Back up to Google Drive`：Google 登入並允許後，把和 `Download backup` 相同的 `.zip` 上傳到使用者雲端硬碟的「Where Is My Day backups」資料夾，並記錄備份時間。
  - `Restore from Google Drive`：列出該資料夾的備份，選一個還原（規則同 `Restore from file`）。
  - 權限只用 `drive.file`（只看得到 app 自己建立的檔案）；用 Google Identity Services 在瀏覽器取得 token，不需要伺服器。
  - 只保留最新 10 份，較舊的自動刪除。
  - 不在背景自動備份（瀏覽器版每次都要使用者按按鈕）。
  - 前置作業：使用者在 Google Cloud Console 建立專案與 OAuth 用戶端 ID（網頁應用程式，允許來源 `https://kaiweiyan.github.io` 與 `http://localhost:5173`）。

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
