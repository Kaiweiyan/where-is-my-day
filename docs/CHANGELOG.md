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

專案規劃階段：建立文件與規則，完成第一批功能設計，還沒有程式碼。

### Added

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
