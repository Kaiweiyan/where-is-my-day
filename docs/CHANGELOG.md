# Changelog

這份文件記錄每次版本更新的修改內容。

- 格式參考 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.1.0/)
- 版本號格式 `X.Y.Z`，對應 `package.json` 的 `version`：
  - `X` 正式版（`0` 代表還沒正式發布）
  - `Y` 大改動
  - `Z` 小改動
- 每個版本在 git 打上 `vX.Y.Z` tag
- 分類：`Added` 新增、`Changed` 變更、`Fixed` 修正、`Removed` 移除

## [Unreleased]

### Added

- 月曆在觸控螢幕上可左右滑動切換月份
- 照片支援 HEIC / HEIF（iPhone 照片），在不支援的瀏覽器上自動轉成 JPEG；選檔視窗會顯示 `.heic` / `.heif` 檔
- 設定頁依瀏覽器顯示安裝方式（iPhone、Mac Safari、Android、電腦），Safari 未安裝時警告 7 天清除資料
- 支援 iPhone / iPad：備份改用分享選單存到「檔案」

### Changed

- 每天最多一篇日記：今天寫過時 + 直接打開那篇編輯；日期改到已有日記的日子會提示並不能儲存；月曆點有日記的日子直接打開；垃圾桶還原到已有日記的日子會被擋下（還原備份不受限制）
- 照片解碼在 `createImageBitmap` 失敗時改用 `<img>`，避免舊版 Safari 讀不到照片
- 從日記、編輯頁或其他分頁回到首頁時，停在原本捲動到的位置
- 編輯頁選中的心情不再襯長方形底色，只保留外框、放大與粗體標籤

## [0.2.0] - 2026-11-29

第一個上線版本：日記、心情、照片、月曆、主題、PWA、備份（檔案與 Google Drive）、垃圾桶、標籤、搜尋與篩選。

### Added

- 建立 Vite + React + TypeScript 專案，設定 ESLint、Prettier、Vitest
- 資料層（Dexie / IndexedDB）：新增、編輯、刪除日記，刪除時連同照片；依日期與建立時間排序、依月份分組
- 時間軸：依月份分組的日記卡片、空狀態、新增按鈕
- 編輯頁：日期、標題、內文；全部空白時提示 `Write something first`；標題按 Enter 跳到內文（輸入法選字時不跳）；草稿自動存在 `localStorage`；有變更時關閉要確認
- 檢視頁：完整日期、標題、內文；刪除前確認
- 啟動時申請持久化儲存（`navigator.storage.persist()`）
- 心情：五種自製圓臉（rad / good / meh / bad / awful），編輯頁選擇、時間軸與檢視頁顯示，草稿保留心情
- 月曆：月份切換與 `Today`、每格最多 3 個心情圓臉加 `+N`、點日期列出當天日記或直接新增
- 導覽：手機為底部導覽列、寬螢幕（≥ 900px）為左側欄
- 照片：每篇最多 4 張，加入時壓縮並依 EXIF 轉正；時間軸縮圖、檢視頁兩欄顯示、全螢幕左右切換
- 設定頁：主題、匯出 / 匯入備份、空間用量、安裝 app、版本號
- 匯出 / 匯入：`.zip`（`entries.json` + 照片檔），匯入採合併，較新的才覆蓋，格式錯誤整個不匯入
- 四套主題（Milk Tea、Kraft、Linen、Dark Roast）與跟隨系統，畫面出現前就套用
- PWA：manifest、暫定 icon、Service Worker 離線快取（含 Google Fonts）
- 自動化測試 53 項（資料層、匯出匯入、各畫面）
- 本機手機版預覽頁 `phone.html`（開發用，手機外框 + 三種尺寸）
- 部署到 GitHub Pages：`https://kaiweiyan.github.io/where-is-my-day/`，push 到 `main` 時自動跑 lint、測試、build 後發布
- 備份提醒：設定頁警告框與上次備份時間；超過 7 天沒備份時時間軸出現提醒條（`Back up now` / `Later`）
- 垃圾桶：刪除的日記保留 30 天，可還原、永久刪除或清空（從設定頁進入）
- 標籤：編輯頁新增與建議，卡片與日記頁顯示，納入備份
- 搜尋與篩選：時間軸右上角進入，依關鍵字、心情（含沒選心情）與標籤
- 備份格式版本處理：讀到較新格式時提示更新 app；格式改版後提醒重新備份；保留格式 1 範例備份做相容測試
- Google Drive 備份與還原：上傳到使用者雲端硬碟的「Where Is My Day backups」資料夾，只留最新 10 份；可列出備份並選一份還原（只用 `drive.file` 權限）

- 建立專案文件：`spec.md`、`plan.md`、`CHANGELOG.md`、`git-style.md`
- 新增 `CLAUDE.md`，要求每次實作前先讀 `spec.md` 與 `git-style.md`
- 新增四套主題的風格預覽 `design/style-previews.html` 與截圖
- 第一批設計寫入 `spec.md`：資料模型、時間軸、編輯頁、月曆、檢視頁、設定、匯出匯入、主題、心情

### Changed

- 形式定為 PWA，資料只存本機，裝置之間用匯出 / 匯入搬資料
- 介面語言從「中英文」改為只做英文
- 視覺風格從「選一種」改為四套主題都保留，由使用者切換
- 心情從 emoji 改為自製彩色圓臉（rad / good / meh / bad / awful），整個介面不用 emoji
- 日記文字分成標題與內文，兩者都選填，但一篇至少要有一項內容
- 原本根目錄的 `plan.md` 拆成 `docs/spec.md`（已定案）與 `docs/plan.md`（未定案）
- 建立 git repo，連結 GitHub remote
- `rad` 心情的嘴巴拿掉牙齒 / 舌頭線條，只留整塊張嘴
- 中文字體從霞鶩文楷 TC、Noto Serif TC 統一改為思源黑體（Noto Sans TC）
- 設定頁按鈕改名：`Export` → `Download backup`、`Import` → `Restore from file`
- 時間軸與檢視頁的照片從小縮圖 / 兩欄改為佔滿卡片寬度的圓角拼貼（1–4 張各有版面）
- 時間軸的日記卡片內文改為完整顯示，不再只顯示前 2 行
- 編輯頁的心情選擇改成「How was your day?」大區塊；時間軸沒選心情的日記在右上角顯示虛線提示圓
- Google Drive 備份保留份數從 10 份改為 5 份
- 刪除日記改為確認後移到垃圾桶，不再直接永久刪除
- 時間軸卡片的日期（30px）、星期、標題（20px）與心情圓臉（36px）放大
- 備份與還原的回饋改成畫面中央的視窗：進度條（上傳 / 下載百分比）、打勾成功畫面與摘要、失敗原因與重試；還原 Drive 備份前先確認
- 月曆格子改成心情大圓在上、日號縮小放下面；沒寫的日子是中空虛線圓加 `+`；多篇時顯示篇數，取代原本的最多 3 個小圓臉加 `+N`

### Fixed

- 存檔後馬上再開新增頁時，表單沿用上一次的「儲存中」狀態而無法儲存
- 月曆測試在速度快的機器（GitHub Actions）上因多篇日記建立時間相同而失敗
- Google Drive 舊備份清理失敗時，整次備份被當成失敗
- app 更新後，更新前開著的視窗還原 / 匯出備份會失敗，還原時誤報「不是備份檔」

