// 本地儲存工具 — 使用 AsyncStorage 管理學習進度
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  calculateNextReview,
  isWordDueForReview,
  isWordDueForMonthlyReview,
  getWordPriority,
} from './spacedRepetition';

// 儲存鍵名常數
const KEYS = {
  PROGRESS: '@vocabapp_progress',
  DAILY_STATS: '@vocabapp_daily_stats',
  OVERALL_STATS: '@vocabapp_overall_stats',
};

/**
 * 取得今日日期字串（YYYY-MM-DD）
 * @returns {string}
 */
const getTodayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

// ============================================================
//  單字進度
// ============================================================

/**
 * 儲存單字學習進度
 *
 * @param {string} wordId - 單字 ID
 * @param {boolean} known - 使用者是否認識此單字
 */
export const saveProgress = async (wordId, known) => {
  try {
    const progress = await getProgress();

    // 取得現有狀態或建立新狀態
    const currentStatus = progress[wordId] || {
      known: false,
      lastSeen: null,
      reviewCount: 0,
      nextReview: null,
    };

    // 透過間隔重複演算法計算下次複習日期
    const updatedStatus = calculateNextReview(currentStatus, known);
    progress[wordId] = updatedStatus;

    await AsyncStorage.setItem(KEYS.PROGRESS, JSON.stringify(progress));

    // 同步更新每日統計
    await updateDailyStats(known);

    // 同步更新整體統計
    await _updateOverallAfterAnswer(known, progress);

    return updatedStatus;
  } catch (error) {
    console.error('儲存進度失敗:', error);
    throw error;
  }
};

/**
 * 取得所有學習進度資料
 *
 * @returns {Object} 以 wordId 為 key 的進度物件
 */
export const getProgress = async () => {
  try {
    const data = await AsyncStorage.getItem(KEYS.PROGRESS);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('讀取進度失敗:', error);
    return {};
  }
};

/**
 * 取得單一單字的學習狀態
 *
 * @param {string} wordId - 單字 ID
 * @returns {Object|null} { known, lastSeen, reviewCount, nextReview } 或 null
 */
export const getWordStatus = async (wordId) => {
  try {
    const progress = await getProgress();
    return progress[wordId] || null;
  } catch (error) {
    console.error('讀取單字狀態失敗:', error);
    return null;
  }
};

// ============================================================
//  每日統計
// ============================================================

/**
 * 取得今日學習統計
 *
 * @returns {Object} { studied, correct, streak }
 */
export const getDailyStats = async () => {
  try {
    const data = await AsyncStorage.getItem(KEYS.DAILY_STATS);
    const allDailyStats = data ? JSON.parse(data) : {};
    const todayKey = getTodayKey();

    return allDailyStats[todayKey] || {
      studied: 0,
      correct: 0,
      streak: 0,
    };
  } catch (error) {
    console.error('讀取每日統計失敗:', error);
    return { studied: 0, correct: 0, streak: 0 };
  }
};

/**
 * 更新每日統計（每次作答後呼叫）
 *
 * @param {boolean} correct - 本次是否答對
 */
export const updateDailyStats = async (correct) => {
  try {
    const data = await AsyncStorage.getItem(KEYS.DAILY_STATS);
    const allDailyStats = data ? JSON.parse(data) : {};
    const todayKey = getTodayKey();

    const todayStats = allDailyStats[todayKey] || {
      studied: 0,
      correct: 0,
      streak: 0,
    };

    todayStats.studied += 1;

    if (correct) {
      todayStats.correct += 1;
      todayStats.streak += 1;
    } else {
      todayStats.streak = 0;
    }

    allDailyStats[todayKey] = todayStats;

    await AsyncStorage.setItem(KEYS.DAILY_STATS, JSON.stringify(allDailyStats));
    return todayStats;
  } catch (error) {
    console.error('更新每日統計失敗:', error);
    throw error;
  }
};

// ============================================================
//  整體統計
// ============================================================

/**
 * 取得整體學習統計
 *
 * @returns {Object} { totalStudied, totalKnown, currentStreak, bestStreak, studyDays }
 */
export const getOverallStats = async () => {
  try {
    const data = await AsyncStorage.getItem(KEYS.OVERALL_STATS);
    if (data) {
      return JSON.parse(data);
    }
    return {
      totalStudied: 0,
      totalKnown: 0,
      currentStreak: 0,
      bestStreak: 0,
      studyDays: 0,
      lastStudyDate: null,
    };
  } catch (error) {
    console.error('讀取整體統計失敗:', error);
    return {
      totalStudied: 0,
      totalKnown: 0,
      currentStreak: 0,
      bestStreak: 0,
      studyDays: 0,
      lastStudyDate: null,
    };
  }
};

/**
 * 內部方法：每次作答後更新整體統計
 *
 * @param {boolean} correct - 是否答對
 * @param {Object} progress - 全部進度資料
 */
const _updateOverallAfterAnswer = async (correct, progress) => {
  try {
    const overall = await getOverallStats();
    const todayKey = getTodayKey();

    // 更新已學習單字總數（所有在 progress 中有紀錄的）
    overall.totalStudied = Object.keys(progress).length;

    // 更新已認識單字總數
    overall.totalKnown = Object.values(progress).filter(
      (w) => w.known === true
    ).length;

    // 更新連續學習天數
    if (overall.lastStudyDate !== todayKey) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

      if (overall.lastStudyDate === yesterdayKey) {
        // 連續學習
        overall.currentStreak += 1;
      } else if (overall.lastStudyDate !== todayKey) {
        // 中斷了，重新計算
        overall.currentStreak = 1;
      }

      overall.studyDays += 1;
      overall.lastStudyDate = todayKey;
    }

    // 更新最佳連續紀錄
    if (overall.currentStreak > overall.bestStreak) {
      overall.bestStreak = overall.currentStreak;
    }

    await AsyncStorage.setItem(KEYS.OVERALL_STATS, JSON.stringify(overall));
    return overall;
  } catch (error) {
    console.error('更新整體統計失敗:', error);
  }
};

// ============================================================
//  複習排程
// ============================================================

/**
 * 取得今日需要複習的單字 ID 列表
 * 依據間隔重複演算法排序（優先度高的在前）
 *
 * @returns {string[]} 需要複習的 wordId 陣列
 */
export const getWordsForReview = async () => {
  try {
    const progress = await getProgress();
    const dueWords = [];

    for (const [wordId, status] of Object.entries(progress)) {
      if (isWordDueForReview(status)) {
        dueWords.push({
          wordId,
          priority: getWordPriority(status),
        });
      }
    }

    // 依優先度排序（高 → 低）
    dueWords.sort((a, b) => b.priority - a.priority);

    return dueWords.map((w) => w.wordId);
  } catch (error) {
    console.error('取得複習清單失敗:', error);
    return [];
  }
};

/**
 * 取得需要月度複習的單字 ID 列表
 * 條件：30 天以上前被標記為「不認識」的單字
 *
 * @returns {string[]} 需要月度複習的 wordId 陣列
 */
export const getWordsForMonthlyReview = async () => {
  try {
    const progress = await getProgress();
    const monthlyWords = [];

    for (const [wordId, status] of Object.entries(progress)) {
      if (isWordDueForMonthlyReview(status)) {
        monthlyWords.push({
          wordId,
          priority: getWordPriority(status),
        });
      }
    }

    // 依優先度排序（高 → 低）
    monthlyWords.sort((a, b) => b.priority - a.priority);

    return monthlyWords.map((w) => w.wordId);
  } catch (error) {
    console.error('取得月度複習清單失敗:', error);
    return [];
  }
};

// ============================================================
//  重置
// ============================================================

/**
 * 清除所有學習資料
 */
export const resetProgress = async () => {
  try {
    await AsyncStorage.multiRemove([
      KEYS.PROGRESS,
      KEYS.DAILY_STATS,
      KEYS.OVERALL_STATS,
    ]);
    return true;
  } catch (error) {
    console.error('重置進度失敗:', error);
    throw error;
  }
};
