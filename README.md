# ⚡ 單字極速記憶 — TOEIC 多益學習 APP

仿照「26秒」背單字 APP 製作的 React Native 學習應用程式。

## 📱 功能特色

### 🃏 滑動字卡學習
- 左滑 = 我會了 ✓
- 右滑 = 不熟 ✗
- 點擊翻面看中文意思和例句

### 🔊 語音朗讀
- 點擊聽單字發音
- 點擊聽例句朗讀

### ✍️ 四選一測驗
- 全部單字 / 不熟單字 / 分級測驗
- 即時回饋，錯誤單字自動加入復習清單

### 🔄 間隔重複復習
- 基於艾賓浩斯遺忘曲線的智慧復習系統
- 錯誤→1天→3天→7天→14天→30天→60天
- 每日自動推播需要復習的單字
- 30天後不熟單字月度總複習

### 📊 學習統計
- 每日學習量 / 正確率
- 連續天數紀錄 🔥
- 分級進度追蹤
- 預估多益分數

## 📦 單字庫

共 200 個高頻 TOEIC 單字，分五級：
| 級別 | 程度 | 分數範圍 | 數量 |
|------|------|----------|------|
| Level 1 | 基礎 | ~400分 | 40字 |
| Level 2 | 初級 | ~500分 | 40字 |
| Level 3 | 中級 | ~600分 | 40字 |
| Level 4 | 中高級 | ~700分 | 40字 |
| Level 5 | 高級 | ~800分+ | 40字 |

## 🚀 如何執行

### 前置需求
- Node.js 18+
- 手機安裝 **Expo Go** APP（[iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)）

### 步驟
```bash
# 1. 進入專案資料夾
cd VocabApp

# 2. 安裝套件（如果還沒裝過）
npm install

# 3. 啟動開發伺服器
npx expo start

# 4. 用手機掃描 QR Code 即可在 Expo Go 中打開 APP
```

### 打包成獨立 APK / IPA
```bash
# Android APK
npx eas build --platform android --profile preview

# iOS（需要 Apple 開發者帳號）
npx eas build --platform ios --profile preview
```

## 📁 專案結構
```
VocabApp/
├── App.js                      # 主入口 + 底部導覽列
├── app.json                    # Expo 設定
├── package.json
├── src/
│   ├── screens/
│   │   ├── HomeScreen.js       # 首頁（進度總覽 + 快速操作）
│   │   ├── StudyScreen.js      # 滑動字卡學習
│   │   ├── QuizScreen.js       # 四選一測驗
│   │   ├── ReviewScreen.js     # 間隔重複復習
│   │   └── StatsScreen.js      # 學習統計
│   ├── components/
│   │   ├── SwipeCard.js        # 可滑動字卡元件
│   │   └── ProgressBar.js      # 進度條元件
│   ├── data/
│   │   └── toeicWords.js       # 200個 TOEIC 單字庫
│   ├── utils/
│   │   ├── storage.js          # AsyncStorage 本地儲存
│   │   └── spacedRepetition.js # 間隔重複演算法 (SM-2)
│   └── styles/
│       └── theme.js            # 深色主題設定
└── assets/                     # 圖示等素材
```

## 🛠 技術棧
- React Native + Expo
- React Navigation（底部 Tab 導覽）
- React Native Gesture Handler（滑動手勢）
- React Native Reanimated（動畫）
- Expo Speech（文字轉語音）
- AsyncStorage（本地儲存）

## 👤 開發者
Terry Chou — Molex Taiwan RF Machining
