// Every text the app shows, English and Traditional Chinese side by side (spec: 介面語言).
// `t` holds the language the app is showing. docs/strings.md is the review table made from this
// file: after changing a text, run `npm run strings` to update it.

import type { Mood } from './data/db';
import { type Lang, lang } from './lib/language';

interface Pair<T> {
  en: T;
  zh: T;
}

/** One text in English and Chinese; a function when the text has blanks to fill in. */
const s = <T>(en: T, zh: T): Pair<T> => ({ en, zh });

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const common = {
  appName: s('Where Is My Day?', 'Where Is My Day?'),
  journal: s('Journal', '日記'),
  calendar: s('Calendar', '月曆'),
  stats: s('Stats', '統計'),
  settings: s('Settings', '設定'),
  // the titles at the top left of the four tabs stay English (spec: 介面語言)
  statsTitle: s('Stats', 'Stats'),
  settingsTitle: s('Settings', 'Settings'),
  mainNav: s('Main', '主選單'),
  newEntry: s('New entry', '新增日記'),
  editEntry: s('Edit entry', '編輯日記'),
  save: s('Save', '儲存'),
  close: s('Close', '關閉'),
  back: s('Back', '返回'),
  edit: s('Edit', '編輯'),
  delete: s('Delete', '刪除'),
  cancel: s('Cancel', '取消'),
  untitled: s('Untitled', '無標題'),
  daysAgo: s(
    (days: number): string =>
      days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`,
    (days) => (days === 0 ? '今天' : days === 1 ? '昨天' : `${days} 天前`),
  ),
};

const journal = {
  emptyTitle: s('Start your first entry', '寫下第一篇日記'),
  emptyBody: s('Tap + to write about today.', '點 + 記下今天。'),
  entryNotFound: s("This entry doesn't exist", '找不到這篇日記'),
  backToJournal: s('Back to journal', '回到日記'),
  reminderTitle: s('Back up your diary', '備份你的日記'),
  reminderNever: s(
    "It's stored only in this browser. Download a backup to keep it safe.",
    '日記只存在這個瀏覽器裡。下載一份備份，比較安心。',
  ),
  reminderStale: s(
    (days: number) => `Your last backup was ${days} days ago.`,
    (days) => `上次備份是 ${days} 天前。`,
  ),
  reminderOldFormat: s('The app has been updated. Back up again.', 'App 已經更新，請再備份一次。'),
  backUpNow: s('Back up now', '立即備份'),
  later: s('Later', '稍後'),
};

const moods = {
  moodNames: s<Record<Mood, string>>(
    { rad: 'rad', good: 'good', meh: 'meh', bad: 'bad', awful: 'awful' },
    { rad: '超讚', good: '不錯', meh: '普通', bad: '不好', awful: '很糟' },
  ),
  noMood: s('No mood yet', '還沒選心情'),
};

const editor = {
  date: s('Date', '日期'),
  howWasYourDay: s('How was your day?', '今天過得如何？'),
  titlePlaceholder: s('Title', '標題'),
  contentPlaceholder: s('Write about your day…', '寫下今天的事…'),
  writeSomethingFirst: s('Write something first', '先寫點東西吧'),
  dayTaken: s(
    (date: string) => `There's already an entry on ${date}.`,
    (date) => `${date} 已經有日記了。`,
  ),
  openIt: s('Open it', '打開那篇'),
  cantSave: s("Can't save changes", '無法儲存變更'),
  entryEmpty: s(
    'An entry needs a title, some text, a mood or a photo.',
    '日記至少要有標題、內文、心情或照片其中一項。',
  ),
  discard: s('Discard', '放棄變更'),
  keepEditing: s('Keep editing', '繼續編輯'),
  addTag: s('Add a tag', '新增標籤'),
  removeTag: s(
    (tag: string) => `Remove tag ${tag}`,
    (tag) => `移除標籤 ${tag}`,
  ),
  usedTags: s('Used tags', '用過的標籤'),
};

const photos = {
  photos: s('Photos', '照片'),
  addPhoto: s('Add photo', '加照片'),
  removePhoto: s('Remove photo', '移除照片'),
  photoLimit: s('Only 4 photos per entry', '每篇最多 4 張照片'),
  photoFailed: s("Couldn't read that image", '無法讀取這張圖片'),
  processingPhotos: s('Processing…', '處理中…'),
  heicNeedsNetwork: s(
    'HEIC photos need an internet connection the first time.',
    '第一次加入 HEIC 照片時需要網路連線。',
  ),
  photoOf: s(
    (i: number, n: number) => `${i} / ${n}`,
    (i, n) => `${i} / ${n}`,
  ),
  previousPhoto: s('Previous photo', '上一張'),
  nextPhoto: s('Next photo', '下一張'),
  photoAlt: s(
    (i: number) => `Photo ${i}`,
    (i) => `照片 ${i}`,
  ),
};

const entryPage = {
  moveToTrashQuestion: s('Move this entry to Trash?', '把這篇日記移到垃圾桶？'),
};

const search = {
  search: s('Search', '搜尋'),
  searchPlaceholder: s('Search your diary', '搜尋日記'),
  clear: s('Clear', '清除'),
  moodFilter: s('Mood', '心情'),
  noMoodFilter: s('No mood', '沒選心情'),
  tagsFilter: s('Tags', '標籤'),
  searchHint: s('Type to search, or pick a mood or tag.', '輸入文字搜尋，或選心情、標籤。'),
  noResults: s('No entries found', '找不到日記'),
};

const calendar = {
  previousMonth: s('Previous month', '上個月'),
  nextMonth: s('Next month', '下個月'),
  today: s('Today', '今天'),
  entryCount: s(
    (n: number) => plural(n, 'entry', 'entries'),
    (n) => `${n} 篇日記`,
  ),
};

const stats = {
  daysWritten: s('Days written', '記錄天數'),
  currentStreak: s('Current streak', '目前連續'),
  longestStreak: s('Longest streak', '最長連續'),
  dayUnit: s(
    (n: number): string => (n === 1 ? 'day' : 'days'),
    () => '天',
  ),
  allTime: s('All time', '全部期間'),
  statsPeriod: s('Period', '期間'),
  month: s('Month', '月'),
  year: s('Year', '年'),
  previousYear: s('Previous year', '上一年'),
  nextYear: s('Next year', '下一年'),
  moodChart: s('Mood', '心情'),
  weeklyAverage: s('weekly average', '每週平均'),
  moodByDay: s('Mood by day', '每天的心情'),
  moodByWeek: s('Average mood by week', '每週的平均心情'),
  moodMix: s('Mood mix', '心情比例'),
  daysCount: s(
    (n: number) => plural(n, 'day', 'days'),
    (n) => `${n} 天`,
  ),
  daysWithoutMood: s(
    (n: number) => (n === 1 ? '1 day has no mood' : `${n} days have no mood`),
    (n) => `${n} 天沒選心情`,
  ),
  noMoodsYet: s('No moods yet', '還沒有心情紀錄'),
  topTags: s('Top tags', '常用標籤'),
  noTagsYet: s('No tags yet', '還沒有標籤'),
  tagUses: s(
    (tag: string, n: number) => `#${tag}, ${plural(n, 'entry', 'entries')}`,
    (tag, n) => `#${tag}，${n} 篇`,
  ),
  yearInPixels: s('Year in pixels', '一年的心情'),
  pixelsNote: s('Each square is a day, colored by mood.', '每一格是一天，顏色代表當天的心情。'),
  pixelsLabel: s(
    (year: string, written: number) => `${year}: ${plural(written, 'day', 'days')} written`,
    (year, written) => `${year} 年：記錄了 ${written} 天`,
  ),
  /** Month names on the chart and the year in pixels, January first. */
  monthMarks: s(
    ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
  ),
};

const trash = {
  trash: s('Trash', '垃圾桶'),
  trashCount: s(
    (n: number) => `Trash (${n})`,
    (n) => `垃圾桶（${n}）`,
  ),
  emptyTrash: s('Empty trash', '清空垃圾桶'),
  emptyTrashQuestion: s('Empty trash?', '清空垃圾桶？'),
  trashNote: s(
    'Entries are deleted permanently after 30 days.',
    '垃圾桶裡的日記 30 天後會永久刪除。',
  ),
  trashEmpty: s('Trash is empty', '垃圾桶是空的'),
  restore: s('Restore', '還原'),
  deleteForever: s('Delete forever', '永久刪除'),
  deleteForeverQuestion: s('Delete forever?', '永久刪除？'),
  deletedWhen: s(
    (when: string) => `Deleted ${when}`,
    (when) => `${when}刪除`,
  ),
  restoreDayTaken: s(
    (date: string) => `${date} already has an entry. Delete it or change its date first.`,
    (date) => `${date} 已經有日記了。請先刪除那篇，或改它的日期。`,
  ),
};

const settings = {
  theme: s('Theme', '主題'),
  lightTheme: s('Light theme', '淺色時使用'),
  themeNames: s(
    { a: 'Milk Tea', b: 'Kraft', c: 'Linen', d: 'Dark Roast', system: 'System' },
    { a: '奶茶', b: '牛皮紙', c: '亞麻', d: '深焙', system: '跟隨系統' },
  ),
  language: s('Language', '語言'),
  languageNames: s(
    { system: 'System', en: 'English', zh: '繁體中文' },
    { system: '跟隨系統', en: 'English', zh: '繁體中文' },
  ),
  backup: s('Backup', '備份'),
  backupWarning: s(
    'Your diary is stored only in this browser. Clearing browser data or uninstalling the app deletes every entry. Back up regularly.',
    '日記只存在這個瀏覽器裡。清除瀏覽器資料或解除安裝 app，所有日記都會消失。請定期備份。',
  ),
  downloadBackup: s('Download backup', '下載備份'),
  restoreFromFile: s('Restore from file', '從檔案還原'),
  backUpToDrive: s('Back up to Google Drive', '備份到 Google 雲端硬碟'),
  restoreFromDrive: s('Restore from Google Drive', '從 Google 雲端硬碟還原'),
  preparingBackup: s('Preparing backup…', '準備備份中…'),
  restoring: s('Restoring…', '還原中…'),
  neverBackedUp: s('Never backed up', '還沒備份過'),
  lastBackup: s(
    (when: string) => `Last backup: ${when}`,
    (when) => `上次備份：${when}`,
  ),
  storage: s('Storage', '儲存空間'),
  storageUsed: s(
    (size: string) => `${size} used`,
    (size) => `已使用 ${size}`,
  ),
  storageUnknown: s("This browser doesn't report storage use.", '這個瀏覽器不提供空間用量。'),
  app: s('App', 'App'),
  installApp: s('Install app', '安裝 app'),
  installedAsApp: s('Installed as an app.', '已經安裝成 app。'),
  installHelp: s(
    {
      ios: 'Tap the Share button, then Add to Home Screen.',
      'mac-safari': 'In the menu bar, choose File → Add to Dock.',
      android: 'Open the browser menu (⋮) and choose Install app or Add to Home screen.',
      desktop:
        'Open the browser menu and choose Install. In Chrome: Cast, save, and share → Install page as app.',
    },
    {
      ios: '點「分享」按鈕，再選「加入主畫面」。',
      'mac-safari': '在選單列選「檔案」→「加入 Dock」。',
      android: '打開瀏覽器選單（⋮），選「安裝應用程式」或「加到主畫面」。',
      desktop:
        '打開瀏覽器選單，選「安裝」。Chrome 是在「投放、儲存及分享」→「將網頁安裝為應用程式」。',
    },
  ),
  safariWarning: s(
    "Safari deletes data from sites you haven't opened for 7 days. Install the app to keep your diary.",
    'Safari 會刪除 7 天沒打開的網站資料。安裝成 app 才能保住日記。',
  ),
  importNewer: s(
    'This backup was made by a newer version of the app. Update the app and try again.',
    '這份備份來自較新版本的 app。請更新 app 後再試一次。',
  ),
  importTrimmedPhotos: s(
    'Some entries had more than 4 photos; kept the first 4.',
    '有些日記超過 4 張照片，只保留前 4 張。',
  ),
  importInvalid: s(
    "This file isn't a Where Is My Day backup.",
    '這不是 Where Is My Day 的備份檔。',
  ),
  reload: s('Reload', '重新載入'),
  version: s(
    (v: string) => `Version ${v}`,
    (v) => `版本 ${v}`,
  ),
};

const backupDialog = {
  backingUpTitle: s('Backing up', '備份中'),
  restoringTitle: s('Restoring', '還原中'),
  driveTitle: s('Google Drive', 'Google 雲端硬碟'),
  signingIn: s('Waiting for Google sign-in…', '等待 Google 登入…'),
  loadingBackups: s('Loading your backups…', '載入備份清單…'),
  uploadingPercent: s(
    (p: number) => `Uploading… ${p}%`,
    (p) => `上傳中… ${p}%`,
  ),
  downloadingPercent: s(
    (p: number) => `Downloading… ${p}%`,
    (p) => `下載中… ${p}%`,
  ),
  finishing: s('Finishing…', '即將完成…'),
  restoringStep: s('Restoring…', '還原中…'),
  keepAppOpen: s('Keep the app open.', '請不要關閉 app。'),
  driveDoneTitle: s('Backed up to Google Drive', '已備份到 Google 雲端硬碟'),
  fileDoneTitle: s('Backup downloaded', '備份已下載'),
  backupReadyTitle: s('Backup ready', '備份已準備好'),
  backupReadyBody: s('Save it to Files or another app.', '存到「檔案」或其他 app。'),
  saveToFiles: s('Save to Files', '存到「檔案」'),
  fileSavedTitle: s('Backup saved', '備份已儲存'),
  restoreDoneTitle: s('Restore complete', '還原完成'),
  backupSummary: s(
    (entries: number, photos: number, size: string) =>
      `${plural(entries, 'entry', 'entries')} · ${plural(photos, 'photo', 'photos')} · ${size}`,
    (entries, photos, size) => `${entries} 篇日記 · ${photos} 張照片 · ${size}`,
  ),
  todayAt: s(
    (time: string) => `Today at ${time}`,
    (time) => `今天 ${time}`,
  ),
  savedAs: s(
    (name: string) => `Saved as ${name}`,
    (name) => `存成 ${name}`,
  ),
  restoreSummary: s(
    (added: number, updated: number, skipped: number) =>
      `Added ${added} · Updated ${updated} · Skipped ${skipped}`,
    (added, updated, skipped) => `新增 ${added} · 更新 ${updated} · 略過 ${skipped}`,
  ),
  backupFailedTitle: s('Backup failed', '備份失敗'),
  restoreFailedTitle: s('Restore failed', '還原失敗'),
  somethingWrong: s('Something went wrong. Try again.', '發生錯誤，請再試一次。'),
  tryAgain: s('Try again', '再試一次'),
  done: s('Done', '完成'),
  viewJournal: s('View journal', '查看日記'),
  confirmRestoreTitle: s('Restore this backup?', '還原這份備份？'),
  confirmRestoreBody: s(
    (when: string, size: string) => `${when} · ${size}`,
    (when, size) => `${when} · ${size}`,
  ),
  mergeNote: s(
    'Your entries are merged; nothing on this device is deleted.',
    '備份會和現有的日記合併，這台裝置上的資料不會被刪除。',
  ),
  noBackupsTitle: s('No backups yet', '還沒有備份'),
  driveEmpty: s('No backups in Google Drive yet.', 'Google 雲端硬碟裡還沒有備份。'),
  driveCancelled: s('Google sign-in was cancelled.', '已取消 Google 登入。'),
  driveFailed: s(
    "Couldn't reach Google Drive. Check your connection and try again.",
    '無法連線到 Google 雲端硬碟。請檢查網路後再試一次。',
  ),
  driveBackupsTitle: s('Backups in Google Drive', 'Google 雲端硬碟裡的備份'),
  restoreDriveBackup: s(
    (when: string) => `Restore backup from ${when}`,
    (when) => `還原 ${when} 的備份`,
  ),
};

/** The texts by screen, in the order of the review table (docs/strings.md). */
export const SECTIONS = [
  ['共用', common],
  ['日記（時間軸）', journal],
  ['心情', moods],
  ['編輯頁', editor],
  ['照片', photos],
  ['檢視頁', entryPage],
  ['搜尋', search],
  ['月曆', calendar],
  ['統計', stats],
  ['垃圾桶', trash],
  ['設定', settings],
  ['備份視窗', backupDialog],
] as const;

const all = {
  ...common,
  ...journal,
  ...moods,
  ...editor,
  ...photos,
  ...entryPage,
  ...search,
  ...calendar,
  ...stats,
  ...trash,
  ...settings,
  ...backupDialog,
};

type Texts = { [K in keyof typeof all]: (typeof all)[K]['en'] };

/** Every text in one language. */
export function textsFor(language: Lang): Texts {
  return Object.fromEntries(
    Object.entries(all).map(([key, pair]) => [key, pair[language]]),
  ) as Texts;
}

/** The texts in the language the app is showing. */
export const t = textsFor(lang);
