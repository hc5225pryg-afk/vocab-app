// 間隔重複演算法 (簡化版 SM-2)
// 用於決定單字何時需要複習

/**
 * 複習間隔天數對照表
 * 答錯 → 明天複習
 * 答對第 1 次 → 3 天後
 * 答對第 2 次 → 7 天後
 * 答對第 3 次 → 14 天後
 * 答對第 4 次 → 30 天後
 * 答對第 5 次以上 → 60 天後
 */
const INTERVALS = [1, 3, 7, 14, 30, 60];

/**
 * 取得目前日期（午夜零時），用於日期比較
 * @returns {Date}
 */
const getToday = () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
};

/**
 * 在指定日期上加上天數
 * @param {Date|string|number} baseDate - 基準日期
 * @param {number} days - 要加的天數
 * @returns {string} ISO 日期字串
 */
const addDays = (baseDate, days) => {
  const date = new Date(baseDate);
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

/**
 * 計算兩個日期之間的天數差
 * @param {Date|string} date1
 * @param {Date|string} date2
 * @returns {number}
 */
const daysBetween = (date1, date2) => {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
};

/**
 * 根據作答結果計算下次複習日期
 *
 * @param {Object} wordStatus - 單字狀態
 * @param {boolean} wordStatus.known - 是否已標記為「認識」
 * @param {string|null} wordStatus.lastSeen - 上次複習時間 (ISO string)
 * @param {number} wordStatus.reviewCount - 連續答對次數
 * @param {string|null} wordStatus.nextReview - 下次複習日期 (ISO string)
 * @param {boolean} correct - 本次是否答對
 * @returns {Object} 更新後的狀態 { known, lastSeen, reviewCount, nextReview }
 */
export const calculateNextReview = (wordStatus, correct) => {
  const now = new Date().toISOString();

  if (!correct) {
    // 答錯：重設連續答對次數，明天再複習
    return {
      known: false,
      lastSeen: now,
      reviewCount: 0,
      nextReview: addDays(new Date(), INTERVALS[0]), // 明天
    };
  }

  // 答對：增加連續答對次數，根據次數決定下次間隔
  const newReviewCount = (wordStatus.reviewCount || 0) + 1;
  const intervalIndex = Math.min(newReviewCount, INTERVALS.length - 1);
  const intervalDays = INTERVALS[intervalIndex];

  return {
    known: true,
    lastSeen: now,
    reviewCount: newReviewCount,
    nextReview: addDays(new Date(), intervalDays),
  };
};

/**
 * 檢查單字是否需要今天複習
 *
 * @param {Object} wordStatus - 單字狀態
 * @param {string|null} wordStatus.nextReview - 下次複習日期 (ISO string)
 * @returns {boolean} 是否需要今天複習
 */
export const isWordDueForReview = (wordStatus) => {
  if (!wordStatus || !wordStatus.nextReview) {
    // 從未學過的單字，需要複習
    return true;
  }

  const today = getToday();
  const reviewDate = new Date(wordStatus.nextReview);
  reviewDate.setHours(0, 0, 0, 0);

  return reviewDate <= today;
};

/**
 * 檢查單字是否需要月度複習
 * 條件：30 天以上未見，且曾被標記為「不認識」
 *
 * @param {Object} wordStatus - 單字狀態
 * @param {boolean} wordStatus.known - 是否認識
 * @param {string|null} wordStatus.lastSeen - 上次看到的時間
 * @returns {boolean} 是否需要月度複習
 */
export const isWordDueForMonthlyReview = (wordStatus) => {
  if (!wordStatus || !wordStatus.lastSeen) {
    return false;
  }

  // 必須曾被標記為不認識
  if (wordStatus.known === true) {
    return false;
  }

  const today = getToday();
  const lastSeen = new Date(wordStatus.lastSeen);
  const daysSinceLastSeen = daysBetween(lastSeen, today);

  return daysSinceLastSeen >= 30;
};

/**
 * 取得單字的複習優先度分數（越高越需要優先複習）
 *
 * 優先度計算考量：
 * 1. 逾期天數（越久越優先）
 * 2. 連續答對次數（越少越優先）
 * 3. 是否不認識（不認識的優先）
 *
 * @param {Object} wordStatus - 單字狀態
 * @returns {number} 優先度分數（0-100，越高越急迫）
 */
export const getWordPriority = (wordStatus) => {
  if (!wordStatus || !wordStatus.nextReview) {
    // 全新單字，中等優先度
    return 50;
  }

  const today = getToday();
  const reviewDate = new Date(wordStatus.nextReview);
  reviewDate.setHours(0, 0, 0, 0);

  const daysOverdue = daysBetween(reviewDate, today);

  // 尚未到複習時間
  if (daysOverdue < 0) {
    return 0;
  }

  let priority = 0;

  // 逾期天數加分（每天 +5，最高 40 分）
  priority += Math.min(daysOverdue * 5, 40);

  // 連續答對次數少的加分（最高 30 分）
  const reviewCount = wordStatus.reviewCount || 0;
  priority += Math.max(30 - reviewCount * 6, 0);

  // 不認識的單字加分（+30 分）
  if (wordStatus.known === false) {
    priority += 30;
  }

  // 確保分數在 0-100 之間
  return Math.min(Math.max(priority, 0), 100);
};
