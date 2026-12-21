import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { speak } from '../utils/speech';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, FONTS, SPACING, RADIUS } from '../styles/theme';
import {
  getWordsForReview,
  getWordsForMonthlyReview,
  saveProgress,
  updateDailyStats,
  getProgress,
} from '../utils/storage';
import toeicWords from '../data/toeicWords';

export default function ReviewScreen({ navigation }) {
  const [reviewType, setReviewType] = useState(null); // null, 'daily', 'monthly'
  const [reviewWords, setReviewWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionStats, setSessionStats] = useState({ correct: 0, wrong: 0 });
  const [isComplete, setIsComplete] = useState(false);
  const [dailyCount, setDailyCount] = useState(0);
  const [monthlyCount, setMonthlyCount] = useState(0);

  const loadCounts = useCallback(async () => {
    try {
      const dailyIds = await getWordsForReview();
      const monthlyIds = await getWordsForMonthlyReview();
      setDailyCount(dailyIds.length);
      setMonthlyCount(monthlyIds.length);
    } catch (e) {
      console.log('Error loading review counts:', e);
    }
  }, []);

  useFocusEffect(loadCounts);

  const startReview = async (type) => {
    let wordIds = [];
    if (type === 'daily') {
      wordIds = await getWordsForReview();
    } else {
      wordIds = await getWordsForMonthlyReview();
    }

    if (wordIds.length === 0) {
      Alert.alert(
        '沒有需要復習的單字',
        type === 'daily'
          ? '太棒了！今天沒有單字需要復習。'
          : '沒有超過30天的不熟單字需要復習。'
      );
      return;
    }

    const words = wordIds
      .map((id) => toeicWords.find((w) => w.id === id))
      .filter(Boolean)
      .slice(0, 40); // Max 40 per session

    setReviewWords(words);
    setReviewType(type);
    setCurrentIndex(0);
    setShowAnswer(false);
    setSessionStats({ correct: 0, wrong: 0 });
    setIsComplete(false);
  };

  const handleAnswer = async (known) => {
    const word = reviewWords[currentIndex];
    if (word) {
      await saveProgress(word.id, known);
      await updateDailyStats(known);
    }

    setSessionStats((prev) => ({
      correct: prev.correct + (known ? 1 : 0),
      wrong: prev.wrong + (known ? 0 : 1),
    }));

    setShowAnswer(false);

    if (currentIndex + 1 >= reviewWords.length) {
      setIsComplete(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const speakWord = () => {
    if (reviewWords[currentIndex]) {
      speak(reviewWords[currentIndex].word, { language: 'en-US', rate: 0.8 });
    }
  };

  // Selection screen
  if (!reviewType) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.selectContent}>
        <Text style={styles.pageTitle}>間隔復習系統</Text>
        <Text style={styles.pageDesc}>
          根據艾賓浩斯遺忘曲線，在最佳時機復習單字，讓記憶更持久！
        </Text>

        <TouchableOpacity
          style={[
            styles.reviewCard,
            dailyCount > 0 && styles.reviewCardActive,
          ]}
          onPress={() => startReview('daily')}
        >
          <View style={styles.reviewCardHeader}>
            <Text style={styles.reviewEmoji}>📅</Text>
            <View style={styles.reviewBadge}>
              <Text style={styles.reviewBadgeText}>{dailyCount}</Text>
            </View>
          </View>
          <Text style={styles.reviewCardTitle}>今日復習</Text>
          <Text style={styles.reviewCardDesc}>
            根據間隔重複演算法，今天需要復習的單字
          </Text>
          <View style={styles.reviewSchedule}>
            <Text style={styles.scheduleTitle}>復習間隔：</Text>
            <Text style={styles.scheduleText}>
              錯誤→1天 → 3天 → 7天 → 14天 → 30天 → 60天
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.reviewCard,
            monthlyCount > 0 && styles.reviewCardActive,
          ]}
          onPress={() => startReview('monthly')}
        >
          <View style={styles.reviewCardHeader}>
            <Text style={styles.reviewEmoji}>🗓️</Text>
            <View style={[styles.reviewBadge, { backgroundColor: COLORS.secondary }]}>
              <Text style={styles.reviewBadgeText}>{monthlyCount}</Text>
            </View>
          </View>
          <Text style={styles.reviewCardTitle}>月度總複習</Text>
          <Text style={styles.reviewCardDesc}>
            超過30天前標記為「不熟」的單字，重新跑一遍
          </Text>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>💡 間隔重複如何運作？</Text>
          <Text style={styles.infoText}>
            • 答錯的單字 → 明天再出現{'\n'}
            • 答對1次 → 3天後復習{'\n'}
            • 答對2次 → 7天後復習{'\n'}
            • 答對3次 → 14天後復習{'\n'}
            • 答對4次 → 30天後復習{'\n'}
            • 答對5次以上 → 60天後復習{'\n\n'}
            每天持續復習，讓單字從短期記憶轉為長期記憶！
          </Text>
        </View>
      </ScrollView>
    );
  }

  // Complete screen
  if (isComplete) {
    const total = sessionStats.correct + sessionStats.wrong;
    const percent = total > 0 ? Math.round((sessionStats.correct / total) * 100) : 0;
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.completeEmoji}>
          {percent >= 80 ? '🌟' : '💪'}
        </Text>
        <Text style={styles.completeTitle}>復習完成！</Text>
        <View style={styles.completeStats}>
          <View style={styles.completeStat}>
            <Text style={[styles.completeNum, { color: COLORS.success }]}>
              {sessionStats.correct}
            </Text>
            <Text style={styles.completeLabel}>記住了</Text>
          </View>
          <View style={styles.completeStat}>
            <Text style={[styles.completeNum, { color: COLORS.danger }]}>
              {sessionStats.wrong}
            </Text>
            <Text style={styles.completeLabel}>還需加強</Text>
          </View>
          <View style={styles.completeStat}>
            <Text style={[styles.completeNum, { color: COLORS.primary }]}>
              {percent}%
            </Text>
            <Text style={styles.completeLabel}>正確率</Text>
          </View>
        </View>
        <Text style={styles.completeHint}>
          {sessionStats.wrong > 0
            ? `有 ${sessionStats.wrong} 個單字會在明天再次出現復習！`
            : '太棒了！所有單字都記住了！'}
        </Text>
        <TouchableOpacity
          style={styles.doneBtn}
          onPress={() => {
            setReviewType(null);
            loadCounts();
          }}
        >
          <Text style={styles.doneBtnText}>完成</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Review Card
  const currentWord = reviewWords[currentIndex];
  if (!currentWord) return null;

  return (
    <View style={styles.container}>
      {/* Progress */}
      <View style={styles.progressSection}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex) / reviewWords.length) * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          復習 {currentIndex + 1} / {reviewWords.length}
        </Text>
      </View>

      {/* Word Card */}
      <View style={styles.wordCard}>
        <Text style={styles.reviewLabel}>
          {reviewType === 'daily' ? '📅 今日復習' : '🗓️ 月度總複習'}
        </Text>
        <Text style={styles.wordText}>{currentWord.word}</Text>
        <Text style={styles.phoneticText}>{currentWord.phonetic}</Text>
        <Text style={styles.posText}>{currentWord.partOfSpeech}</Text>

        <TouchableOpacity style={styles.speakBtn} onPress={speakWord}>
          <Text style={styles.speakBtnText}>🔊 聽發音</Text>
        </TouchableOpacity>

        {showAnswer ? (
          <View style={styles.answerSection}>
            <Text style={styles.meaningText}>{currentWord.meaning}</Text>
            <View style={styles.exampleBox}>
              <Text style={styles.exampleText}>{currentWord.example}</Text>
              <Text style={styles.exampleMeaning}>
                {currentWord.exampleMeaning}
              </Text>
            </View>

            <View style={styles.answerBtns}>
              <TouchableOpacity
                style={[styles.answerBtn, styles.rememberBtn]}
                onPress={() => handleAnswer(true)}
              >
                <Text style={styles.rememberBtnText}>✓ 記住了</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.answerBtn, styles.forgetBtn]}
                onPress={() => handleAnswer(false)}
              >
                <Text style={styles.forgetBtnText}>✗ 還是不熟</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.showAnswerBtn}
            onPress={() => setShowAnswer(true)}
          >
            <Text style={styles.showAnswerBtnText}>顯示答案</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.md,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectContent: {
    paddingBottom: SPACING.xl,
  },
  pageTitle: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  pageDesc: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
    lineHeight: 24,
  },
  reviewCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewCardActive: {
    borderColor: COLORS.primary,
  },
  reviewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  reviewEmoji: {
    fontSize: 32,
    marginRight: SPACING.sm,
  },
  reviewBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  reviewBadgeText: {
    fontSize: FONTS.small,
    fontWeight: 'bold',
    color: '#fff',
  },
  reviewCardTitle: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  reviewCardDesc: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  reviewSchedule: {
    backgroundColor: COLORS.cardLight,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginTop: SPACING.md,
  },
  scheduleTitle: {
    fontSize: FONTS.small,
    color: COLORS.primary,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  scheduleText: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
  },
  infoBox: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginTop: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoTitle: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  infoText: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  // Review flow
  progressSection: {
    marginBottom: SPACING.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.cardLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  wordCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewLabel: {
    fontSize: FONTS.small,
    color: COLORS.primary,
    marginBottom: SPACING.lg,
  },
  wordText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  phoneticText: {
    fontSize: FONTS.large,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  posText: {
    fontSize: FONTS.medium,
    color: COLORS.primary,
    marginBottom: SPACING.lg,
  },
  speakBtn: {
    backgroundColor: COLORS.cardLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.xl,
    marginBottom: SPACING.lg,
  },
  speakBtnText: {
    fontSize: FONTS.medium,
    color: COLORS.text,
  },
  showAnswerBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  showAnswerBtnText: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: '#fff',
  },
  answerSection: {
    width: '100%',
    alignItems: 'center',
  },
  meaningText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  exampleBox: {
    backgroundColor: COLORS.cardLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    width: '100%',
    marginBottom: SPACING.lg,
  },
  exampleText: {
    fontSize: FONTS.medium,
    color: COLORS.text,
    lineHeight: 24,
    marginBottom: SPACING.sm,
  },
  exampleMeaning: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  answerBtns: {
    flexDirection: 'row',
    gap: 12,
  },
  answerBtn: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.xl,
    minWidth: 130,
    alignItems: 'center',
  },
  rememberBtn: {
    backgroundColor: 'rgba(6, 214, 160, 0.2)',
    borderWidth: 2,
    borderColor: COLORS.success,
  },
  forgetBtn: {
    backgroundColor: 'rgba(239, 71, 111, 0.2)',
    borderWidth: 2,
    borderColor: COLORS.danger,
  },
  rememberBtnText: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.success,
  },
  forgetBtnText: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.danger,
  },
  // Complete
  completeEmoji: {
    fontSize: 72,
    marginBottom: SPACING.md,
  },
  completeTitle: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xl,
  },
  completeStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: SPACING.lg,
  },
  completeStat: {
    alignItems: 'center',
  },
  completeNum: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  completeLabel: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  completeHint: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 24,
  },
  doneBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  doneBtnText: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: '#fff',
  },
});
