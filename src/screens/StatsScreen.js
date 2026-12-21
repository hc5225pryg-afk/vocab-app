import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, FONTS, SPACING, RADIUS } from '../styles/theme';
import {
  getOverallStats,
  getDailyStats,
  getProgress,
  resetProgress,
} from '../utils/storage';
import toeicWords from '../data/toeicWords';

const { width } = Dimensions.get('window');

export default function StatsScreen() {
  const [overall, setOverall] = useState({
    totalStudied: 0,
    totalKnown: 0,
    currentStreak: 0,
    bestStreak: 0,
    studyDays: 0,
  });
  const [daily, setDaily] = useState({ studied: 0, correct: 0, streak: 0 });
  const [levelStats, setLevelStats] = useState([]);

  const loadStats = useCallback(async () => {
    try {
      const overallData = await getOverallStats();
      const dailyData = await getDailyStats();
      const progress = await getProgress();

      setOverall(overallData);
      setDaily(dailyData);

      // Calculate per-level stats
      const levels = [1, 2, 3, 4, 5];
      const stats = levels.map((level) => {
        const levelWords = toeicWords.filter((w) => w.level === level);
        const studiedWords = levelWords.filter(
          (w) => progress[w.id] !== undefined
        );
        const knownWords = levelWords.filter(
          (w) => progress[w.id] && progress[w.id].known
        );
        return {
          level,
          total: levelWords.length,
          studied: studiedWords.length,
          known: knownWords.length,
        };
      });
      setLevelStats(stats);
    } catch (e) {
      console.log('Error loading stats:', e);
    }
  }, []);

  useFocusEffect(loadStats);

  const totalWords = toeicWords.length;
  const knownPercent =
    totalWords > 0
      ? Math.round((overall.totalKnown / totalWords) * 100)
      : 0;
  const studiedPercent =
    totalWords > 0
      ? Math.round((overall.totalStudied / totalWords) * 100)
      : 0;
  const dailyAccuracy =
    daily.studied > 0 ? Math.round((daily.correct / daily.studied) * 100) : 0;

  const handleReset = () => {
    Alert.alert(
      '確認重置',
      '確定要清除所有學習紀錄嗎？此操作無法復原！',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '確定重置',
          style: 'destructive',
          onPress: async () => {
            await resetProgress();
            loadStats();
          },
        },
      ]
    );
  };

  const levelColors = ['#06d6a0', '#4cc9f0', '#4361ee', '#7209b7', '#f72585'];
  const levelNames = ['基礎', '初級', '中級', '中高級', '高級'];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Overall Progress Ring */}
      <View style={styles.heroSection}>
        <View style={styles.ringContainer}>
          <View style={styles.ringOuter}>
            <View style={styles.ringInner}>
              <Text style={styles.ringPercent}>{knownPercent}%</Text>
              <Text style={styles.ringLabel}>已掌握</Text>
            </View>
          </View>
        </View>
        <Text style={styles.heroText}>
          {overall.totalKnown} / {totalWords} 個單字
        </Text>
      </View>

      {/* Key Metrics */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricEmoji}>📚</Text>
          <Text style={styles.metricNum}>{overall.totalStudied}</Text>
          <Text style={styles.metricLabel}>已學習單字</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricEmoji}>✅</Text>
          <Text style={styles.metricNum}>{overall.totalKnown}</Text>
          <Text style={styles.metricLabel}>已掌握</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricEmoji}>🔥</Text>
          <Text style={[styles.metricNum, { color: COLORS.warning }]}>
            {overall.currentStreak}
          </Text>
          <Text style={styles.metricLabel}>連續天數</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricEmoji}>🏆</Text>
          <Text style={styles.metricNum}>{overall.bestStreak}</Text>
          <Text style={styles.metricLabel}>最佳紀錄</Text>
        </View>
      </View>

      {/* Today's Stats */}
      <Text style={styles.sectionTitle}>📅 今日統計</Text>
      <View style={styles.todayCard}>
        <View style={styles.todayRow}>
          <Text style={styles.todayLabel}>學習單字數</Text>
          <Text style={styles.todayValue}>{daily.studied}</Text>
        </View>
        <View style={styles.todayRow}>
          <Text style={styles.todayLabel}>答對數量</Text>
          <Text style={[styles.todayValue, { color: COLORS.success }]}>
            {daily.correct}
          </Text>
        </View>
        <View style={styles.todayRow}>
          <Text style={styles.todayLabel}>今日正確率</Text>
          <Text style={[styles.todayValue, { color: COLORS.primary }]}>
            {dailyAccuracy}%
          </Text>
        </View>
        <View style={[styles.todayRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.todayLabel}>總學習天數</Text>
          <Text style={styles.todayValue}>{overall.studyDays} 天</Text>
        </View>
      </View>

      {/* Level Progress */}
      <Text style={styles.sectionTitle}>📊 分級進度</Text>
      {levelStats.map((stat, index) => {
        const percent =
          stat.total > 0 ? Math.round((stat.known / stat.total) * 100) : 0;
        return (
          <View key={stat.level} style={styles.levelCard}>
            <View style={styles.levelHeader}>
              <View style={styles.levelTitleRow}>
                <View
                  style={[
                    styles.levelDot,
                    { backgroundColor: levelColors[index] },
                  ]}
                />
                <Text style={styles.levelTitle}>
                  Level {stat.level} - {levelNames[index]}
                </Text>
              </View>
              <Text style={styles.levelPercent}>{percent}%</Text>
            </View>
            <View style={styles.levelBar}>
              <View
                style={[
                  styles.levelBarStudied,
                  {
                    width: `${stat.total > 0 ? (stat.studied / stat.total) * 100 : 0}%`,
                    backgroundColor: levelColors[index] + '40',
                  },
                ]}
              />
              <View
                style={[
                  styles.levelBarKnown,
                  {
                    width: `${percent}%`,
                    backgroundColor: levelColors[index],
                  },
                ]}
              />
            </View>
            <View style={styles.levelDetail}>
              <Text style={styles.levelDetailText}>
                已掌握 {stat.known} / 已學習 {stat.studied} / 共 {stat.total} 字
              </Text>
            </View>
          </View>
        );
      })}

      {/* TOEIC Score Estimate */}
      <Text style={styles.sectionTitle}>🎯 預估多益分數</Text>
      <View style={styles.scoreCard}>
        <Text style={styles.scoreNum}>
          {Math.min(990, Math.round(300 + (knownPercent / 100) * 690))}
        </Text>
        <Text style={styles.scoreLabel}>預估分數範圍</Text>
        <Text style={styles.scoreHint}>
          *根據已掌握單字比例粗略估算，僅供參考
        </Text>
      </View>

      {/* Reset */}
      <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
        <Text style={styles.resetBtnText}>🗑️ 重置所有學習紀錄</Text>
      </TouchableOpacity>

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
  heroSection: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  ringContainer: {
    marginBottom: SPACING.md,
  },
  ringOuter: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 8,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.card,
  },
  ringInner: {
    alignItems: 'center',
  },
  ringPercent: {
    fontSize: 36,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  ringLabel: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
  },
  heroText: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  metricCard: {
    width: (width - SPACING.md * 2 - 8) / 2,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metricEmoji: {
    fontSize: 24,
    marginBottom: SPACING.xs,
  },
  metricNum: {
    fontSize: FONTS.xlarge,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  metricLabel: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  sectionTitle: {
    fontSize: FONTS.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
    marginTop: SPACING.sm,
  },
  todayCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  todayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  todayLabel: {
    fontSize: FONTS.medium,
    color: COLORS.textSecondary,
  },
  todayValue: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  levelCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  levelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  levelDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: SPACING.sm,
  },
  levelTitle: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  levelPercent: {
    fontSize: FONTS.medium,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  levelBar: {
    height: 8,
    backgroundColor: COLORS.cardLight,
    borderRadius: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  levelBarStudied: {
    position: 'absolute',
    height: '100%',
    borderRadius: 4,
  },
  levelBarKnown: {
    position: 'absolute',
    height: '100%',
    borderRadius: 4,
  },
  levelDetail: {
    marginTop: SPACING.xs,
  },
  levelDetailText: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
  },
  scoreCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  scoreNum: {
    fontSize: 56,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  scoreLabel: {
    fontSize: FONTS.medium,
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  scoreHint: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  resetBtn: {
    backgroundColor: 'rgba(239, 71, 111, 0.1)',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.danger + '44',
  },
  resetBtnText: {
    fontSize: FONTS.medium,
    color: COLORS.danger,
  },
});
