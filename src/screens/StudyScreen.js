import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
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
const SWIPE_THRESHOLD = 80;

export default function StudyScreen({ route }) {
  const mode = route?.params?.mode || 'new';
  const level = route?.params?.level || null;

  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionStats, setSessionStats] = useState({ known: 0, unknown: 0 });
  const [isComplete, setIsComplete] = useState(false);
  const [cycle, setCycle] = useState(1); // 第幾輪
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);
  const cardRef = useRef(null);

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
      selectedWords = selectedWords.sort(() => Math.random() - 0.5).slice(0, 40);
      setWords(selectedWords);
    };
    loadWords();
  }, [mode, level]);

  const currentWord = words[currentIndex];

  // === 滑動處理 ===
  const handlePointerDown = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    startX.current = clientX;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const diff = clientX - startX.current;
    setDragX(diff);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragX < -SWIPE_THRESHOLD) {
      handleKnow();
    } else if (dragX > SWIPE_THRESHOLD) {
      handleDontKnow();
    }
    setDragX(0);
  };

  const handleKnow = useCallback(async () => {
    if (!currentWord) return;
    await saveProgress(currentWord.id, true);
    await updateDailyStats(true);
    setSessionStats((prev) => ({ ...prev, known: prev.known + 1 }));
    nextCard();
  }, [currentWord, currentIndex, words.length]);

  const handleDontKnow = useCallback(async () => {
    if (!currentWord) return;
    await saveProgress(currentWord.id, false);
    await updateDailyStats(false);
    setSessionStats((prev) => ({ ...prev, unknown: prev.unknown + 1 }));
    nextCard();
  }, [currentWord, currentIndex, words.length]);

  const nextCard = () => {
    setIsFlipped(false);
    setDragX(0);
    if (currentIndex + 1 >= words.length) {
      setIsComplete(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const flipCard = () => {
    if (cycle >= 2) {
      setIsFlipped(!isFlipped);
    }
  };

  const speakWord = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (currentWord) speak(currentWord.word, { language: 'en-US', rate: 0.8 });
  };

  const speakExample = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (currentWord) speak(currentWord.example, { language: 'en-US', rate: 0.75 });
  };

  // 第一輪顯示中文，第二輪開始要翻牌
  const showMeaning = cycle === 1 || isFlipped;

  if (words.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={{ fontSize: 64, marginBottom: 16 }}>🎉</Text>
          <Text style={styles.titleText}>太棒了！</Text>
          <Text style={styles.subText}>目前沒有新的單字需要學習</Text>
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
          <Text style={{ fontSize: 72, marginBottom: 16 }}>🏆</Text>
          <Text style={styles.titleText}>第 {cycle} 輪完成！</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statNum, { color: COLORS.success }]}>{sessionStats.known}</Text>
              <Text style={styles.statLabel}>已掌握</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNum, { color: COLORS.danger }]}>{sessionStats.unknown}</Text>
              <Text style={styles.statLabel}>需複習</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNum, { color: COLORS.primary }]}>{percent}%</Text>
              <Text style={styles.statLabel}>正確率</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => {
              setCurrentIndex(0);
              setIsComplete(false);
              setSessionStats({ known: 0, unknown: 0 });
              setCycle((prev) => prev + 1);
              setWords((prev) => [...prev].sort(() => Math.random() - 0.5));
            }}
          >
            <Text style={styles.primaryBtnText}>
              {cycle === 1 ? '開始第 2 輪（翻牌模式）' : '再學一輪'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const visual = currentWord ? getWordVisual(currentWord.word) : null;

  // 滑動時的卡片樣式
  const cardDynamicStyle = {
    transform: [{ translateX: dragX }],
    opacity: Math.abs(dragX) > SWIPE_THRESHOLD ? 0.7 : 1,
  };

  // 滑動方向指示
  const swipeIndicator =
    dragX < -40 ? 'know' : dragX > 40 ? 'dontknow' : null;

  return (
    <View style={styles.container}>
      {/* 進度條 */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${((currentIndex + 1) / words.length) * 100}%` }]} />
      </View>
      <View style={styles.topRow}>
        <Text style={styles.progressText}>{currentIndex + 1} / {words.length}</Text>
        <Text style={styles.cycleText}>第 {cycle} 輪{cycle === 1 ? '（預覽）' : '（翻牌）'}</Text>
        <View style={styles.miniStats}>
          <Text style={{ color: COLORS.success, fontWeight: 'bold', fontSize: 14 }}>✓{sessionStats.known}</Text>
          <Text style={{ color: COLORS.danger, fontWeight: 'bold', fontSize: 14, marginLeft: 12 }}>✗{sessionStats.unknown}</Text>
        </View>
      </View>

      {/* 字卡 */}
      {currentWord && (
        <View
          style={[styles.card, cardDynamicStyle]}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          onMouseDown={handlePointerDown}
          onMouseMove={isDragging ? handlePointerMove : undefined}
          onMouseUp={handlePointerUp}
          onMouseLeave={isDragging ? handlePointerUp : undefined}
          onClick={flipCard}
        >
          {/* 滑動指示 */}
          {swipeIndicator === 'know' && (
            <View style={styles.swipeOverlayLeft}>
              <Text style={styles.swipeOverlayText}>✓ 會了</Text>
            </View>
          )}
          {swipeIndicator === 'dontknow' && (
            <View style={styles.swipeOverlayRight}>
              <Text style={styles.swipeOverlayTextRed}>✗ 不熟</Text>
            </View>
          )}

          {/* 圖片 */}
          <WordImage word={currentWord.word} meaning={currentWord.meaning} size={180} />

          {/* 分類 + 等級 */}
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: visual.color + '25' }]}>
              <Text style={[styles.badgeText, { color: visual.color }]}>{visual.emoji} {visual.label}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: COLORS.primary + '25' }]}>
              <Text style={[styles.badgeText, { color: COLORS.primary }]}>Lv.{currentWord.level}</Text>
            </View>
          </View>

          {/* 單字 */}
          <Text style={styles.wordText}>{currentWord.word}</Text>
          <Text style={styles.phoneticText}>{currentWord.phonetic}</Text>

          {/* 發音按鈕 */}
          <TouchableOpacity style={styles.speakBtn} onPress={speakWord}>
            <Text style={styles.speakBtnText}>🔊</Text>
          </TouchableOpacity>

          {/* 中文意思（第一輪直接顯示，第二輪要翻牌） */}
          {showMeaning ? (
            <View style={styles.meaningSection}>
              <View style={styles.divider} />
              <Text style={styles.posText}>{currentWord.partOfSpeech}</Text>
              <Text style={styles.meaningText}>{currentWord.meaning}</Text>
              <View style={styles.exampleBox}>
                <Text style={styles.exampleText}>{currentWord.example}</Text>
                <Text style={styles.exampleMeaning}>{currentWord.exampleMeaning}</Text>
                <TouchableOpacity onPress={speakExample}>
                  <Text style={styles.listenExample}>🔊 聽例句</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.meaningSection}>
              <View style={styles.divider} />
              <Text style={styles.flipHintText}>👆 點擊查看中文</Text>
            </View>
          )}
        </View>
      )}

      {/* 底部按鈕 */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.knowBtn} onPress={handleKnow}>
          <Text style={styles.knowBtnText}>✓ 會了</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.dontKnowBtn} onPress={handleDontKnow}>
          <Text style={styles.dontKnowBtnText}>✗ 不熟</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.hintText}>← 左滑會了 ｜ 右滑不熟 →</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 16, paddingTop: 8 },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  titleText: { fontSize: 24, fontWeight: 'bold', color: COLORS.text, marginBottom: 8 },
  subText: { fontSize: 16, color: COLORS.textSecondary },

  // 進度
  progressBar: { height: 4, backgroundColor: COLORS.cardLight, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 2 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 },
  progressText: { fontSize: 13, color: COLORS.textSecondary },
  cycleText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  miniStats: { flexDirection: 'row' },

  // 字卡
  card: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 24,
    overflow: 'hidden',
    cursor: 'pointer',
    userSelect: 'none',
  },
  swipeOverlayLeft: { position: 'absolute', top: 20, left: 20, backgroundColor: 'rgba(6,214,160,0.9)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, zIndex: 10 },
  swipeOverlayRight: { position: 'absolute', top: 20, right: 20, backgroundColor: 'rgba(239,71,111,0.9)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, zIndex: 10 },
  swipeOverlayText: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  swipeOverlayTextRed: { fontSize: 18, fontWeight: 'bold', color: '#fff' },

  badgeRow: { flexDirection: 'row', marginBottom: 12 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginHorizontal: 4 },
  badgeText: { fontSize: 12, fontWeight: 'bold' },

  wordText: { fontSize: 36, fontWeight: 'bold', color: COLORS.text, textAlign: 'center' },
  phoneticText: { fontSize: 16, color: COLORS.textSecondary, marginTop: 4, marginBottom: 8 },

  speakBtn: { backgroundColor: COLORS.cardLight, width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  speakBtnText: { fontSize: 20 },

  meaningSection: { width: '100%', alignItems: 'center' },
  divider: { width: 60, height: 2, backgroundColor: COLORS.border, borderRadius: 1, marginVertical: 12 },
  posText: { fontSize: 13, color: COLORS.primary, marginBottom: 4 },
  meaningText: { fontSize: 28, fontWeight: 'bold', color: COLORS.text, textAlign: 'center', marginBottom: 12 },
  flipHintText: { fontSize: 15, color: COLORS.textSecondary },

  exampleBox: { backgroundColor: COLORS.cardLight, borderRadius: 12, padding: 14, width: '100%' },
  exampleText: { fontSize: 14, color: COLORS.text, lineHeight: 22 },
  exampleMeaning: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22, marginTop: 4 },
  listenExample: { fontSize: 13, color: COLORS.primary, marginTop: 8 },

  // 按鈕
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  knowBtn: { flex: 1, marginRight: 6, backgroundColor: 'rgba(6,214,160,0.15)', borderWidth: 2, borderColor: COLORS.success, borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  dontKnowBtn: { flex: 1, marginLeft: 6, backgroundColor: 'rgba(239,71,111,0.15)', borderWidth: 2, borderColor: COLORS.danger, borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  knowBtnText: { fontSize: 18, fontWeight: 'bold', color: COLORS.success },
  dontKnowBtnText: { fontSize: 18, fontWeight: 'bold', color: COLORS.danger },
  hintText: { textAlign: 'center', color: COLORS.textSecondary, fontSize: 12, paddingBottom: 8 },

  // 完成
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginVertical: 24 },
  statItem: { alignItems: 'center' },
  statNum: { fontSize: 36, fontWeight: 'bold' },
  statLabel: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  primaryBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 20 },
  primaryBtnText: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
});
