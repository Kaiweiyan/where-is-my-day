# 介面文字中英對照

由 `src/strings.ts` 產生，不要直接改這份檔案：改了 `src/strings.ts` 之後執行 `npm run strings` 更新。

- 有空格要填的文字（日期、數字等）用範例值顯示，多個範例用換行隔開。
- 中文介面仍維持英文的：四個分頁左上角的標題（`Where Is My Day?`、月曆的月份如 `November 2026`、`Stats`、`Settings`），以及日記和搜尋結果的月份標題。

## 日期格式

| 用途 | English | 中文 |
|---|---|---|
| 月份（統計頁的期間） | November 2026 | 2026年11月 |
| 星期（日記卡片的日號旁） | Fri | 週五 |
| 完整日期（檢視頁、月曆選的那天、垃圾桶） | Friday, November 27, 2026 | 2026年11月27日 星期五 |
| 短日期（提示訊息裡） | Fri, Nov 27 | 11月27日 週五 |
| 月曆星期列 | Sun Mon Tue Wed Thu Fri Sat | 日 一 二 三 四 五 六 |
| 時間 | 3:30 PM | 下午3:30 |
| 日期與時間（備份清單） | Nov 29, 2026, 3:30 PM | 2026年11月29日 下午3:30 |

## 共用

| 鍵 | English | 中文 |
|---|---|---|
| `appName` | Where Is My Day? | Where Is My Day? |
| `journal` | Journal | 日記 |
| `calendar` | Calendar | 月曆 |
| `stats` | Stats | 統計 |
| `settings` | Settings | 設定 |
| `statsTitle` | Stats | Stats |
| `settingsTitle` | Settings | Settings |
| `mainNav` | Main | 主選單 |
| `newEntry` | New entry | 新增日記 |
| `editEntry` | Edit entry | 編輯日記 |
| `save` | Save | 儲存 |
| `close` | Close | 關閉 |
| `back` | Back | 返回 |
| `edit` | Edit | 編輯 |
| `delete` | Delete | 刪除 |
| `cancel` | Cancel | 取消 |
| `untitled` | Untitled | 無標題 |
| `daysAgo` | today<br>yesterday<br>3 days ago | 今天<br>昨天<br>3 天前 |

## 日記（時間軸）

| 鍵 | English | 中文 |
|---|---|---|
| `emptyTitle` | Start your first entry | 寫下第一篇日記 |
| `emptyBody` | Tap + to write about today. | 點 + 記下今天。 |
| `entryNotFound` | This entry doesn't exist | 找不到這篇日記 |
| `backToJournal` | Back to journal | 回到日記 |
| `reminderTitle` | Back up your diary | 備份你的日記 |
| `reminderNever` | It's stored only in this browser. Download a backup to keep it safe. | 日記只存在這個瀏覽器裡。下載一份備份，比較安心。 |
| `reminderStale` | Your last backup was 8 days ago. | 上次備份是 8 天前。 |
| `reminderOldFormat` | The app has been updated. Back up again. | App 已經更新，請再備份一次。 |
| `backUpNow` | Back up now | 立即備份 |
| `later` | Later | 稍後 |

## 心情

| 鍵 | English | 中文 |
|---|---|---|
| `moodNames.rad` | rad | 超讚 |
| `moodNames.good` | good | 不錯 |
| `moodNames.meh` | meh | 普通 |
| `moodNames.bad` | bad | 不好 |
| `moodNames.awful` | awful | 很糟 |
| `noMood` | No mood yet | 還沒選心情 |

## 編輯頁

| 鍵 | English | 中文 |
|---|---|---|
| `date` | Date | 日期 |
| `howWasYourDay` | How was your day? | 今天過得如何？ |
| `titlePlaceholder` | Title | 標題 |
| `contentPlaceholder` | Write about your day… | 寫下今天的事… |
| `writeSomethingFirst` | Write something first | 先寫點東西吧 |
| `dayTaken` | There's already an entry on Fri, Nov 27. | 11月27日 週五 已經有日記了。 |
| `openIt` | Open it | 打開那篇 |
| `cantSave` | Can't save changes | 無法儲存變更 |
| `entryEmpty` | An entry needs a title, some text, a mood or a photo. | 日記至少要有標題、內文、心情或照片其中一項。 |
| `discard` | Discard | 放棄變更 |
| `keepEditing` | Keep editing | 繼續編輯 |
| `addTag` | Add a tag | 新增標籤 |
| `removeTag` | Remove tag travel | 移除標籤 travel |
| `usedTags` | Used tags | 用過的標籤 |

## 照片

| 鍵 | English | 中文 |
|---|---|---|
| `photos` | Photos | 照片 |
| `addPhoto` | Add photo | 加照片 |
| `removePhoto` | Remove photo | 移除照片 |
| `photoLimit` | Only 4 photos per entry | 每篇最多 4 張照片 |
| `photoFailed` | Couldn't read that image | 無法讀取這張圖片 |
| `processingPhotos` | Processing… | 處理中… |
| `heicNeedsNetwork` | HEIC photos need an internet connection the first time. | 第一次加入 HEIC 照片時需要網路連線。 |
| `photoOf` | 2 / 4 | 2 / 4 |
| `previousPhoto` | Previous photo | 上一張 |
| `nextPhoto` | Next photo | 下一張 |
| `photoAlt` | Photo 1 | 照片 1 |

## 檢視頁

| 鍵 | English | 中文 |
|---|---|---|
| `moveToTrashQuestion` | Move this entry to Trash? | 把這篇日記移到垃圾桶？ |

## 搜尋

| 鍵 | English | 中文 |
|---|---|---|
| `search` | Search | 搜尋 |
| `searchPlaceholder` | Search your diary | 搜尋日記 |
| `clear` | Clear | 清除 |
| `moodFilter` | Mood | 心情 |
| `noMoodFilter` | No mood | 沒選心情 |
| `tagsFilter` | Tags | 標籤 |
| `searchHint` | Type to search, or pick a mood or tag. | 輸入文字搜尋，或選心情、標籤。 |
| `noResults` | No entries found | 找不到日記 |

## 月曆

| 鍵 | English | 中文 |
|---|---|---|
| `previousMonth` | Previous month | 上個月 |
| `nextMonth` | Next month | 下個月 |
| `today` | Today | 今天 |
| `entryCount` | 1 entry<br>3 entries | 1 篇日記<br>3 篇日記 |

## 統計

| 鍵 | English | 中文 |
|---|---|---|
| `daysWritten` | Days written | 記錄天數 |
| `currentStreak` | Current streak | 目前連續 |
| `longestStreak` | Longest streak | 最長連續 |
| `dayUnit` | day<br>days | 天<br>天 |
| `allTime` | All time | 全部期間 |
| `statsPeriod` | Period | 期間 |
| `month` | Month | 月 |
| `year` | Year | 年 |
| `previousYear` | Previous year | 上一年 |
| `nextYear` | Next year | 下一年 |
| `moodChart` | Mood | 心情 |
| `weeklyAverage` | weekly average | 每週平均 |
| `moodByDay` | Mood by day | 每天的心情 |
| `moodByWeek` | Average mood by week | 每週的平均心情 |
| `moodMix` | Mood mix | 心情比例 |
| `daysCount` | 1 day<br>4 days | 1 天<br>4 天 |
| `daysWithoutMood` | 1 day has no mood<br>2 days have no mood | 1 天沒選心情<br>2 天沒選心情 |
| `noMoodsYet` | No moods yet | 還沒有心情紀錄 |
| `topTags` | Top tags | 常用標籤 |
| `noTagsYet` | No tags yet | 還沒有標籤 |
| `tagUses` | #work, 1 entry<br>#work, 2 entries | #work，1 篇<br>#work，2 篇 |
| `yearInPixels` | Year in pixels | 一年的心情 |
| `pixelsNote` | Each square is a day, colored by mood. | 每一格是一天，顏色代表當天的心情。 |
| `pixelsLabel` | 2026: 1 day written<br>2026: 120 days written | 2026 年：記錄了 1 天<br>2026 年：記錄了 120 天 |
| `monthMarks` | J F M A M J J A S O N D | 1 2 3 4 5 6 7 8 9 10 11 12 |

## 垃圾桶

| 鍵 | English | 中文 |
|---|---|---|
| `trash` | Trash | 垃圾桶 |
| `trashCount` | Trash (3) | 垃圾桶（3） |
| `emptyTrash` | Empty trash | 清空垃圾桶 |
| `emptyTrashQuestion` | Empty trash? | 清空垃圾桶？ |
| `trashNote` | Entries are deleted permanently after 30 days. | 垃圾桶裡的日記 30 天後會永久刪除。 |
| `trashEmpty` | Trash is empty | 垃圾桶是空的 |
| `restore` | Restore | 還原 |
| `deleteForever` | Delete forever | 永久刪除 |
| `deleteForeverQuestion` | Delete forever? | 永久刪除？ |
| `deletedWhen` | Deleted today<br>Deleted 3 days ago | 今天刪除<br>3 天前刪除 |
| `restoreDayTaken` | Fri, Nov 27 already has an entry. Delete it or change its date first. | 11月27日 週五 已經有日記了。請先刪除那篇，或改它的日期。 |

## 設定

| 鍵 | English | 中文 |
|---|---|---|
| `theme` | Theme | 主題 |
| `lightTheme` | Light theme | 淺色時使用 |
| `themeNames.a` | Milk Tea | 奶茶 |
| `themeNames.b` | Kraft | 牛皮紙 |
| `themeNames.c` | Linen | 亞麻 |
| `themeNames.d` | Dark Roast | 深焙 |
| `themeNames.system` | System | 跟隨系統 |
| `language` | Language | 語言 |
| `languageNames.system` | System | 跟隨系統 |
| `languageNames.en` | English | English |
| `languageNames.zh` | 繁體中文 | 繁體中文 |
| `backup` | Backup | 備份 |
| `backupWarning` | Your diary is stored only in this browser. Clearing browser data or uninstalling the app deletes every entry. Back up regularly. | 日記只存在這個瀏覽器裡。清除瀏覽器資料或解除安裝 app，所有日記都會消失。請定期備份。 |
| `downloadBackup` | Download backup | 下載備份 |
| `restoreFromFile` | Restore from file | 從檔案還原 |
| `backUpToDrive` | Back up to Google Drive | 備份到 Google 雲端硬碟 |
| `restoreFromDrive` | Restore from Google Drive | 從 Google 雲端硬碟還原 |
| `preparingBackup` | Preparing backup… | 準備備份中… |
| `restoring` | Restoring… | 還原中… |
| `neverBackedUp` | Never backed up | 還沒備份過 |
| `lastBackup` | Last backup: 2 days ago | 上次備份：2 天前 |
| `storage` | Storage | 儲存空間 |
| `storageUsed` | 12.3 MB used | 已使用 12.3 MB |
| `storageUnknown` | This browser doesn't report storage use. | 這個瀏覽器不提供空間用量。 |
| `app` | App | App |
| `installApp` | Install app | 安裝 app |
| `installedAsApp` | Installed as an app. | 已經安裝成 app。 |
| `installHelp.ios` | Tap the Share button, then Add to Home Screen. | 點「分享」按鈕，再選「加入主畫面」。 |
| `installHelp.mac-safari` | In the menu bar, choose File → Add to Dock. | 在選單列選「檔案」→「加入 Dock」。 |
| `installHelp.android` | Open the browser menu (⋮) and choose Install app or Add to Home screen. | 打開瀏覽器選單（⋮），選「安裝應用程式」或「加到主畫面」。 |
| `installHelp.desktop` | Open the browser menu and choose Install. In Chrome: Cast, save, and share → Install page as app. | 打開瀏覽器選單，選「安裝」。Chrome 是在「投放、儲存及分享」→「將網頁安裝為應用程式」。 |
| `safariWarning` | Safari deletes data from sites you haven't opened for 7 days. Install the app to keep your diary. | Safari 會刪除 7 天沒打開的網站資料。安裝成 app 才能保住日記。 |
| `importNewer` | This backup was made by a newer version of the app. Update the app and try again. | 這份備份來自較新版本的 app。請更新 app 後再試一次。 |
| `importTrimmedPhotos` | Some entries had more than 4 photos; kept the first 4. | 有些日記超過 4 張照片，只保留前 4 張。 |
| `importInvalid` | This file isn't a Where Is My Day backup. | 這不是 Where Is My Day 的備份檔。 |
| `reload` | Reload | 重新載入 |
| `version` | Version 0.5.0 | 版本 0.5.0 |

## 備份視窗

| 鍵 | English | 中文 |
|---|---|---|
| `backingUpTitle` | Backing up | 備份中 |
| `restoringTitle` | Restoring | 還原中 |
| `driveTitle` | Google Drive | Google 雲端硬碟 |
| `signingIn` | Waiting for Google sign-in… | 等待 Google 登入… |
| `loadingBackups` | Loading your backups… | 載入備份清單… |
| `uploadingPercent` | Uploading… 42% | 上傳中… 42% |
| `downloadingPercent` | Downloading… 42% | 下載中… 42% |
| `finishing` | Finishing… | 即將完成… |
| `restoringStep` | Restoring… | 還原中… |
| `keepAppOpen` | Keep the app open. | 請不要關閉 app。 |
| `driveDoneTitle` | Backed up to Google Drive | 已備份到 Google 雲端硬碟 |
| `fileDoneTitle` | Backup downloaded | 備份已下載 |
| `backupReadyTitle` | Backup ready | 備份已準備好 |
| `backupReadyBody` | Save it to Files or another app. | 存到「檔案」或其他 app。 |
| `saveToFiles` | Save to Files | 存到「檔案」 |
| `fileSavedTitle` | Backup saved | 備份已儲存 |
| `restoreDoneTitle` | Restore complete | 還原完成 |
| `backupSummary` | 12 entries · 5 photos · 8.4 MB<br>1 entry · 1 photo · 0.9 MB | 12 篇日記 · 5 張照片 · 8.4 MB<br>1 篇日記 · 1 張照片 · 0.9 MB |
| `todayAt` | Today at 3:30 PM | 今天 下午3:30 |
| `savedAs` | Saved as where-is-my-day-2026-12-04.zip | 存成 where-is-my-day-2026-12-04.zip |
| `restoreSummary` | Added 3 · Updated 1 · Skipped 0 | 新增 3 · 更新 1 · 略過 0 |
| `backupFailedTitle` | Backup failed | 備份失敗 |
| `restoreFailedTitle` | Restore failed | 還原失敗 |
| `somethingWrong` | Something went wrong. Try again. | 發生錯誤，請再試一次。 |
| `tryAgain` | Try again | 再試一次 |
| `done` | Done | 完成 |
| `viewJournal` | View journal | 查看日記 |
| `confirmRestoreTitle` | Restore this backup? | 還原這份備份？ |
| `confirmRestoreBody` | Nov 29, 2026, 3:30 PM · 8.4 MB | 2026年11月29日 下午3:30 · 8.4 MB |
| `mergeNote` | Your entries are merged; nothing on this device is deleted. | 備份會和現有的日記合併，這台裝置上的資料不會被刪除。 |
| `noBackupsTitle` | No backups yet | 還沒有備份 |
| `driveEmpty` | No backups in Google Drive yet. | Google 雲端硬碟裡還沒有備份。 |
| `driveCancelled` | Google sign-in was cancelled. | 已取消 Google 登入。 |
| `driveFailed` | Couldn't reach Google Drive. Check your connection and try again. | 無法連線到 Google 雲端硬碟。請檢查網路後再試一次。 |
| `driveBackupsTitle` | Backups in Google Drive | Google 雲端硬碟裡的備份 |
| `restoreDriveBackup` | Restore backup from Nov 29, 2026, 3:30 PM | 還原 2026年11月29日 下午3:30 的備份 |
