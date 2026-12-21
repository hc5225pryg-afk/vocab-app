import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, FONTS, SPACING, RADIUS } from '../styles/theme';
import { getOverallStats, getDailyStats, getWordsForReview } from '../utils/storage';
import toeicWords from '../data/allWords';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const [overallStats, setOverallStats] = useState({
    totalStudied: 0,
    totalKnown: 0,
    currentStreak: 0,
    bestStreak: 0,
    studyDays: 0,
  });
  const [dailyStats, setDailyStats] = useState({
    studied: 0,
    correct: 0,
    streak: 0,
  });
  const [reviewCount, setReviewCount] = useState(0);

  const loadStats = useCallback(async () => {
    try {
      const overall = await getOverallStats();
      const daily = await getDailyStats();
      const reviewWords = await getWordsForReview();
      setOverallStats(overall);
      setDailyStats(daily);
      setReviewCount(reviewWords.length);
    } catch (e) {
      console.log('Error loading stats:', e);
    }
  }, []);

  useFocusEffect(loadStats);

  const totalWords = toeicWords.length;
  const progressPercent = totalWords > 0
    ? Math.round((overallStats.totalKnown / totalWords) * 100)
    : 0;

  const levels = [
    { level: 1, label: '基礎 (~400分)', color: '#06d6a0' },
    { level: 2, label: '初級 (~500分)', color: '#4cc9f0' },
    { level: 3, label: '中級 (~600分)', color: '#4361ee' },
    { level: 4, label: '中高級 (~700分)', color: '#7209b7' },
    { level: 5, label: '高級 (~800分+)', color: '#f72585' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Hero Section */}
      <View style={styles.heroCard}>
        <Text style={styles.heroEmoji}>⚡</Text>
        <Text style={styles.heroTitle}>單字極速記憶</Text>
        <Text style={styles.heroSubtitle}>TOEIC 多益單字學習系統</Text>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, { width: `${progressPercent}%` }]}
            />
          </View>
          <Text style={styles.progressText}>
            已掌握 {overallStats.totalKnown}/{totalWords} 個單字 ({progressPercent}%)
          </Text>
        </View>
      </View>

      {/* Daily Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dailyStats.studied}</Text>
          <Text style={styles.statLabel}>今日學習</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{dailyStats.correct}</Text>
          <Text style={styles.statLabel}>今日答對</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: COLORS.warning }]}>
            {overallStats.currentStreak}
          </Text>
          <Text style={styles.statLabel}>連續天數 🔥</Text>
        </View>
      </View>

      {/* Review Alert */}
      {reviewCount > 0 && (
        <TouchableOpacity
          style={styles.reviewAlert}
          onPress={() => navigation.navigate('復習')}
        >
          <Text style={styles.reviewAlertEmoji}>🔔</Text>
          <View style={styles.reviewAlertText}>
            <Text style={styles.reviewAlertTitle}>
              有 {reviewCount} 個單字需要復習！
            </Text>
            <Text style={styles.reviewAlertSub}>
              點擊開始間隔復習，鞏固記憶
            </Text>
          </View>
          <Text style={styles.reviewArrow}>›</Text>
        </TouchableOpacity>
      )}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>開始學習</Text>
      <View style={styles.actionGrid}>
        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: '#1a2a5e' }]}
          onPress={() => navigation.navigate('學習', { mode: 'new' })}
        >
          <Text style={styles.actionEmoji}>📚</Text>
          <Text style={styles.actionTitle}>學新單字</Text>
          <Text style={styles.actionDesc}>滑動字卡學習新單字</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: '#2a1a4e' }]}
          onPress={() => navigation.navigate('測驗')}
        >
          <Text style={styles.actionEmoji}>✍️</Text>
          <Text style={styles.actionTitle}>單字測驗</Text>
          <Text style={styles.actionDesc}>四選一選擇題測驗</Text>
        </TouchableOpacity>
      </View>

      {/* Exam Selection */}
      <Text style={styles.sectionTitle}>📋 考試分類</Text>

      {/* KET */}
      <TouchableOpacity
        style={[styles.levelCard, { borderLeftWidth: 4, borderLeftColor: '#22c55e' }]}
        onPress={() => navigation.navigate('學習', { mode: 'exam', exam: 'ket' })}
      >
        <View style={styles.levelInfo}>
          <Text style={styles.levelLabel}>KET 劍橋 A2</Text>
          <Text style={styles.levelDesc}>基礎日常英文（入門級）</Text>
        </View>
        <Text style={styles.levelCount}>{toeicWords.filter(w => w.exam === 'ket').length} 字</Text>
        <Text style={styles.levelArrow}>›</Text>
      </TouchableOpacity>

      {/* PET */}
      <TouchableOpacity
        style={[styles.levelCard, { borderLeftWidth: 4, borderLeftColor: '#3b82f6' }]}
        onPress={() => navigation.navigate('學習', { mode: 'exam', exam: 'pet' })}
      >
        <View style={styles.levelInfo}>
          <Text style={styles.levelLabel}>PET 劍橋 B1</Text>
          <Text style={styles.levelDesc}>中級一般英文</Text>
        </View>
        <Text style={styles.levelCount}>{toeicWords.filter(w => w.exam === 'pet').length} 字</Text>
        <Text style={styles.levelArrow}>›</Text>
      </TouchableOpacity>

      {/* TOEIC */}
      <TouchableOpacity
        style={[styles.levelCard, { borderLeftWidth: 4, borderLeftColor: '#f59e0b' }]}
        onPress={() => navigation.navigate('學習', { mode: 'exam', exam: 'toeic' })}
      >
        <View style={styles.levelInfo}>
          <Text style={styles.levelLabel}>TOEIC 多益</Text>
          <Text style={styles.levelDesc}>商務職場英文（400~800+分）</Text>
        </View>
        <Text style={styles.levelCount}>{toeicWords.filter(w => !w.exam || w.exam === 'toeic').length} 字</Text>
        <Text style={styles.levelArrow}>›</Text>
      </TouchableOpacity>

      {/* TOEIC Level Selection */}
      <Text style={styles.sectionTitle}>📊 TOEIC 分級</Text>
      {levels.map((item) => {
        const levelWords = toeicWords.filter((w) => (!w.exam || w.exam === 'toeic') && w.level === item.level);
        return (
          <TouchableOpacity
            key={item.level}
            style={styles.levelCard}
            onPress={() =>
              navigation.navigate('學習', { mode: 'level', level: item.level })
            }
          >
            <View style={[styles.levelDot, { backgroundColor: item.color }]} />
            <View style={styles.levelInfo}>
              <Text style={styles.levelLabel}>Level {item.level}</Text>
              <Text style={styles.levelDesc}>{item.label}</Text>
            </View>
            <Text style={styles.levelCount}>{levelWords.length} 字</Text>
            <Text style={styles.levelArrow}>›</Text>
          </TouchableOpacity>
        );
      })}

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
  },
  heroCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroEmoji: {
    fontSize: 48,
    marginBottom: SPACING.sm,
  },
  heroTitle: {
    fontSize: FONTS.xxlarge,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  heroSubtitle: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  progressContainer: {
    width: '100%',
  },
  progressBar: {
    height: 12,
    backgroundColor: COLORS.cardLight,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    minWidth: 4,
  },
  progressText: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statNumber: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  reviewAlert: {
    backgroundColor: '#2a1a1a',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#ff6b6b44',
  },
  reviewAlertEmoji: {
    fontSize: 28,
    marginRight: SPACING.md,
  },
  reviewAlertText: {
    flex: 1,
  },
  reviewAlertTitle: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: '#ff6b6b',
  },
  reviewAlertSub: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  reviewArrow: {
    fontSize: 24,
    color: COLORS.textSecondary,
  },
  sectionTitle: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
    marginTop: SPACING.sm,
  },
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  actionCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionEmoji: {
    fontSize: 36,
    marginBottom: SPACING.sm,
  },
  actionTitle: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  actionDesc: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  levelCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  levelDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: SPACING.md,
  },
  levelInfo: {
    flex: 1,
  },
  levelLabel: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  levelDesc: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
  },
  levelCount: {
    fontSize: FONTS.small,
    color: COLORS.primary,
    marginRight: SPACING.sm,
  },
  levelArrow: {
    fontSize: 20,
    color: COLORS.textSecondary,
  },
});
