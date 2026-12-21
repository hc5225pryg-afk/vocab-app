// 間隔重複演算法 — 7 天連續答對畢業制
//
// 規則：
// 1. 標記「不熟」的單字 → 隔天出現復習
// 2. 答對了 → 隔天還是出現（要連續答對 7 天才算記住）
// 3. 連續 7 天都答對 → 畢業，不再出現在每日復習
// 4. 中途答錯 → 連續天數歸零，重新算 7 天
// 5. 畢業後 30 天會進入「月度總複習」再跑一次

const MASTERY_DAYS = 7; // 連續答對幾天算畢業

/**
 * 取得今日日期字串（YYYY-MM-DD）
 */
const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * 取得今日零時 Date
 */
const getToday = () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
};

/**
 * 加天數
 */
const addDays = (baseDate, days) => {
  const date = new Date(baseDate);
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

/**
 * 兩日期間隔天數
 */
const daysBetween = (date1, date2) => {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
};

/**
 * 根據作答結果計算下次複習
 *
 * wordStatus: { known, lastSeen, reviewCount, nextReview, streak, masteredDate }
 *   - streak: 連續答對天數（0~7）
 *   - masteredDate: 畢業日期（連續7天答對後設定）
 *
 * @param {Object} wordStatus
 * @param {boolean} correct - 本次是否答對
 * @returns {Object} 更新後的狀態
 */
export const calculateNextReview = (wordStatus, correct) => {
  const now = new Date().toISOString();
  const todayStr = getTodayStr();
  const lastAnswerDate = wordStatus.lastAnswerDate || '';

  // 判斷是否是今天第一次作答（同一天多次作答只算一天）
  const isNewDay = lastAnswerDate !== todayStr;

  if (!correct) {
    // 答錯：streak 歸零，明天再來
    return {
      known: false,
      lastSeen: now,
      lastAnswerDate: todayStr,
      reviewCount: (wordStatus.reviewCount || 0) + 1,
      streak: 0,
      masteredDate: null,
      nextReview: addDays(new Date(), 1), // 明天
    };
  }

  // 答對
  const currentStreak = wordStatus.streak || 0;
  const newStreak = isNewDay ? currentStreak + 1 : currentStreak;

  if (newStreak >= MASTERY_DAYS) {
    // 🎉 連續 7 天答對，畢業！
    return {
      known: true,
      lastSeen: now,
      lastAnswerDate: todayStr,
      reviewCount: (wordStatus.reviewCount || 0) + 1,
      streak: newStreak,
      masteredDate: now, // 記錄畢業日
      nextReview: null,  // 不再排入每日復習
    };
  }

  // 還沒到 7 天，明天繼續
  return {
    known: true,
    lastSeen: now,
    lastAnswerDate: todayStr,
    reviewCount: (wordStatus.reviewCount || 0) + 1,
    streak: newStreak,
    masteredDate: null,
    nextReview: addDays(new Date(), 1), // 明天繼續
  };
};

/**
 * 是否需要今天復習
 * - 有 nextReview 且 <= 今天 → 要復習
 * - 已畢業（masteredDate 不為 null）→ 不需要
 */
export const isWordDueForReview = (wordStatus) => {
  if (!wordStatus) return false;

  // 已畢業的不用每日復習
  if (wordStatus.masteredDate) return false;

  // 有排定復習日期
  if (wordStatus.nextReview) {
    const today = getToday();
    const reviewDate = new Date(wordStatus.nextReview);
    reviewDate.setHours(0, 0, 0, 0);
    return reviewDate <= today;
  }

  // 標記為不熟但沒有 nextReview（舊資料相容）
  if (wordStatus.known === false) return true;

  return false;
};

/**
 * 是否需要月度總複習
 * 條件：已畢業超過 30 天
 */
export const isWordDueForMonthlyReview = (wordStatus) => {
  if (!wordStatus || !wordStatus.masteredDate) return false;

  const today = getToday();
  const mastered = new Date(wordStatus.masteredDate);
  const daysSinceMastered = daysBetween(mastered, today);

  return daysSinceMastered >= 30;
};

/**
 * 複習優先度分數（越高越優先）
 */
export const getWordPriority = (wordStatus) => {
  if (!wordStatus) return 50;

  // 已畢業的優先度為 0
  if (wordStatus.masteredDate) return 0;

  let priority = 0;

  // 不熟的加分
  if (wordStatus.known === false) priority += 40;

  // streak 越低越優先
  const streak = wordStatus.streak || 0;
  priority += Math.max(35 - streak * 5, 0);

  // 逾期天數
  if (wordStatus.nextReview) {
    const today = getToday();
    const reviewDate = new Date(wordStatus.nextReview);
    reviewDate.setHours(0, 0, 0, 0);
    const overdue = daysBetween(reviewDate, today);
    if (overdue > 0) priority += Math.min(overdue * 5, 25);
  }

  return Math.min(Math.max(priority, 0), 100);
};
