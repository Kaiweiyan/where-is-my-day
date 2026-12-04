# Where Is My Day? — Spec

> **每次實作前請先閱讀這份檔案。**

## 專案規則

1. 所有檔案要更動前，必須先達成明確的共識。
2. 必須先在這份檔案完成說明，才可開始對應撰寫程式碼。
3. 每次實作前先 `git pull` 確認更新後再開始。
4. 這份檔案只寫現在的設計。過程和已完成的步驟放 `docs/CHANGELOG.md`；還沒定案的提案放 `docs/plan.md`。
5. 所有檔名與資料夾名稱一律使用英文。
6. 改設計時，要搜尋整份檔案裡提到同一件事的地方，一起改掉或刪掉，不可以只在新位置加一段。
7. 功能做完並試過之後，回頭清理這份檔案：刪掉實作順序和「尚未實作」的狀態，更新「先不做的」清單。
8. Commit 訊息一律依照 `docs/git-style.md` 的格式。
9. 每次 push 上線都是一個新版本，push 前一定要：
   - 更新 `package.json` 的 `version`（格式 `X.Y.Z`）：加入新功能 → `Y` 加 1、`Z` 歸 0；其他（既有功能的優化、畫面調整、修正）→ `Z` 加 1。`X` 維持 `0`，等正式發布再改。
   - `docs/CHANGELOG.md` 以版本號當標題：`## [X.Y.Z] - YYYY-MM-DD`（上線當天的日期），不留 `[Unreleased]`。開始改動時就在最上面開好下一版的區塊。
   - 在 git 打上 `vX.Y.Z` tag，和 commit 一起 push。

---

## 目前設計

### 產品定位

- 簡單、離線可用的個人日記 app，在 Android、iPhone / iPad、Windows、Mac 上使用。
- 形式為 PWA（可安裝的網頁 app）：一份程式碼，可安裝到 PC 桌面與 Android 主畫面，離線可開。
- 資料只存在各自的裝置上，不做帳號、不連雲端、不自動同步；裝置之間用匯出 / 匯入搬資料。
- 介面有英文和繁體中文兩種（見「介面語言」）。日記內容可以寫任何語言。
- 整個介面不使用 emoji。

### 技術選型

| 項目 | 選擇 |
|---|---|
| 建置 | Vite |
| 語言 / 框架 | TypeScript + React |
| PWA | `vite-plugin-pwa`（Workbox）產生 Service Worker 與 manifest |
| 本機資料庫 | IndexedDB，透過 Dexie.js 操作（日記與照片 Blob） |
| 設定值 | `localStorage`（主題，只影響這台裝置的外觀，不匯出） |
| 介面字串 | 集中在 `src/strings.ts`，不裝 i18n 套件 |
| 日期格式 | `Intl.DateTimeFormat('en-US')`，例如 `Fri, Nov 27` |
| 圖示 | `lucide-react` 線條圖示；心情用自製 SVG |
| 照片處理 | 前端 Canvas 壓縮 |
| 匯出格式 | `.zip`（JSZip） |
| 路由 | React Router，用 hash 路由（`#/...`），靜態託管不需要額外設定 |
| UUID | 用 `crypto.getRandomValues` 自己產生 v4 UUID（`crypto.randomUUID` 只在 HTTPS / localhost 可用，手機走區網 http 測試時會沒有） |
| 套件管理 | npm（Node 22） |
| Lint / Format | ESLint + Prettier |
| 測試 | Vitest + Testing Library（jsdom）+ `fake-indexeddb` |
| 手機測試 | 電腦上用 `phone.html` 看手機版面（見「本機手機預覽」）；實機用 USB 線 + 電腦 Chrome 的 `chrome://inspect` 連接埠轉送，手機開 `http://localhost:5173`（WSL 預設 NAT 網路，手機無法直接連區網 IP） |

### 資料模型

**Entry（日記）**

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` | string | UUID |
| `date` | string | `YYYY-MM-DD`，日記歸屬的日期，可補寫過去的日子；**每天最多一篇**（垃圾桶裡的不算；還原備份是唯一例外，見「匯出 / 匯入」） |
| `title` | string | 標題，選填，單行，最多 80 字，儲存時去掉前後空白；沒填時存空字串 |
| `content` | string | 內文，純文字，選填 |
| `mood` | `Mood?` | 選填，見「心情」 |
| `photoIds` | string[] | 對應 `Photo.id`，依顯示順序，最多 4 個 |
| `tags` | string[] | 標籤，見「標籤」；舊資料沒有這欄時當作空陣列 |
| `deletedAt` | number? | 移到垃圾桶的時間（epoch 毫秒）；沒有代表沒被刪，見「垃圾桶」 |
| `createdAt` / `updatedAt` | number | 建立、修改時間（epoch 毫秒） |

**Photo（照片）**

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` | string | UUID |
| `entryId` | string | 所屬日記 |
| `blob` | Blob | 壓縮後的圖：長邊最多 1600px，JPEG，品質 0.8 |
| `thumb` | Blob | 縮圖：長邊 300px，編輯頁的小方格用 |
| `width` / `height` | number | 壓縮後的尺寸 |
| `createdAt` | number | 建立時間（epoch 毫秒） |

**Mood（心情）**：`'rad' | 'good' | 'meh' | 'bad' | 'awful'`

### 畫面

**版面**

- 內容欄置中，最大寬度 640px。
- 導覽：Journal / Calendar / Stats / Settings 四項，只出現在這四個頁面（編輯頁、檢視頁不顯示）。
  - 寬度 < 900px：固定在底部的導覽列（圖示 + 文字）。
  - 寬度 ≥ 900px：左側欄，上方是 app 名稱，下面是四個導覽項目。
- 四個分頁載入後一直保留，沒在看的藏起來；換頁（點導覽列或滑動）只是切換顯示哪一頁，不重新載入，不會閃一下。
  - 進到分頁區時先載入正在看的那頁，畫面出來後馬上載入其他三頁（瀏覽器空閒時，最晚 0.5 秒）。
  - 換頁時只重畫離開的那頁和要去的那頁。
  - 沒在看的分頁維持預設狀態（月曆、統計是本月），和直接點導覽列進去時一樣。
  - 從檢視頁、編輯頁、搜尋頁等回到分頁時，四頁一起重新載入。
- 分頁左右滑動（只限觸控）：在這四頁上左右滑動可以換到相鄰的分頁，往左滑到右邊那頁（Journal → Calendar → Stats → Settings），往右滑回左邊那頁。
  - 畫面跟著手指移動：滑到一半時，看得到目前這頁和隔壁那頁各一部分（隔壁頁就是已經載入好的那一頁）。隔壁頁從頂端開始顯示；隔壁是 Journal 時停在它記住的捲動位置（見「時間軸」），換過去後不會跳動。
  - 方向判斷、放開後換頁或彈回的規則、動畫時間和減少動態效果的處理，都和月曆換月相同（見「月曆」）。
  - Journal 往右滑、Settings 往左滑時沒有下一頁：畫面只跟著手指移動三分之一的距離，放開後彈回，不會繞到另一端。
  - 不接手的觸控：月曆格子上（那裡是換月份）、從螢幕左右邊緣 20px 內開始的（留給 iPhone Safari 的返回手勢）、輸入框裡、彈出視窗裡。
  - 底部導覽列在換頁完成後才換亮的那一格；換頁不增加瀏覽紀錄（和點導覽列一樣）。

**路由**

| 路徑 | 畫面 |
|---|---|
| `#/` | 時間軸 |
| `#/new` | 新增（可帶 `?date=YYYY-MM-DD` 預設日期） |
| `#/entry/:id` | 檢視頁 |
| `#/entry/:id/edit` | 編輯頁 |
| `#/calendar` | 月曆（可帶 `?month=YYYY-MM&day=YYYY-MM-DD`，記住看的月份和選的日子，返回時不會跑掉） |
| `#/stats` | 統計（可帶 `?month=YYYY-MM` 或 `?year=YYYY`，記住看的期間） |
| `#/settings` | 設定 |
| `#/search` | 搜尋與篩選（條件放在 `?q=&mood=&tag=`，`mood` / `tag` 可重複） |
| `#/trash` | 垃圾桶 |

找不到的日記（包括在垃圾桶裡的）顯示 `This entry doesn't exist` 和回時間軸的按鈕。

**時間軸（Journal）**

- 頂部標題 `Where Is My Day?`，右側放大鏡圖示按鈕進入搜尋。
- 日記依月份分組，組標題如 `November 2026`。依 `date` 由新到舊；同一天的依 `createdAt` 由新到舊。
- 每張卡片顯示：日號（30px，強調色）+ 星期（16px，如 `27 Fri`）、心情圖示、標題（沒有標題就不顯示這一行）、內文（完整顯示、保留換行，不截斷；14px，和檢視頁、編輯頁相同，見「編輯頁」）、標籤（`#travel` 小標籤，沒有就不顯示）、照片拼貼。
- 標題 20px 粗體。心情圖示 36px，放在日期列右側；沒選心情的日記在同一位置顯示虛線圓 + 加表情圖示（提醒可以補選心情）。照片用「照片拼貼」顯示。
- 右下角 FAB（+）新增今天的日記；今天已經寫過時，直接打開今天那篇的編輯頁。
- 點卡片進入檢視頁。
- 捲動位置：離開時間軸（看日記、編輯、新增、切到其他分頁）再回來時，停在原本看到的地方，不回到頂端。
  - 以畫面最上方那張卡片為錨點記住位置（不是單純的像素高度），所以那篇或上面的日記改了長度、照片晚一點載入，看到的仍是同一篇。
  - 照片載入造成高度變化時持續對準，直到使用者自己開始捲動（最多 2 秒）。
  - 錨點那篇已經刪除時，退回原本的捲動高度。
  - 只記在記憶體裡；重新開啟 app 時從頂端開始。
- 沒有任何日記時顯示空狀態：`Start your first entry`、`Tap + to write about today.`
- 備份提醒條（在標題下方、日記列表上方），條件全部成立才出現：至少有一篇日記；從沒備份過、上次備份超過 7 天、或上次備份用的格式版本比現在舊；沒有被延後。
  - 文字：標題 `Back up your diary`；從沒備份過時 `It's stored only in this browser. Download a backup to keep it safe.`，格式版本舊時 `The app has been updated. Back up again.`，否則 `Your last backup was N days ago.`
  - `Back up now`：直接下載備份檔（和設定頁的 `Download backup` 相同），完成後提醒條消失，並顯示同樣的成功視窗。
  - `Later`：24 小時內不再出現。

**照片拼貼**（時間軸卡片與檢視頁共用）

- 佔滿卡片內容區的寬度，四周留卡片內距（不切齊卡片邊緣），整塊圓角 14px（C Linen 主題 4px），照片之間間隔 4px。
- 用壓縮後的大圖（`blob`），不用縮圖。
- 版面依張數：
  - 1 張：整張寬，比例照原圖，但限制在 4:5（直式）到 16:9（橫式）之間，超出的部分置中裁切。
  - 2 張：左右各半，整體比例 3:2。
  - 3 張：左邊一張大的（佔 2/3 寬、全高），右邊上下兩張，整體比例 3:2。
  - 4 張：2 × 2，整體比例 4:3。
- 檢視頁的每一張可以點開全螢幕瀏覽；時間軸上點任何地方都是進入檢視頁。

**編輯頁**

- 由上到下：日期（預設今天，可改）→ 心情選擇列 → 標題（單行）→ 內文（多行，隨內容自動長高）→ 標籤 → 照片。
- 內文的字大小（14px）和寬度跟時間軸卡片、檢視頁的內文完全相同，在編輯頁排好的換行，在這三個畫面上的每一行都一樣。內文框不留左右內距。（iPhone 點進小於 16px 的輸入框會自動放大畫面，處理方式見「PWA」。）
- 只有標籤、沒有標題 / 內文 / 心情 / 照片時，不能儲存。
- 標題和內文都是選填。但一篇日記至少要有標題、內文、心情、照片其中一項；全部空白就按儲存時，在標題框下方提示 `Write something first`，不儲存。
- 在標題按 Enter 跳到內文，不換行。
- 每天一篇：
  - 打開 `#/new` 時，那天（`?date=` 或今天）已經有日記，就直接換成那篇的編輯頁。
  - 編輯時把日期改成已經有別篇日記的日子，日期下方立刻提示 `There's already an entry on Fri, Nov 27.` 與 `Open it` 連結（打開那篇），這時不能儲存。
- 心情選擇區：日期下方一塊淡強調色底的區塊，標題 `How was your day?`，五個 52px 圓臉 + 標籤。點一下選取，再點一次取消。
  - 選中的圓臉放大、加外框，標籤加粗；其他四個變淡。選中的那格不加底色。
- 照片：`<input type="file" accept="image/*,.heic,.heif" multiple>`（不加 `capture`，Android 才會讓使用者選相簿或相機；明列 `.heic` / `.heif`，Windows 的選檔視窗才會顯示這些檔案）。每篇最多 4 張；滿 4 張時隱藏「加照片」按鈕。一次選超過剩下的張數時，只加入前面幾張並提示 `Only 4 photos per entry`。
  - 照片以 4 格正方形縮圖顯示，每張右上角有移除（X）按鈕。
  - 加入時就壓縮成 `blob` 與 `thumb`（規格見資料模型），依 EXIF 轉正。優先用 `createImageBitmap`，瀏覽器不支援或失敗時改用 `<img>` 解碼。
  - 支援格式：瀏覽器能顯示的都可以（JPEG、PNG、WebP、GIF 取第一格、AVIF、BMP 等）；不論原本格式，存的都是 JPEG。
  - HEIC / HEIF（iPhone 照片）：瀏覽器自己能解（Safari）就直接用；不能時（Chrome、Edge、Firefox）用 `heic-to`（內含 libheif，LGPL-3.0）先轉成 JPEG 再處理。
    - `heic-to` 約 3 MB，只在第一次遇到 HEIC 時才下載，之後快取起來可離線使用；它是獨立的檔案（以 `?url` 匯入，檔名只跟內容有關，不會每次部署都改名），不放進主程式，也不放進安裝時的預先快取。
    - 處理照片時「加照片」方格顯示 `Processing…`。
    - 第一次遇到 HEIC 但沒有網路時，提示 `HEIC photos need an internet connection the first time.`
  - 新加入或移除的照片在儲存時才寫進資料庫；放棄變更時不留下任何照片。
- 草稿包含日期、心情、標題、內文、標籤，不包含照片（照片太大不放 `localStorage`）。
- 頂部列：左側關閉（X）、標題 `New entry` / `Edit entry`、右側 `Save`。
- 自動儲存草稿：輸入時把目前內容存到 `localStorage`（新增用 `draft:new`，編輯用 `draft:<id>`）。重新打開同一個新增 / 編輯頁時自動帶回草稿。儲存或放棄後清掉草稿。
- 離開編輯頁時自動儲存，不用先按 `Save`。離開包括按關閉（X）、瀏覽器或手機的返回鍵、點日期衝突提示的 `Open it`：
  - 沒有變更：直接離開。
  - 新增的日記全部空白（沒有標題、內文、心情、照片）：不存，清掉草稿後離開。
  - 可以儲存：存好再離開，和按 `Save` 一樣。
  - 不能儲存時留在編輯頁，跳出 `Can't save changes` 並說明原因，按鈕 `Discard`（放棄變更並離開）/ `Keep editing`。原因有兩種：
    - 日期改到已經有別篇日記的日子：`There's already an entry on Fri, Nov 27.`
    - 編輯中的日記被清成全部空白：`An entry needs a title, some text, a mood or a photo.`
  - 關掉分頁、重新整理、或 app 一打開就在編輯頁時按返回（直接關掉 app），這些攔不到：草稿仍留著，下次打開同一頁時帶回（照片的變更不會留下）。
- 儲存後：新增的回到時間軸；編輯的回到該篇檢視頁。

**月曆（Calendar）**

- 頂部：月份名稱（如 `November 2026`）、左右箭頭切換月份、`Today` 按鈕跳回本月。
- 觸控螢幕上，在月曆格子上左右滑動也能切換月份：往左滑到下個月、往右滑到上個月。
  - 格子跟著手指移動：滑到一半時，看得到這個月和上 / 下個月各一部分（星期列固定不動）。
  - 手指先移動 8px 後判斷方向：水平就由月曆接手，垂直就交給頁面捲動，這次觸控不再改判。
  - 放開時：拖過格子寬度的 25%，或快速甩動（至少 30px、速度超過每毫秒 0.4px），就滑到底並換月；否則彈回原本的月份。滑到底或彈回都約 0.22 秒。
  - 系統設定減少動態效果時，放開後直接換月或彈回，不做動畫。
  - 左右箭頭與 `Today` 直接換月，不做動畫。
- 7 欄格子，一週從星期日開始；星期列用三個字母的縮寫（`Sun` `Mon` `Tue` `Wed` `Thu` `Fri` `Sat`）；每個月固定顯示 6 列（不足的留空），換月和滑動時高度不會跳動。
- 每一格上面是一個大圓（約 32px），下面是小字日號：
  - 有寫日記、有心情：顯示當天最新一篇有選心情的日記的心情圓臉。
  - 有寫日記、都沒選心情：實心的淡強調色圓。
  - 還沒寫：中空的虛線圓，中間一個 `+`；未來的日子顏色再淡一點。
  - 當天有 2 篇以上時（只會因為還原備份發生），大圓右上角有小圓標顯示篇數（如 `2`）。
- 今天：日號用強調色粗體；如果還沒寫，中空圓也用強調色。
- 點有一篇日記的日期：直接進入那篇的檢視頁。
- 點有 2 篇以上的日期（只會因為還原備份發生）：選取那天，格子下方列出當天各篇（心情圓臉 + 標題；沒有標題的用內文第一行，兩者都沒有的顯示 `Untitled`），點一篇進入檢視頁。
- 點沒有日記的日期：直接進入新增，日期預設為那天。
- 垃圾桶裡的日記不算。

**檢視頁**

- 頂部列：左側返回、右側編輯與刪除圖示按鈕。
- 完整日期（如 `Friday, November 27, 2026`）、心情（圓臉 + 標籤）、標題、內文（保留換行）、標籤（點一下進搜尋頁並篩選該標籤）、照片拼貼。
- 全螢幕看照片：深色背景、照片完整顯示（不裁切）；左右箭頭、鍵盤左右鍵或左右滑動切換；顯示 `1 / 3`；右上角 X 或 Esc 關閉。
- 刪除：跳出確認 `Move this entry to Trash?`（`Delete` / `Cancel`），確認後移到垃圾桶，回到時間軸。

**統計（Stats）**

示意圖：`design/stats-month.png`、`design/stats-year.png`。

- 頂部標題 `Stats`。
- 四張小卡（2 × 2），算全部時間，下方右側小字 `All time`：
  - `Days written`：有日記的天數（同一天多篇算一天）。
  - `Current streak`：從今天往回連續有日記的天數，單位 `days`（1 天時寫 `day`）。今天還沒寫時從昨天開始算，過了今天才算斷掉。
  - `Longest streak`：最長的連續天數。
  - `Photos`：所有日記的照片總數。
  - 連續天數以日記的日期為準，事後補寫的也算；未來日期的日記不算進連續天數。
- 期間切換：左邊 `Month` / `Year` 兩段切換，右邊 `‹ November 2026 ›`（Year 時為 `‹ 2026 ›`）。預設本月；切到 Year 時看那個月所在的年，切回 Month 時，選的是今年就回本月，否則回那年 1 月。下面三張卡片跟著這個期間：
  - **Mood**：心情曲線。左邊由上到下是 rad 到 awful 五張小圓臉，對應 5 到 1 分。
    - Month：一天一點，點用該天心情的顏色；相鄰兩天都有心情才連線。下方標日期 `1` `8` `15` `22` `29`。
    - Year：每週平均一條強調色的線（從 1 月 1 日起每 7 天一段），沒有心情的週斷開。標題後加 `· weekly average`，下方標月份字母 `J F M A M J J A S O N D`。
    - 期間內沒有心情時顯示 `No moods yet`。
  - **Mood mix**：標題後加 `· N days`（期間內有日記的天數）。一條依五種心情比例上色的橫條，下面五張圓臉，各自的天數與百分比。有日記但沒選心情的天數另外一行小字：`2 days have no mood`（1 天時 `1 day has no mood`）。期間內沒有心情時只顯示 `No moods yet` 和那行小字。
  - **Top tags**：期間內用最多次的前 5 個標籤（同次數依字母排），每列 `#tag`、長度比例條、次數。點一列進搜尋頁並篩選該標籤。沒有標籤時顯示 `No tags yet`。
- **Year in pixels**：期間所在那一年，標題後加 `· 2026`。12 列（左邊月份字母）× 31 欄（上方標 `1` `10` `20` `31`），一格一天：有心情塗心情顏色；有日記沒心情塗淡色；沒寫的更淡；未來的日子只畫外框；月份沒有的日子不畫。下方小字 `Each square is a day, colored by mood.`
- 同一天有多篇（只會因為還原備份發生）時，那天的心情用最新一篇有選心情的，和月曆一樣。
- 垃圾桶裡的日記不算。
- 圖表用 SVG 自己畫，不裝圖表套件；顏色跟著主題的 CSS 變數，心情顏色固定。

**設定（Settings）**

由上到下分成幾區：

- **Theme**：Milk Tea / Kraft / Linen / Dark Roast / System 五選一，每個選項有小色塊預覽。選 System 時多一列 `Light theme`，從 A / B / C 選系統淺色時要用的主題。
- **Language**：`System` / `English` / `繁體中文` 三選一，見「介面語言」。
- **Backup**：
  - 最上方醒目的警告框（警告色底 + 圖示）：`Your diary is stored only in this browser. Clearing browser data or uninstalling the app deletes every entry. Back up regularly.`
  - 上次備份時間：`Last backup: today` / `yesterday` / `3 days ago`，從沒備份過時顯示 `Never backed up`。
  - `Download backup` 按鈕：下載 `where-is-my-day-YYYY-MM-DD.zip`（日記與照片都在這一個檔案裡），並記錄備份時間。
  - iPhone / iPad 上改用分享選單存檔（下載在主畫面 app 裡不可靠）：備份做好後視窗顯示 `Backup ready` 與 `Save to Files` 按鈕，按下開啟系統分享選單；使用者完成分享後才記錄備份時間並顯示成功，取消時可以再按一次。裝置不支援分享檔案時照常下載。
  - `Restore from file` 按鈕：選 `.zip` 檔匯入。
  - 所有備份 / 還原的結果都用「備份回饋視窗」顯示。
  - `Back up to Google Drive`、`Restore from Google Drive` 兩個按鈕，見「Google Drive 備份」。
  - 上次備份時間與提醒延後時間存在 `localStorage`（`lastBackupAt`、`backupReminderSnoozedUntil`）。清除瀏覽器資料時這兩個值也會一起清掉，之後會顯示 `Never backed up`。
- **Trash**：連到垃圾桶的按鈕 `Trash (N)`，N 是垃圾桶裡的篇數。
- **Storage**：顯示目前佔用空間（`navigator.storage.estimate()`，例如 `1.2 MB used`）。
- **App**：依目前的瀏覽器顯示安裝方式，最下面顯示版本號。
  - 已經是安裝好的 app（`display-mode: standalone`，或 iOS 的 `navigator.standalone`）：顯示 `Installed as an app.`
  - 瀏覽器提供安裝（`beforeinstallprompt`）：`Install app` 按鈕。
  - iPhone / iPad：`Tap the Share button, then Add to Home Screen.`
  - Mac 的 Safari：`In the menu bar, choose File → Add to Dock.`
  - Android 其他情況：`Open the browser menu (⋮) and choose Install app or Add to Home screen.`
  - 電腦其他情況：`Open the browser menu and choose Install. In Chrome: Cast, save, and share → Install page as app.`
  - Safari（iPhone / iPad / Mac）而且還沒安裝時，另外顯示警告框：`Safari deletes data from sites you haven't opened for 7 days. Install the app to keep your diary.`

### 匯出 / 匯入

- 匯出：`.zip` 內含（垃圾桶裡的日記和它們的照片不放進備份）：
  - `entries.json`：`{ app: "where-is-my-day", format: 1, appVersion, exportedAt, entries: Entry[], photos: PhotoMeta[] }`，`PhotoMeta` 為 Photo 去掉 `blob` / `thumb` 的欄位。
  - `photos/<id>.jpg`（壓縮後的圖）與 `photos/thumbs/<id>.jpg`（縮圖），照片為原檔，不轉 base64。
- 解壓縮程式（JSZip）和主程式打包在同一個檔案，不分開動態載入：每次部署檔名都會改變，更新前開著的舊視窗會找不到分開的檔案。
- `This file isn't a Where Is My Day backup.` 只用在檔案本身有問題時（不是 zip、格式不符、缺照片）；其他錯誤顯示 `Something went wrong. Try again.`
- 匯入（合併，不會刪掉這台裝置上的日記）：
  - 這台沒有的日記：新增（就算那天已經有別篇也照樣匯入，不讓備份裡的日記不見；這是「每天一篇」唯一的例外）。
  - 同 `id` 已存在：匯入的 `updatedAt` 較新才覆蓋（連同照片整組換掉），否則略過。
  - 單篇超過 4 張照片時保留前 4 張，結果訊息加上 `Some entries had more than 4 photos; kept the first 4.`
  - 缺少 `entries.json`、`app` 不符或格式錯誤時整個不匯入。
  - 匯入的日記在這台裝置的垃圾桶裡時，把它移出垃圾桶（備份較新就用備份內容，否則保留本機內容），算在新增。
- 備份格式版本（`format`，目前 `1`）：
  - 新版 app 永遠讀得到舊格式；改格式時要能把舊資料轉成新的，使用者不需要更新舊備份。
  - 只是多了選填欄位（例如 `tags`）時版本號不變；舊備份沒有 `tags` 視為空陣列。
  - 不相容的改動才把版本號加 1。
  - 讀到比自己新的版本：不匯入，顯示 `This backup was made by a newer version of the app. Update the app and try again.`，附 `Reload` 按鈕（先檢查更新再重新整理）。
  - 備份成功時另外記錄用的版本（`localStorage` 的 `lastBackupFormat`，沒有記錄當作 `1`），版本號提高後時間軸會提醒重新備份。
  - `src/data/__fixtures__/` 保留每個格式版本的範例備份，測試確認都還讀得到。

### 垃圾桶

- 刪除的日記移到垃圾桶（記錄 `deletedAt`，照片保留），不出現在時間軸、月曆、搜尋、標籤建議與備份裡。
- 垃圾桶裡超過 30 天的日記自動永久刪除（app 啟動時與打開垃圾桶時檢查）。
- 垃圾桶頁面：頂部返回、標題 `Trash`、右側 `Empty trash`；說明 `Entries are deleted permanently after 30 days.`
  - 依刪除時間新到舊列出：日記日期、標題（沒有標題用內文第一行，再沒有顯示 `Untitled`）、`Deleted today` / `yesterday` / `N days ago`。
  - 每篇有 `Restore`（放回原本的日期）與 `Delete forever`（先確認 `Delete forever?`）。原本的日期已經有別篇日記時不能還原，顯示 `Fri, Nov 27 already has an entry. Delete it or change its date first.`
  - `Empty trash` 先確認 `Empty trash?`，再全部永久刪除。
  - 空的時候顯示 `Trash is empty`。

### 標籤

- 編輯頁內文下方一欄 `Add a tag`：輸入後按 Enter 或逗號（半形、全形、頓號都可以）新增，離開欄位時也會新增；中文輸入法選字中的 Enter 不算。已加的標籤顯示成 `#travel`，按 × 移除。
- 輸入時在下方列出用過且符合的標籤（最多 8 個），點一下加入。
- 規則：去掉開頭的 `#` 與前後空白，最多 20 字；不分大小寫視為同一個（沿用已經用過的寫法）；每篇最多 10 個。

### 搜尋

- 頂部：返回、搜尋框（`Search your diary`）；有任何條件時顯示 `Clear`。
- 搜尋框邊打邊找：標題、內文、標籤，不分大小寫（開頭的 `#` 會忽略）。
- 篩選：
  - 心情：五個圓臉，加上 `No mood`。
  - 標籤：列出用過的所有標籤。
- 同一類可多選（符合任一個即可），不同類（關鍵字、心情、標籤）要同時符合。
- 結果用和時間軸相同的卡片，依月份分組。沒有任何條件時顯示 `Type to search, or pick a mood or tag.`；沒有結果顯示 `No entries found`。
- 條件存在網址裡，進日記再返回時保留。

### PWA

- `vite-plugin-pwa`，`registerType: 'autoUpdate'`：有新版本時下次開啟自動更新。
- Manifest：`name` `Where Is My Day?`、`short_name` `My Day`、`display: standalone`、`theme_color` / `background_color` 用 A 主題底色 `#F3EADF`、icon 192 / 512 與 maskable 512。
- Icon：奶茶色圓角方形底，中間一個 `good` 心情圓臉（暫定，見 `plan.md`）。
- Vite `base: './'`（hash 路由 + 相對路徑，部署在子路徑也能用）。
- iPhone / iPad 點進字小於 16px 的輸入框時會自動放大畫面：只在 iPhone / iPad 上，啟動時把 viewport 加上 `maximum-scale=1` 關掉這個自動放大。iOS 的 Safari 不會因此擋掉雙指縮放；Android 會，所以 Android 和電腦不加（它們本來就不會自動放大）。
- 離線：預先快取所有 build 出來的檔案；Google Fonts 的 CSS 用 stale-while-revalidate、字型檔用 cache-first（一年）。

### 部署與安裝

- 網址：`https://kaiweiyan.github.io/where-is-my-day/`（GitHub Pages）。部署的只有程式，日記資料不會上傳。
- 自動部署：GitHub Actions（`.github/workflows/deploy.yml`）在 push 到 `main` 時執行 `npm ci` → lint → 測試 → build，全部通過才把 `dist/` 發布到 GitHub Pages；任一步失敗就不部署。也可以在 Actions 頁面手動執行。
- 更新：部署後，已安裝的 app 下次開啟時自動換成新版（見「PWA」）。
- 各平台安裝方式（設定頁 App 區會依瀏覽器顯示）：
  - Android：Chrome 開網址 → 選單 →「安裝應用程式」。
  - iPhone / iPad：Safari 開網址 → 分享 →「加入主畫面」。
  - Windows：Chrome 或 Edge 開網址 → 網址列右側的安裝圖示，或選單 →「投放、儲存及分享」→「將網頁安裝為應用程式」。
  - Mac：Safari 選單列「檔案」→「加入 Dock」（macOS Sonoma 以上），或用 Chrome / Edge 同 Windows。
- Safari 會清掉 7 天沒開過的網站資料；安裝成 app（加入主畫面 / Dock）後不受這個限制，所以 Safari 使用者一定要安裝。
- `index.html` 加上 `apple-mobile-web-app-title`（`My Day`）與 `apple-touch-icon`。
- 每台裝置、每個瀏覽器的資料各自獨立，搬資料用設定頁的匯出 / 匯入。

### 本機手機預覽

- 開發用的頁面 `phone.html`：`npm run dev` 之後在電腦瀏覽器開 `http://localhost:5173/phone.html`。
- 畫面中間是手機外框，裡面用 iframe 載入 app，所以 app 會以手機寬度的版面顯示（底部導覽列）。
- 上方工具列：尺寸切換 `360 × 740`、`390 × 844`（預設）、`412 × 915`，以及 `Reload` 按鈕。選的尺寸記在 `localStorage`。
- 視窗高度不夠時，整支手機等比例縮小，不會出現捲軸。
- 和同一個瀏覽器的 `http://localhost:5173/` 是同一個網域，日記資料共用。
- 只在開發時使用，`npm run build` 不會把它放進正式版。

### Google Drive 備份

- 檔案只放在使用者自己的 Google 雲端硬碟，沒有我們的伺服器。
- 登入：Google Identity Services（`https://accounts.google.com/gsi/client`，按下按鈕時才載入），在瀏覽器取得 access token，權限只有 `https://www.googleapis.com/auth/drive.file`（只看得到 app 自己建立的檔案與資料夾）。token 只存在記憶體，有效期間內（約 1 小時）不再跳出登入。
- OAuth 用戶端 ID 寫在 `src/config.ts`（本來就是公開值）。沒有設定時，設定頁不顯示這兩個按鈕。
- `Back up to Google Drive`：
  1. 找雲端硬碟根目錄下名為 `Where Is My Day backups` 的資料夾，沒有就建立。
  2. 上傳和 `Download backup` 相同的 `.zip`，檔名 `where-is-my-day-YYYY-MM-DD-HHmm.zip`（本地時間），用 resumable upload（照片多時檔案可能超過 5 MB）。
  3. 只保留最新 5 份，依建立時間刪掉較舊的。
  4. 記錄備份時間（和下載備份相同的 `lastBackupAt`）。清理舊備份失敗不算備份失敗。
- `Restore from Google Drive`：登入後在按鈕下方列出資料夾內的備份（新到舊，顯示日期時間與檔案大小），點一份會先跳出確認，再下載並還原，規則同 `Restore from file`。資料夾裡沒有備份時用視窗顯示 `No backups in Google Drive yet.`
- 不在背景自動備份：瀏覽器版每次都要使用者按按鈕。時間軸提醒條的 `Back up now` 仍然是下載檔案。
- Google Cloud 設定（使用者自己的帳號）：啟用 Google Drive API；OAuth 同意畫面為 External、維持 Testing 狀態並把自己加入測試使用者；用戶端類型為網頁應用程式，允許的 JavaScript 來源為 `https://kaiweiyan.github.io` 與 `http://localhost:5173`。Testing 狀態下登入時會看到「Google 尚未驗證這個應用程式」，按「繼續」即可。

### 備份回饋視窗

畫面中央的視窗，讓使用者清楚知道按到了、進行到哪、結果如何。

- **確認**（只用在還原 Google Drive 備份）：標題 `Restore this backup?`，內文顯示備份的日期時間、大小，以及 `Your entries are merged; nothing on this device is deleted.`；按鈕 `Cancel` / `Restore`。
- **進行中**：標題 `Backing up`、`Restoring` 或 `Google Drive`（讀取清單時）；步驟文字 + 進度條。能算出進度的步驟顯示百分比，其他顯示來回移動的進度條。
  - 上傳 Drive：`Waiting for Google sign-in…` → `Preparing backup…` → `Uploading… 45%` → `Finishing…`
  - 還原 Drive：`Waiting for Google sign-in…` → `Downloading… 60%` → `Restoring…`
  - 下面一行小字 `Keep the app open.`
  - 不能點外面或按 Esc 關掉；只有等待 Google 登入時有 `Cancel`。
- **成功**：大的打勾圖示（帶小動畫），手機支援時短震動一下。
  - 備份到 Drive：`Backed up to Google Drive`，摘要 `3 entries · 5 photos · 1.2 MB`、時間 `Today at 3:30 PM`。
  - 下載備份：`Backup downloaded`，同樣的摘要，加上檔名 `Saved as where-is-my-day-YYYY-MM-DD.zip`。
  - 還原（Drive 或檔案）：`Restore complete`，`Added 3 · Updated 1 · Skipped 2`；有單篇超過 4 張照片時加上 `Some entries had more than 4 photos; kept the first 4.`
  - 按鈕 `Done`；還原時另有 `View journal`（回時間軸）。
- **失敗**：警告圖示。標題 `Backup failed` 或 `Restore failed`，原因：
  - 登入視窗被關掉或拒絕：`Google sign-in was cancelled.`
  - 離線或 Google 回傳錯誤：`Couldn't reach Google Drive. Check your connection and try again.`
  - 檔案不是本 app 的備份：`This file isn't a Where Is My Day backup.`
  - 其他：`Something went wrong. Try again.`
  - 按鈕 `Try again`（重做剛剛的動作；檔案格式錯誤時沒有）和 `Close`。

### 資料保護

- 啟動時呼叫 `navigator.storage.persist()` 申請持久化儲存，降低瀏覽器清掉 IndexedDB 的機會。

### 主題

預覽：[design/style-previews.html](../design/style-previews.html)

| 主題 | 底色 | 卡片 | 文字 | 次要文字 | 強調色 | 英文字體 | 中文備援 | 特色 |
|---|---|---|---|---|---|---|---|---|
| A Milk Tea | `#F3EADF` | `#FBF6EF` | `#5B4636` | `#8C7461` | `#B08968` | Nunito（標題 Caveat） | 思源黑體 | 點點方格紙底、圓角卡片、手寫感 |
| B Kraft | `#E2CFAF` | `#F6EDDF` | `#4A3B2C` | `#7A6650` | `#9C5B34` | Lora | 思源黑體 | 卡片上方貼半透明紙膠帶（赤陶 / 橄欖綠交替、微旋轉） |
| C Linen | `#F7F3EC` | `#F7F3EC` | `#3E3A35` | `#8A8178` | `#A68A64` | EB Garamond | 思源黑體 | 無卡片框、細分隔線、內文橫線筆記紙、直角 |
| D Dark Roast | `#3B2F2A` | `#4A3C35` | `#EADBC8` | `#BBA690` | `#D2A979` | Nunito（標題 Caveat） | 思源黑體 | 深色主題 |

- 預設主題：A Milk Tea。
- 設定存在 `localStorage`：`theme`（`a` / `b` / `c` / `d` / `system`）、`systemLightTheme`（`a` / `b` / `c`）。`index.html` 裡用一小段 inline script 在畫面出現前就套用主題，避免閃一下別的顏色。
- System（跟隨系統）：系統淺色時用使用者指定的淺色主題（預設 A），深色時用 D。
- 每套主題是一組 CSS 變數（`--bg`、`--card`、`--ink`、`--sub`、`--acc`、`--font` 等），掛在 `<html data-theme="a|b|c|d">`。元件只讀變數，不寫死顏色。紙膠帶、方格紙、橫線等裝飾由各主題自己的 CSS class 控制。
- 字體從 Google Fonts 載入，由 Service Worker 快取以便離線使用。中文字體用思源黑體（Google Fonts 的 `Noto Sans TC`），接在英文字體後面當備援；中文介面的介面文字例外，用清松手寫體（見「介面語言」）。
- 切換主題時同步更新 `<meta name="theme-color">`（用該主題的底色）。
- B Kraft 的紙膠帶：每張卡片上緣中間一條半透明膠帶，奇數張赤陶色、偶數張橄欖綠，微微旋轉。
- C Linen：卡片沒有外框與底色，改用細分隔線；檢視頁與編輯頁的內文有橫線筆記紙背景；按鈕與卡片直角。

### 介面語言

- 介面有英文和繁體中文。這份 spec 裡寫的介面文字都是英文版，中文版對照見 [strings.md](strings.md)。
- 設定頁 `Language`：`System`（跟隨系統，預設）/ `English` / `繁體中文`。各語言的名稱永遠用它自己的語言寫，不管目前介面是哪種語言。
  - System：裝置的第一個語言是任何中文（`zh-TW`、`zh-HK`、`zh-CN` 等）時用繁體中文，其他都用英文。
  - 選擇存在 `localStorage` 的 `language`（`en` / `zh`；System 不存）。
  - 換了語言就重新載入 app，用新的語言重新開始；選的和目前顯示的是同一種語言時不重新載入。
  - `<html lang>` 跟著語言設成 `en` 或 `zh-Hant-TW`。
- 中文介面仍維持英文的：
  - 四個分頁左上角的標題：Journal 的 `Where Is My Day?`、Calendar 的月份（如 `November 2026`）、`Stats`、`Settings`。底部導覽列和其他文字照樣是中文。
  - 時間軸和搜尋結果的月份標題（如 `November 2026`）。
- 所有介面文字集中在 `src/strings.ts`，每一項英文和中文寫在一起（有空格要填的文字寫成函式）。
  - `docs/strings.md` 是從這個檔案產生的中英對照表，給人逐項檢查用，依畫面分區。不要直接改它：改了 `src/strings.ts` 之後執行 `npm run strings` 更新；測試會檢查它是不是最新的，也會檢查每一項都有中英兩種。
- 日期格式：

| 用途 | English | 中文 |
|---|---|---|
| 月份（統計頁的期間） | `November 2026` | `2026年11月` |
| 星期（日記卡片） | `Fri` | `週五` |
| 完整日期（檢視頁、月曆、垃圾桶） | `Friday, November 27, 2026` | `2026年11月27日 星期五` |
| 短日期（提示訊息） | `Fri, Nov 27` | `11月27日 週五` |
| 月曆星期列 | `Sun Mon …` | `日 一 …` |
| 時間 | `3:30 PM` | `下午3:30` |

- 中文的日期自己組字串，不交給瀏覽器的 `Intl`，每個瀏覽器顯示得都一樣；時間用 `Intl`（`zh-TW`）。
- 統計頁圖表與 Year in pixels 的月份：英文 `J F M …`，中文 `1 2 3 … 12`。
- 中文介面的字體：介面文字（標題、按鈕、標籤、提示、導覽列等）的中文用清松手寫體 1（JasonHandwriting1，SIL OFL 1.1），日記內容的中文維持思源黑體，兩者一眼就分得出來。
  - 日記內容指使用者寫的字：時間軸卡片、檢視頁、編輯頁的標題與內文，標籤，月曆列出的日記標題，垃圾桶裡的日記名稱，搜尋框裡打的字。輸入框的提示文字（如 `今天過得好嗎…`）屬於介面，用手寫體。
  - 英文字母和數字仍用各主題的英文字體（Nunito、Caveat、Lora、EB Garamond），只有中文字換成手寫體。
  - 英文介面不用手寫體，和原本一樣。
  - 字型檔只保留介面用到的中文字（約 270 字，約 100 KB），放在 app 裡、安裝時一起快取，離線也能用。介面沒有的字（例如使用者打的字）自動用思源黑體。
  - 手寫體只有一種粗細，粗體由瀏覽器加粗。
  - 改了介面文字之後：`npm run strings` 會更新需要的字表 `src/assets/fonts/ui-chars.txt`，再執行 `npm run ui-font` 重新產生字型檔（需要 Python 的 `fonttools` 與 `brotli`，第一次會下載原始字型）。測試會檢查字型檔包含所有需要的字。

### 心情

實心彩色圓臉、深色線條五官，下方小寫文字標籤。自製 SVG，大地色系。

| Mood | 標籤 | 顏色 | 表情 |
|---|---|---|---|
| `rad` | rad（超讚） | 鼠尾草綠 `#6E9E8A` | 瞇眼笑、張嘴大笑（嘴巴整塊填滿，不畫牙齒或舌頭） |
| `good` | good（不錯） | 橄欖綠 `#9AAE5B` | 圓點眼、微笑 |
| `meh` | meh（普通） | 霧藍 `#7C9CB4` | 圓點眼、一字嘴 |
| `bad` | bad（不好） | 赭橙 `#D08C4A` | 圓點眼、八字眉、嘴角下垂 |
| `awful` | awful（很糟） | 磚紅 `#B5524A` | > < 眼、嘴角下垂 |

- 元件 `<MoodFace mood size />`，SVG `viewBox="0 0 40 40"`，五官固定深棕 `#2B2420`。
- key、標籤、顏色、五官路徑集中在 `MOODS` 常數。
- 用在：心情選擇列（圓臉 + 標籤，選中的加外框）、日記卡片、月曆格子（每天一個大圓臉）。

### 第一批範圍

範圍：A1–A4、B1–B3、C1–C2、D1、E1（編號見 `plan.md`），程式都已完成並測試過。

第二批：A6 標籤、A8 垃圾桶、B4 搜尋、B5 篩選，以及備份格式版本處理，程式都已完成並測試過。

第三批：F1 心情趨勢圖、F2 連續寫作天數，以及統計頁其他內容（記錄天數、心情比例、常用標籤、Year in pixels），程式都已完成並測試過。

第四批：D2 中文介面，程式都已完成並測試過。

部署設定已完成，網址見「部署與安裝」。

### 先不做的

- Markdown、雲端同步、App 鎖、提醒通知：見 `plan.md`。
