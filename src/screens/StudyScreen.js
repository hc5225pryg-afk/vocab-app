import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';
import { speak } from '../utils/speech';
import { getWordVisual } from '../utils/wordImages';
import WordImage from '../components/WordImage';
import { COLORS, FONTS, SPACING, RADIUS } from '../styles/theme';
import { saveProgress, getProgress, updateDailyStats } from '../utils/storage';
import toeicWords from '../data/toeicWords';

const { width } = Dimensions.get('window');

export default function StudyScreen({ route }) {
  const mode = route?.params?.mode || 'new';
  const level = route?.params?.level || null;

  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionStats, setSessionStats] = useState({ known: 0, unknown: 0 });
  const [isComplete, setIsComplete] = useState(false);
  const [slideDirection, setSlideDirection] = useState(null); // 'left' | 'right' | null

  useEffect(() => {
    const loadWords = async () => {
      let selectedWords = [];
      const progress = await getProgress();

      if (mode === 'level' && level) {
        selectedWords = toeicWords.filter((w) => w.level === level);
      } else if (mode === 'review') {
        const unknownIds = Object.keys(progress)
          .filter((id) => !progress[id].known)
          .map(Number);
        selectedWords = toeicWords.filter((w) => unknownIds.includes(w.id));
      } else {
        const studiedIds = Object.keys(progress).map(Number);
        selectedWords = toeicWords.filter((w) => !studiedIds.includes(w.id));
        if (selectedWords.length === 0) {
          selectedWords = toeicWords;
        }
      }

      selectedWords = selectedWords.sort(() => Math.random() - 0.5);
      selectedWords = selectedWords.slice(0, 40);
      setWords(selectedWords);
    };
    loadWords();
  }, [mode, level]);

  const currentWord = words[currentIndex];

  const handleKnow = useCallback(async () => {
    if (!currentWord) return;
    setSlideDirection('left');

    await saveProgress(currentWord.id, true);
    await updateDailyStats(true);

    setSessionStats((prev) => ({ ...prev, known: prev.known + 1 }));

    setTimeout(() => {
      setSlideDirection(null);
      setIsFlipped(false);
      if (currentIndex + 1 >= words.length) {
        setIsComplete(true);
      } else {
        setCurrentIndex((prev) => prev + 1);
      }
    }, 300);
  }, [currentWord, currentIndex, words.length]);

  const handleDontKnow = useCallback(async () => {
    if (!currentWord) return;
    setSlideDirection('right');

    await saveProgress(currentWord.id, false);
    await updateDailyStats(false);

    setSessionStats((prev) => ({ ...prev, unknown: prev.unknown + 1 }));

    setTimeout(() => {
      setSlideDirection(null);
      setIsFlipped(false);
      if (currentIndex + 1 >= words.length) {
        setIsComplete(true);
      } else {
        setCurrentIndex((prev) => prev + 1);
      }
    }, 300);
  }, [currentWord, currentIndex, words.length]);

  const flipCard = () => {
    setIsFlipped(!isFlipped);
  };

  const speakWord = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (currentWord) {
      speak(currentWord.word, { language: 'en-US', rate: 0.8 });
    }
  };

  const speakExample = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (currentWord) {
      speak(currentWord.example, { language: 'en-US', rate: 0.75 });
    }
  };

  if (words.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.emptyEmoji}>🎉</Text>
          <Text style={styles.emptyTitle}>太棒了！</Text>
          <Text style={styles.emptyText}>目前沒有新的單字需要學習</Text>
        </View>
      </View>
    );
  }

  if (isComplete) {
    const total = sessionStats.known + sessionStats.unknown;
    const percent = total > 0 ? Math.round((sessionStats.known / total) * 100) : 0;
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.completeEmoji}>🏆</Text>
          <Text style={styles.completeTitle}>本次學習完成！</Text>
          <View style={styles.completeStats}>
            <View style={styles.completeStat}>
              <Text style={[styles.completeNum, { color: COLORS.success }]}>{sessionStats.known}</Text>
              <Text style={styles.completeLabel}>已掌握 ✓</Text>
            </View>
            <View style={styles.completeStat}>
              <Text style={[styles.completeNum, { color: COLORS.danger }]}>{sessionStats.unknown}</Text>
              <Text style={styles.completeLabel}>需複習 ✗</Text>
            </View>
            <View style={styles.completeStat}>
              <Text style={[styles.completeNum, { color: COLORS.primary }]}>{percent}%</Text>
              <Text style={styles.completeLabel}>正確率</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.restartBtn}
            onPress={() => {
              setCurrentIndex(0);
              setIsComplete(false);
              setSessionStats({ known: 0, unknown: 0 });
              setWords((prev) => [...prev].sort(() => Math.random() - 0.5));
            }}
          >
            <Text style={styles.restartBtnText}>再學一輪</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const visual = currentWord ? getWordVisual(currentWord.word) : null;

  return (
    <View style={styles.container}>
      {/* Progress */}
      <View style={styles.progressSection}>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${((currentIndex) / words.length) * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>{currentIndex + 1} / {words.length}</Text>
      </View>

      {/* Mini Stats */}
      <View style={styles.miniStats}>
        <Text style={[styles.miniStat, { color: COLORS.success }]}>✓ {sessionStats.known}</Text>
        <Text style={[styles.miniStat, { color: COLORS.danger }]}>✗ {sessionStats.unknown}</Text>
      </View>

      {/* Card */}
      <Pressable
        style={[
          styles.card,
          slideDirection === 'left' && styles.cardSlideLeft,
          slideDirection === 'right' && styles.cardSlideRight,
        ]}
        onPress={flipCard}
      >
        {/* Know overlay */}
        {slideDirection === 'left' && (
          <View style={styles.overlayLeft}>
            <Text style={styles.overlayText}>✓ 會了</Text>
          </View>
        )}
        {slideDirection === 'right' && (
          <View style={styles.overlayRight}>
            <Text style={styles.overlayTextRed}>✗ 不熟</Text>
          </View>
        )}

        {currentWord && !isFlipped ? (
          /* Front */
          <View style={styles.cardFront}>
            <WordImage word={currentWord.word} meaning={currentWord.meaning} size={120} />
            <View style={styles.categoryRow}>
              <View style={[styles.categoryBadge, { backgroundColor: visual.color + '30' }]}>
                <Text style={[styles.categoryText, { color: visual.color }]}>{visual.label}</Text>
              </View>
              <Text style={styles.levelBadge}>Level {currentWord.level}</Text>
            </View>
            <Text style={styles.wordText}>{currentWord.word}</Text>
            <Text style={styles.phoneticText}>{currentWord.phonetic}</Text>
            <Text style={styles.posText}>{currentWord.partOfSpeech}</Text>
            <TouchableOpacity style={styles.speakBtn} onPress={speakWord}>
              <Text style={styles.speakBtnText}>🔊 聽發音</Text>
            </TouchableOpacity>
            <Text style={styles.tapHint}>👆 點擊翻面看中文</Text>
          </View>
        ) : currentWord ? (
          /* Back */
          <View style={styles.cardBack}>
            <Text style={styles.backEmoji}>{visual.emoji}</Text>
            <Text style={styles.wordTextSmall}>{currentWord.word}</Text>
            <Text style={styles.meaningText}>{currentWord.meaning}</Text>
            <View style={styles.exampleBox}>
              <Text style={styles.exampleLabel}>例句：</Text>
              <Text style={styles.exampleText}>{currentWord.example}</Text>
              <Text style={styles.exampleMeaning}>{currentWord.exampleMeaning}</Text>
              <TouchableOpacity onPress={speakExample}>
                <Text style={styles.speakExampleText}>🔊 聽例句</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.tapHint}>👆 點擊翻回正面</Text>
          </View>
        ) : null}
      </Pressable>

      {/* Action Buttons */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={[styles.actionBtn, styles.knowBtn]} onPress={handleKnow}>
          <Text style={styles.knowBtnText}>✓ 會了</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.dontKnowBtn]} onPress={handleDontKnow}>
          <Text style={styles.dontKnowBtnText}>✗ 不熟</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.swipeHint}>點擊按鈕選擇「會了」或「不熟」</Text>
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
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressSection: { marginBottom: SPACING.sm },
  progressBarBg: { height: 6, backgroundColor: COLORS.cardLight, borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  progressText: { fontSize: FONTS.small, color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.xs },
  miniStats: { flexDirection: 'row', justifyContent: 'center', marginBottom: SPACING.sm },
  miniStat: { fontSize: FONTS.medium, fontWeight: 'bold', marginHorizontal: 12 },
  card: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
    overflow: 'hidden',
    cursor: 'pointer',
  },
  cardSlideLeft: { opacity: 0.5, backgroundColor: 'rgba(6, 214, 160, 0.15)' },
  cardSlideRight: { opacity: 0.5, backgroundColor: 'rgba(239, 71, 111, 0.15)' },
  overlayLeft: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(6, 214, 160, 0.2)', zIndex: 10, borderRadius: RADIUS.xl },
  overlayRight: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(239, 71, 111, 0.2)', zIndex: 10, borderRadius: RADIUS.xl },
  overlayText: { fontSize: 42, fontWeight: 'bold', color: COLORS.success },
  overlayTextRed: { fontSize: 42, fontWeight: 'bold', color: COLORS.danger },
  cardFront: { alignItems: 'center' },
  categoryRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md },
  categoryBadge: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, borderRadius: RADIUS.xl, marginRight: 8 },
  categoryText: { fontSize: FONTS.small, fontWeight: 'bold' },
  levelBadge: { fontSize: FONTS.small, color: COLORS.primary, backgroundColor: COLORS.cardLight, paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, borderRadius: RADIUS.xl, overflow: 'hidden' },
  wordText: { fontSize: 38, fontWeight: 'bold', color: COLORS.text, marginBottom: SPACING.sm, textAlign: 'center' },
  phoneticText: { fontSize: FONTS.large, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  posText: { fontSize: FONTS.medium, color: COLORS.primary, marginBottom: SPACING.md },
  speakBtn: { backgroundColor: COLORS.cardLight, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, borderRadius: RADIUS.xl, marginBottom: SPACING.md },
  speakBtnText: { fontSize: FONTS.medium, color: COLORS.text },
  tapHint: { fontSize: FONTS.small, color: COLORS.textSecondary },
  cardBack: { alignItems: 'center', width: '100%' },
  backEmoji: { fontSize: 44, marginBottom: SPACING.sm },
  wordTextSmall: { fontSize: FONTS.xlarge, fontWeight: 'bold', color: COLORS.textSecondary, marginBottom: SPACING.sm },
  meaningText: { fontSize: 32, fontWeight: 'bold', color: COLORS.text, marginBottom: SPACING.md, textAlign: 'center' },
  exampleBox: { backgroundColor: COLORS.cardLight, borderRadius: RADIUS.md, padding: SPACING.md, width: '100%', marginBottom: SPACING.md },
  exampleLabel: { fontSize: FONTS.small, color: COLORS.primary, marginBottom: SPACING.xs },
  exampleText: { fontSize: FONTS.medium, color: COLORS.text, lineHeight: 24, marginBottom: SPACING.sm },
  exampleMeaning: { fontSize: FONTS.medium, color: COLORS.textSecondary, lineHeight: 24 },
  speakExampleText: { fontSize: FONTS.small, color: COLORS.primary, marginTop: SPACING.sm },
  actionRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: SPACING.md },
  actionBtn: { paddingHorizontal: 36, paddingVertical: 14, borderRadius: RADIUS.xl, minWidth: 130, alignItems: 'center' },
  knowBtn: { backgroundColor: 'rgba(6, 214, 160, 0.2)', borderWidth: 2, borderColor: COLORS.success },
  dontKnowBtn: { backgroundColor: 'rgba(239, 71, 111, 0.2)', borderWidth: 2, borderColor: COLORS.danger },
  knowBtnText: { fontSize: FONTS.large, fontWeight: 'bold', color: COLORS.success },
  dontKnowBtnText: { fontSize: FONTS.large, fontWeight: 'bold', color: COLORS.danger },
  swipeHint: { textAlign: 'center', color: COLORS.textSecondary, fontSize: FONTS.small, paddingBottom: SPACING.sm },
  emptyEmoji: { fontSize: 64, marginBottom: SPACING.md },
  emptyTitle: { fontSize: FONTS.xlarge, fontWeight: 'bold', color: COLORS.text, marginBottom: SPACING.sm },
  emptyText: { fontSize: FONTS.medium, color: COLORS.textSecondary, textAlign: 'center' },
  completeEmoji: { fontSize: 72, marginBottom: SPACING.md },
  completeTitle: { fontSize: FONTS.xlarge, fontWeight: 'bold', color: COLORS.text, marginBottom: SPACING.xl },
  completeStats: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginBottom: SPACING.xl },
  completeStat: { alignItems: 'center' },
  completeNum: { fontSize: 36, fontWeight: 'bold' },
  completeLabel: { fontSize: FONTS.medium, color: COLORS.textSecondary, marginTop: SPACING.xs },
  restartBtn: { backgroundColor: COLORS.primary, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderRadius: RADIUS.xl },
  restartBtnText: { fontSize: FONTS.large, fontWeight: 'bold', color: COLORS.text },
});
