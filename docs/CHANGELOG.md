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

建立文件與規則、完成第一批功能設計，並實作第一步（寫日記、時間軸、檢視頁）。

### Added

- 建立 Vite + React + TypeScript 專案，設定 ESLint、Prettier、Vitest
- 資料層（Dexie / IndexedDB）：新增、編輯、刪除日記，刪除時連同照片；依日期與建立時間排序、依月份分組
- 時間軸：依月份分組的日記卡片、空狀態、新增按鈕
- 編輯頁：日期、標題、內文；全部空白時提示 `Write something first`；標題按 Enter 跳到內文（輸入法選字時不跳）；草稿自動存在 `localStorage`；有變更時關閉要確認
- 檢視頁：完整日期、標題、內文；刪除前確認
- 啟動時申請持久化儲存（`navigator.storage.persist()`）
- 資料層與畫面的自動化測試（25 項）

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
